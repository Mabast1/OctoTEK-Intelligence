const { withEntitlementsPlist } = require('expo/config-plugins')
// Bare expo-notifications defaults to sandbox entitlements while non-dev push-token.ts reports production, silently losing TestFlight/App Store pushes.
// Derive APNs mode from release workflow env; Expo still supplies app.json, including Fastlane version/buildNumber rewrites, for everything else.
const APS_ENVIRONMENT =
  process.env.ORCA_IOS_APS_ENVIRONMENT === 'production' ? 'production' : 'development'

// OctoTEK: app.json stays upstream's; the name, ids and icons are swapped here so merges stay clean.
// Ids differ from Orca's so both apps can sit on one phone. Push stays off until OctoTEK has its own
// Firebase project and push gateway (Orca's google-services.json only matches Orca's package).
// The product name lives in src/shared/branding/brand.json. Ids and the Expo slug are frozen.
const BRAND = require('../src/shared/branding/brand.json')
// Home-screen label: plain name. Text people read inside the app: with the trademark sign.
const PRODUCT_NAME = BRAND.productName
const PRODUCT_DISPLAY_NAME = `${BRAND.productName}${BRAND.trademark ?? ''}`
const OCTOTEK_APP_ID = 'io.octotek.mobile'
const OCTOTEK_ASSETS = './assets/octotek'
const octotekCopy = (value) =>
  typeof value === 'string' ? value.replace(/\bOrca\b/g, PRODUCT_DISPLAY_NAME) : value
const octotekStrings = (strings) =>
  Object.fromEntries(Object.entries(strings ?? {}).map(([key, value]) => [key, octotekCopy(value)]))
const octotekPlugin = (plugin) => {
  if (!Array.isArray(plugin)) {
    return plugin
  }
  const [name, options] = plugin
  if (name === 'expo-splash-screen') {
    return [name, { ...options, image: `${OCTOTEK_ASSETS}/splash-icon.png` }]
  }
  if (options && typeof options === 'object') {
    return [name, octotekStrings(options)]
  }
  return plugin
}
const octotekBrand = (config) => {
  const { googleServicesFile: _orcaFirebase, ...android } = config.android ?? {}
  return {
    ...config,
    name: PRODUCT_NAME,
    slug: 'octotek-mobile',
    icon: `${OCTOTEK_ASSETS}/icon.png`,
    splash: { ...config.splash, image: `${OCTOTEK_ASSETS}/splash-icon.png` },
    web: { ...config.web, favicon: `${OCTOTEK_ASSETS}/favicon.png` },
    ios: {
      ...config.ios,
      bundleIdentifier: OCTOTEK_APP_ID,
      infoPlist: octotekStrings(config.ios?.infoPlist)
    },
    android: {
      ...android,
      package: OCTOTEK_APP_ID,
      adaptiveIcon: {
        ...android.adaptiveIcon,
        foregroundImage: `${OCTOTEK_ASSETS}/adaptive-icon.png`
      }
    },
    plugins: (config.plugins ?? []).map(octotekPlugin)
  }
}

// OctoTEK: no push yet, so no Push Notifications capability. That also lets a free Apple ID
// (Xcode personal team, which cannot sign push) install the app. OCTOTEK_IOS_PUSH=1 restores it.
const OCTOTEK_IOS_PUSH = process.env.OCTOTEK_IOS_PUSH === '1'
const withoutPushEntitlement = (config) =>
  OCTOTEK_IOS_PUSH
    ? config
    : withEntitlementsPlist(config, (mod) => {
        delete mod.modResults['aps-environment']
        return mod
      })

module.exports = ({ config: upstreamConfig }) => {
  const config = octotekBrand(upstreamConfig)
  return {
    ...config,
    // `expo run` installs a dev-client build cached for the current native fingerprint instead of
    // rebuilding; scripts/native-client.mjs populates the cache.
    buildCacheProvider: { plugin: './scripts/native-build-cache.cjs' },
    ios: {
      ...config.ios,
      entitlements: OCTOTEK_IOS_PUSH
        ? { ...config.ios?.entitlements, 'aps-environment': APS_ENVIRONMENT }
        : config.ios?.entitlements
    },
    // Registered first so its mod runs last, after expo-notifications adds the entitlement.
    plugins: [withoutPushEntitlement].concat(
      (config.plugins ?? []).map((plugin) =>
        plugin === 'expo-notifications'
          ? [
              'expo-notifications',
              {
                enableBackgroundRemoteNotifications: true,
                mode: APS_ENVIRONMENT,
                icon: `${OCTOTEK_ASSETS}/notification-icon.png`
              }
            ]
          : plugin
      )
    )
  }
}
