import { assert, test } from 'orca/testing'
import { globToRegExp, isSkippedPath, pickChanges, rankChanges } from './select'

test('lockfiles, build output and user globs are never taught from', () => {
  assert.ok(isSkippedPath('/repo/pnpm-lock.yaml'))
  assert.ok(isSkippedPath('C:\\repo\\dist\\index.js'))
  assert.ok(isSkippedPath('src/api.generated.ts'))
  assert.ok(isSkippedPath('db/migrations/001.sql', ['migrations/**']))
  assert.ok(!isSkippedPath('src/app.ts', ['migrations/**']))
  assert.ok(globToRegExp('*.test.ts').test('src/a.test.ts'))
  assert.ok(!globToRegExp('*.test.ts').test('src/a.ts'))
})

test('real code outranks config, and whitespace-only edits teach nothing', () => {
  const code =
    'export async function load(id: string) {\n  try {\n    const res = await fetch(`/api/${id}`)\n    return await res.json()\n  } catch (error) {\n    throw new Error("load failed", { cause: error })\n  }\n}'
  const ranked = rankChanges(
    [
      { file: 'README.md', code: '# Title\nSome words here\nMore words', added: 3, removed: 0 },
      { file: 'src/load.ts', code, added: 8, removed: 0 },
      {
        file: 'src/same.ts',
        code: 'const a = 1;\nconst b = 2;',
        before: 'const a=1\nconst b=2',
        added: 2,
        removed: 2
      }
    ],
    { concepts: {}, level: 'intermediate' }
  )
  assert.deepEqual(
    ranked.map((c) => c.change.file),
    ['src/load.ts', 'README.md']
  )
  assert.deepEqual(
    pickChanges(ranked, 3).map((c) => c.change.file),
    ['src/load.ts']
  )
  assert.ok(ranked[0]!.detections.some((d) => d.id === 'async-await'))
})
