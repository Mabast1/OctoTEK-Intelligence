import { assert, test } from 'orca/testing'
import { changesFromToolCall } from './capture'

test('reads the code written by edit and write tools, and ignores the rest', () => {
  assert.deepEqual(
    changesFromToolCall('Edit', {
      file_path: '/repo/a.ts',
      old_string: 'let a = 1',
      new_string: 'const a = 1\nexport { a }'
    }).map((c) => [c.file, c.code, c.before]),
    [['/repo/a.ts', 'const a = 1\nexport { a }', 'let a = 1']]
  )
  assert.equal(
    changesFromToolCall('MultiEdit', {
      file_path: '/repo/b.ts',
      edits: [
        { old_string: 'a', new_string: 'b()' },
        { old_string: 'same', new_string: 'same' }
      ]
    }).length,
    1
  )
  assert.equal(
    changesFromToolCall('Write', { file_path: '/repo/c.py', content: 'print(1)\n' })[0]?.startLine,
    1
  )
  assert.deepEqual(changesFromToolCall('Bash', { command: 'npm test' }), [])
  assert.deepEqual(changesFromToolCall('Read', { file_path: '/repo/a.ts' }), [])
  assert.deepEqual(changesFromToolCall('Edit', 'not an object'), [])
})

test('reads patches wherever an agent puts them in the tool input', () => {
  const changes = changesFromToolCall('apply_patch', {
    command: [
      'apply_patch',
      '*** Begin Patch\n*** Add File: x.go\n+package x\n+func X() {}\n*** End Patch'
    ]
  })
  assert.deepEqual(
    changes.map((c) => c.file),
    ['x.go']
  )
})
