import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      // The token test mints with the login worker's own code.
      '@noble/curves': here('./node_modules/@noble/curves')
    }
  },
  test: { include: ['test/**/*.test.ts'] }
})
