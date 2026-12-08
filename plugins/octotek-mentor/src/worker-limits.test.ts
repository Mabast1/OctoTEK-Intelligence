// The guarantees that protect the learner's AI credit, driven through the real worker: nothing
// reaches the provider while paused, and the daily budget is counted and enforced.
import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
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

/** A provider command that records every call it gets, and answers like the tutor. */
async function countingProvider(): Promise<{ command: string; calls: () => Promise<number> }> {
  const dir = await mkdtemp(join(tmpdir(), 'mentor-limits-'))
  const log = join(dir, 'calls.log')
  const script = join(dir, 'provider.mjs')
  const reply = 'A closure keeps its variables.\n```json\n{"card":{"front":"F","back":"B"}}\n```'
  await writeFile(
    script,
    `import{appendFileSync}from'node:fs';process.stdin.resume();process.stdin.on('end',()=>{appendFileSync(${JSON.stringify(log)},'x');process.stdout.write(${JSON.stringify(reply)})})`
  )
  return {
    command: `node "${script}"`,
    calls: async () => (await readFile(log, 'utf8').catch(() => '')).length
  }
}

async function mount(command: string, dailyAiUses: number) {
  const host = mockHost({
    capabilities: CAPABILITIES,
    settings: {
      provider: 'custom-command',
      customCommand: command,
      gitFallback: false,
      dailyAiUses
    },
    results: { 'agents.list': { agents: [] }, 'statusBar.update': { ok: true } }
  })
  const worker = await mountWorker(main, {
    host,
    events: ['agent.status.changed'],
    hooks: ['agent.tool.after']
  })
  await worker.request('mentor.sample')
  return { host, worker }
}

const EDIT = {
  agent: 'claude',
  workspaceId: 'ws1',
  terminalId: 't1',
  tool: 'Edit',
  input: {
    file_path: '/r/a.ts',
    old_string: 'a',
    new_string: 'try {\n  await load()\n} catch (error) {\n  report(error)\n}'
  }
}

for (const mode of ['indefinite', 'hour', 'tomorrow'] as const) {
  test(`paused (${mode}): no provider call from agent turns, lessons, follow-ups or the tutor`, async () => {
    const provider = await countingProvider()
    const { host, worker } = await mount(provider.command, 50)
    const paused = await worker.request('mentor.pause', { mode })
    assert.equal(paused.paused?.indefinite, mode === 'indefinite')

    const status = { workspaceId: 'ws1', paneKey: 'p', terminalId: 't1', receivedAt: 1 }
    await worker.emit('agent.status.changed', { ...status, state: 'working' })
    await worker.hooks.fire('agent.tool.after', EDIT)
    await worker.emit('agent.status.changed', { ...status, receivedAt: 2, state: 'done' })
    const explained = await worker.request('mentor.explainLatest')
    assert.match(explained.message, /paused/)

    const view = await worker.request('mentor.view', { limit: 5 })
    const lesson = view.lessons[0]!
    const asked = await worker.request('mentor.ask', { lessonId: lesson.id, question: 'Why?' })
    assert.match(asked.answer, /paused/)
    assert.equal(asked.saved, false)
    const tutor = await worker.request('mentor.tutor', {
      conceptId: lesson.concepts[0]!,
      action: 'quiz'
    })
    assert.match(tutor.error ?? '', /paused/)

    await new Promise((resolve) => setTimeout(resolve, 1800))
    assert.equal(await provider.calls(), 0)
    const stored = host.data().storage.state as { lessons: unknown[] }
    assert.equal(stored.lessons.length, 1, 'only the sample lesson')
    await worker.deactivate()
  })
}

test('every AI request counts toward the day, and past the budget the tutor refuses', async () => {
  const provider = await countingProvider()
  const { worker } = await mount(provider.command, 2)
  const view = await worker.request('mentor.view', { limit: 5 })
  const conceptId = view.lessons[0]!.concepts[0]!
  assert.equal(view.aiUsesToday, 0)
  assert.equal(view.dailyAiUses, 2)

  const first = await worker.request('mentor.tutor', { conceptId, action: 'simple' })
  assert.equal(first.error, undefined)
  assert.equal(first.thread.messages.length, 2)
  assert.deepEqual(first.thread.messages[1]!.card, { front: 'F', back: 'B' })
  const second = await worker.request('mentor.tutor', { conceptId, action: 'ask', text: 'And?' })
  assert.equal(second.error, undefined)
  const third = await worker.request('mentor.tutor', { conceptId, action: 'example' })
  assert.match(third.error ?? '', /today's 2 AI requests/)

  assert.equal(await provider.calls(), 2)
  const after = await worker.request('mentor.view', { limit: 5 })
  assert.equal(after.aiUsesToday, 2)
  const page = await worker.request('mentor.conceptPage', { conceptId })
  assert.match(page?.tutorBlocked ?? '', /AI requests/)

  // Saving the answer as a card is free: no AI call.
  const saved = await worker.request('mentor.saveTutorCard', {
    conceptId,
    messageId: first.thread.messages[1]!.id
  })
  assert.ok(saved.saved)
  assert.equal(await provider.calls(), 2)
  await worker.deactivate()
})
