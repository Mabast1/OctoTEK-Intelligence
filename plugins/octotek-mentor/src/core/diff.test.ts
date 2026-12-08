import { assert, test } from 'orca/testing'
import { changeKey, parseApplyPatch, parseUnifiedDiff } from './diff'

test('reads added code, the code it replaced and where it starts from a git diff', () => {
  const diff = [
    'diff --git a/src/a.ts b/src/a.ts',
    'index 1..2 100644',
    '--- a/src/a.ts',
    '+++ b/src/a.ts',
    '@@ -10,4 +10,5 @@ export function a() {',
    ' const x = 1',
    '-return x',
    '+if (x > 0) {',
    '+  return x * 2',
    '+}',
    ' // end',
    'diff --git a/new.py b/new.py',
    'new file mode 100644',
    '--- /dev/null',
    '+++ b/new.py',
    '@@ -0,0 +1,2 @@',
    '+def f():',
    '+    return 1',
    'diff --git a/gone.ts b/gone.ts',
    '--- a/gone.ts',
    '+++ /dev/null',
    '@@ -1,1 +0,0 @@',
    '-old'
  ].join('\n')
  const changes = parseUnifiedDiff(diff)
  assert.equal(changes.length, 2)
  assert.deepEqual(changes[0], {
    file: 'src/a.ts',
    code: 'const x = 1\nif (x > 0) {\n  return x * 2\n}\n// end',
    before: 'const x = 1\nreturn x\n// end',
    startLine: 10,
    added: 3,
    removed: 1
  })
  assert.equal(changes[1]?.file, 'new.py')
  assert.equal(changes[1]?.code, 'def f():\n    return 1')
  assert.equal(changes[1]?.before, undefined)
})

test('reads the Begin Patch format agents use for edits', () => {
  const patch = [
    '*** Begin Patch',
    '*** Add File: src/hello.ts',
    '+export const hello = () => "hi"',
    '+export const bye = () => "bye"',
    '*** Update File: src/b.ts',
    '@@ function b',
    ' const a = 1',
    '-const b = 2',
    '+const b = a + 1',
    '*** Delete File: src/c.ts',
    '*** End Patch'
  ].join('\n')
  const changes = parseApplyPatch(patch)
  assert.deepEqual(
    changes.map((c) => [c.file, c.code, c.before ?? null]),
    [
      ['src/hello.ts', 'export const hello = () => "hi"\nexport const bye = () => "bye"', null],
      ['src/b.ts', 'const a = 1\nconst b = a + 1', 'const a = 1\nconst b = 2']
    ]
  )
})

test('the same hunk always gets the same key and a different one a different key', () => {
  assert.equal(changeKey({ file: 'a', code: 'x' }), changeKey({ file: 'a', code: 'x' }))
  assert.notEqual(changeKey({ file: 'a', code: 'x' }), changeKey({ file: 'b', code: 'x' }))
})
