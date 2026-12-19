import { describe, expect, it } from 'vitest'
import { RecallClient, type BotRequest } from '../src/recall'

const REQUEST: BotRequest = {
  meetingUrl: 'https://meet.google.com/abc-defg-hij',
  platform: 'google_meet',
  botName: 'Nova · Designer',
  still: '/9j/AAAA',
  tileUrl: 'https://meet.pintella.ai/tile/x',
  realtimeUrl: 'https://meet.pintella.ai/v1/recall/realtime/x',
  joinMessage: 'Hi',
  transcribe: true,
  metadata: { account: 'a', meeting: 'm', colleague: 'c' }
}

describe('RecallClient.createBot', () => {
  it('still sends the colleague when Recall refuses its still picture', async () => {
    const bodies: Record<string, unknown>[] = []
    const client = new RecallClient({
      apiKey: 'k',
      region: 'us-west-2',
      fetchImpl: async (_url, init) => {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>
        bodies.push(body)
        return body.automatic_video_output
          ? new Response('{"automatic_video_output":["not allowed"]}', { status: 400 })
          : new Response('{"id":"rb1"}', { status: 201 })
      }
    })
    expect(await client.createBot(REQUEST, 0)).toEqual({ id: 'rb1' })
    expect(bodies).toHaveLength(2)
    expect(bodies[0]!.automatic_video_output).toEqual({
      in_call_recording: { kind: 'jpeg', b64_data: '/9j/AAAA' },
      in_call_not_recording: { kind: 'jpeg', b64_data: '/9j/AAAA' }
    })
    expect(bodies[1]!.output_media).toBeDefined()
  })
})
