// Files wrangler bundles as bytes (see "rules" in wrangler.jsonc).
declare module '*.woff2' {
  const data: ArrayBuffer
  export default data
}
