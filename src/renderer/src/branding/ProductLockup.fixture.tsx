import { defineFixture } from '../component-fixtures/component-fixture'
import logo from '../../../../resources/logo.svg'
import { LandingBrand } from '../components/onboarding/landing/landing-layout'
import { ProductLockup } from './ProductLockup'

export const startScreen = defineFixture({
  width: 520,
  render: () => (
    <div className="flex flex-col items-center gap-5 p-10">
      <LandingBrand />
    </div>
  )
})

export const onboardingHeader = defineFixture({
  width: 420,
  render: () => (
    <div className="p-8">
      <div className="flex items-center gap-3 text-base font-semibold tracking-tight">
        <img
          src={logo}
          alt=""
          aria-hidden="true"
          className="h-7 w-auto shrink-0 invert dark:invert-0"
        />
        <ProductLockup size="compact" />
      </div>
    </div>
  )
})
