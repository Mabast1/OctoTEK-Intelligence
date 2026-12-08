// Drives the real worker through an agent turn: tool calls in, a lesson and review cards out.
import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as main from './worker'

const CAPABILITIES = [
  'storage:own',
  'settings:own',
  'secrets:own',
  'agent:read',
  'workspace:read',
  'workspace:write',
  'notifications:show'
]

async function until<T>(read: () => T | undefined, attempts = 200): Promise<T> {
  for (let i = 0; i < attempts; i++) {
    const value = read()
    if (value !== undefined) {
      return value
    }
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  throw new Error('timed out waiting for the worker')
}

test('an agent turn that edits code becomes one lesson with review cards, offline', async () => {
  const host = mockHost({
    capabilities: CAPABILITIES,
    settings: { provider: 'offline', gitFallback: false },
    results: { 'agents.list': { agents: [] }, 'statusBar.update': { ok: true } }
  })
  const worker = await mountWorker(main, {
    host,
    events: ['agent.status.changed'],
    hooks: ['agent.tool.after']
  })
  const base = { workspaceId: 'ws1', paneKey: 'p1', terminalId: 't1', receivedAt: 1 }
  await worker.emit('agent.status.changed', { ...base, state: 'working' })
  await worker.hooks.fire('agent.tool.after', {
    agent: 'claude',
    workspaceId: 'ws1',
    terminalId: 't1',
    tool: 'Write',
    input: { file_path: '/repo/package-lock.json', content: '{\n  "lockfileVersion": 3\n}' }
  })
  await worker.hooks.fire('agent.tool.after', {
    agent: 'claude',
    workspaceId: 'ws1',
    terminalId: 't1',
    tool: 'Edit',
    input: {
      file_path: '/repo/src/user.ts',
      old_string: 'return db.find(id)',
      new_string:
        'try {\n    return await db.find(id)\n  } catch (error) {\n    throw new Error(`user ${id}`, { cause: error })\n  }'
    }
  })
  await worker.emit('agent.status.changed', { ...base, state: 'done' })

  const state = await until(() => {
    const stored = host.data().storage.state as
      | { lessons?: { snippet: { file: string }; concepts: string[] }[]; cards?: unknown[] }
      | undefined
    return stored?.lessons?.length ? stored : undefined
  })
  assert.equal(state.lessons!.length, 1)
  assert.equal(state.lessons![0]!.snippet.file, '/repo/src/user.ts')
  assert.ok(state.lessons![0]!.concepts.includes('try-catch'))
  assert.ok((state.cards ?? []).length > 0)

  const view = await worker.request('mentor.view', { limit: 10 })
  assert.equal(view.summary.newLessons, 1)
  assert.equal(view.concepts['try-catch']?.stage, 'learning')
  assert.ok(worker.posts.some((p) => p.event === 'mentor.changed'))
  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})

test('a failed or paused turn teaches nothing', async () => {
  const host = mockHost({
    capabilities: CAPABILITIES,
    settings: { provider: 'offline', gitFallback: false },
    results: { 'statusBar.update': { ok: true } }
  })
  const worker = await mountWorker(main, {
    host,
    events: ['agent.status.changed'],
    hooks: ['agent.tool.after']
  })
  const edit = {
    agent: 'claude',
    workspaceId: 'ws1',
    terminalId: 't1',
    tool: 'Edit',
    input: {
      file_path: '/r/a.ts',
      old_string: 'a',
      new_string: 'const a = await load()\nexport default a'
    }
  }
  await worker.emit('agent.status.changed', {
    workspaceId: 'ws1',
    paneKey: 'p',
    terminalId: 't1',
    receivedAt: 1,
    state: 'working'
  })
  await worker.hooks.fire('agent.tool.after', edit)
  await worker.emit('agent.status.changed', {
    workspaceId: 'ws1',
    paneKey: 'p',
    terminalId: 't1',
    receivedAt: 2,
    state: 'done',
    mainAgent: { state: 'done', outcome: 'failure', stateStartedAt: 2 }
  })
  await worker.request('mentor.pause', { mode: 'hour' })
  await worker.emit('agent.status.changed', {
    workspaceId: 'ws1',
    paneKey: 'p',
    terminalId: 't1',
    receivedAt: 3,
    state: 'working'
  })
  await worker.hooks.fire('agent.tool.after', edit)
  await worker.emit('agent.status.changed', {
    workspaceId: 'ws1',
    paneKey: 'p',
    terminalId: 't1',
    receivedAt: 4,
    state: 'done'
  })
  await new Promise((resolve) => setTimeout(resolve, 1800))
  const stored = host.data().storage.state as { lessons: unknown[] }
  assert.equal(stored.lessons.length, 0)
  await worker.deactivate()
})

test('a chat agent turn with no tool calls is taught from the git working tree', async () => {
  const repo = await mkdtemp(join(tmpdir(), 'mentor-chat-'))
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: repo })
  git('init', '-q')
  await mkdir(join(repo, 'src'))
  await writeFile(join(repo, 'src', 'old.ts'), 'export const a = 1\n')
  git('add', '.')
  git('commit', '-q', '-m', 'init')
  // Already uncommitted before the turn: must not be taught as the agent's work.
  await writeFile(join(repo, 'src', 'old.ts'), 'export const a = 2\n')

  const host = mockHost({
    capabilities: CAPABILITIES,
    settings: { provider: 'offline', gitFallback: true },
    results: {
      // Why the identity id: workspace.list names worktrees by it, while events carry the raw id.
      'workspace.list': {
        workspaces: [
          {
            id: 'identity:repo',
            kind: 'worktree',
            name: 'repo',
            path: repo,
            branch: 'main',
            hostId: 'local'
          }
        ],
        truncated: false
      },
      'agents.list': { agents: [] },
      'statusBar.update': { ok: true }
    }
  })
  const worker = await mountWorker(main, {
    host,
    events: ['agent.status.changed'],
    hooks: ['agent.tool.after']
  })
  // A native chat pane: no terminal, and no agent.tool.after hooks.
  const base = {
    workspaceId: 'raw-worktree-id',
    workspaceListId: 'identity:repo',
    paneKey: 'structured-agent-session-s1:0000',
    receivedAt: 1
  }
  await worker.emit('agent.status.changed', { ...base, state: 'working' })
  // Let the worker record the baseline before the agent writes.
  await new Promise((resolve) => setTimeout(resolve, 500))
  await writeFile(
    join(repo, 'src', 'retry.ts'),
    'export async function retry(fn: () => Promise<void>) {\n  try {\n    await fn()\n  } catch (error) {\n    await fn()\n  }\n}\n'
  )
  await worker.emit('agent.status.changed', {
    ...base,
    receivedAt: 2,
    state: 'done',
    mainAgent: { state: 'done', outcome: 'success', stateStartedAt: 2 }
  })

  const state = await until(() => {
    const stored = host.data().storage.state as
      | { lessons?: { snippet: { file: string; workspaceId: string | null } }[] }
      | undefined
    return stored?.lessons?.length ? stored : undefined
  }, 500)
  assert.equal(state.lessons!.length, 1)
  assert.equal(state.lessons![0]!.snippet.file, 'src/retry.ts')
  assert.equal(state.lessons![0]!.snippet.workspaceId, 'identity:repo')
  await worker.deactivate()
})

async function teachOneEdit(settings: Record<string, string | boolean>) {
  const host = mockHost({
    capabilities: CAPABILITIES,
    settings: { gitFallback: false, ...settings },
    results: { 'agents.list': { agents: [] }, 'statusBar.update': { ok: true } }
  })
  const worker = await mountWorker(main, {
    host,
    events: ['agent.status.changed'],
    hooks: ['agent.tool.after']
  })
  await worker.hooks.fire('agent.tool.after', {
    agent: 'codex',
    workspaceId: 'ws',
    terminalId: 't',
    tool: 'Edit',
    input: {
      file_path: '/r/sum.js',
      old_string: '',
      new_string: 'export function sum(xs) {\n  return xs.reduce((a, b) => a + b, 0)\n}'
    }
  })
  await worker.request('mentor.explainLatest')
  const state = await until(() => {
    const stored = host.data().storage.state as
      | {
          lessons?: { title: string; generatedBy: string }[]
          lastError: { message: string } | null
        }
      | undefined
    return stored?.lessons?.length ? stored : undefined
  }, 500)
  await worker.deactivate()
  return state
}

test('a provider command gets the prompt on stdin and its JSON reply becomes the lesson', async () => {
  const reply = JSON.stringify({
    title: 'Summing with reduce',
    concepts: [{ id: 'array-methods', name: 'map / filter / reduce' }],
    predict: { question: 'What does sum([]) return?', answer: '0, the starting value.' },
    whatItDoes: 'Adds the numbers.',
    whyThisWay: 'reduce folds a list into one value.',
    steps: [{ label: 'Fold the list', lines: '2', detail: 'Starts at 0.' }],
    pitfalls: ['Without the 0, an empty list throws.'],
    cards: [{ kind: 'predict', concept: 'array-methods', prompt: 'sum([2, 3])?', answer: '5' }]
  })
  const dir = await mkdtemp(join(tmpdir(), 'mentor-test-'))
  const script = join(dir, 'provider.mjs')
  await writeFile(
    script,
    `let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{if(!s.includes('sum.js'))process.exit(9);process.stdout.write(${JSON.stringify(`Sure!\n${reply}`)})})`
  )
  const state = await teachOneEdit({
    provider: 'custom-command',
    customCommand: `node "${script}"`
  })
  assert.equal(state.lessons![0]!.title, 'Summing with reduce')
  assert.equal(state.lessons![0]!.generatedBy, 'ai')
  assert.equal(state.lastError, null)
})

test('when the provider fails the lesson is still written offline and the error is shown', async () => {
  const state = await teachOneEdit({
    provider: 'custom-command',
    customCommand: 'node -e "process.exit(3)"'
  })
  assert.equal(state.lessons![0]!.generatedBy, 'offline')
  assert.match(state.lastError!.message, /exited with 3/)
})
