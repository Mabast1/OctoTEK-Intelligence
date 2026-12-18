import { describe, expect, it } from 'vitest'
import { Directory } from '../src/directory'
import { readInviteMail } from '../src/invite-mail'
import { MemoryKv } from '../src/kv'
import { senderVerified } from '../src/mail-auth'
import { verifyRecallWebhook } from '../src/recall'
import { readToken, signToken } from '../src/tokens'

describe('signed tile tokens', () => {
  it('reads its own token and refuses a changed or expired one', async () => {
    const token = await signToken('s3cret', { a: 'acct', m: 'meet-1', b: 'bot', e: 2_000 })
    expect(await readToken('s3cret', token, 1_000)).toEqual({
      a: 'acct',
      m: 'meet-1',
      b: 'bot',
      e: 2_000
    })
    expect(await readToken('s3cret', token, 3_000)).toBeNull()
    expect(await readToken('other', token, 1_000)).toBeNull()
    const forged = await signToken('other', { a: 'victim', m: 'meet-1', b: 'bot', e: 2_000 })
    expect(
      await readToken('s3cret', `${forged.split('.')[0]}.${token.split('.')[1]}`, 1_000)
    ).toBeNull()
  })
})

describe('Recall webhook signatures', () => {
  it('accepts the workspace signature and nothing else', async () => {
    const secret = `whsec_${btoa('0123456789abcdef0123456789abcdef')}`
    const body = '{"event":"bot.done"}'
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode('0123456789abcdef0123456789abcdef'),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
    const sig = btoa(
      String.fromCharCode(
        ...new Uint8Array(
          await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`msg_1.1000.${body}`))
        )
      )
    )
    const headers = (signature: string, ts = '1000') =>
      new Headers({
        'webhook-id': 'msg_1',
        'webhook-timestamp': ts,
        'webhook-signature': signature
      })
    expect(await verifyRecallWebhook(headers(`v1,bogus v1,${sig}`), body, secret, 1_000_000)).toBe(
      true
    )
    expect(await verifyRecallWebhook(headers(`v1,${sig}`), `${body} `, secret, 1_000_000)).toBe(
      false
    )
    expect(await verifyRecallWebhook(headers(`v1,${sig}`), body, secret, 2_000_000)).toBe(false)
  })
})

describe('invite sender check', () => {
  const headers = (results: string) => new Headers({ 'authentication-results': results })
  it('needs DMARC or DKIM aligned with the From domain', () => {
    expect(
      senderVerified(headers('mx.cloudflare.net; dmarc=pass header.from=acme.com'), 'sam@acme.com')
    ).toBe(true)
    expect(
      senderVerified(headers('mx; dkim=pass header.d=acme.com; spf=pass'), 'sam@mail.acme.com')
    ).toBe(true)
    expect(
      senderVerified(
        headers('mx; dkim=pass header.d=evil.com; spf=pass smtp.mailfrom=acme.com'),
        'sam@acme.com'
      )
    ).toBe(false)
    expect(senderVerified(headers('mx; dmarc=fail header.from=acme.com'), 'sam@acme.com')).toBe(
      false
    )
    expect(senderVerified(new Headers(), 'sam@acme.com')).toBe(false)
  })
})

describe('colleague addresses', () => {
  it('routes each address to its colleague, keeps old names and frees them on removal', async () => {
    const directory = new Directory(new MemoryKv())
    expect(await directory.claimHandle('a1', 'Sarah Lee')).toBe('sarah-lee')
    expect(await directory.claimHandle('a2', 'sarah lee')).toBe('sarah-lee2')
    expect(await directory.claimAddress('a1', 'b1', 'Nova', 'meet.pintella.ai')).toBe(
      'nova.sarah-lee@meet.pintella.ai'
    )
    expect(await directory.claimAddress('a1', 'b1', 'Nova Prime', 'meet.pintella.ai')).toBe(
      'nova-prime.sarah-lee@meet.pintella.ai'
    )
    expect(await directory.owner('NOVA.Sarah-Lee+cal@meet.pintella.ai')).toEqual({
      account: 'a1',
      botId: 'b1'
    })
    expect(await directory.owner('nova.sarah-lee2@meet.pintella.ai')).toBeUndefined()
    await directory.release('a1', 'b1')
    expect(await directory.owner('nova.sarah-lee@meet.pintella.ai')).toBeUndefined()
  })
})

describe('invite emails', () => {
  it('finds the calendar invite inside a real MIME message', async () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'METHOD:REQUEST',
      'BEGIN:VEVENT',
      'UID:abc@google.com',
      'DTSTART:20261218T150000Z',
      'DTEND:20261218T153000Z',
      'SUMMARY:Design review',
      'X-GOOGLE-CONFERENCE:https://meet.google.com/abc-defg-hij',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n')
    const raw = [
      'From: Sam Lee <sam@acme.com>',
      'To: nova.sarah@meet.pintella.ai',
      'Subject: Invitation: Design review',
      'Message-ID: <m1@acme.com>',
      'MIME-Version: 1.0',
      'Content-Type: multipart/mixed; boundary="b"',
      '',
      '--b',
      'Content-Type: text/plain; charset=utf-8',
      '',
      'Join with Google Meet',
      '--b',
      'Content-Type: text/calendar; charset=utf-8; method=REQUEST',
      'Content-Transfer-Encoding: base64',
      '',
      btoa(ics),
      '--b--',
      ''
    ].join('\r\n')
    const mail = await readInviteMail(raw, 'UTC')
    expect(mail.from).toBe('sam@acme.com')
    expect(mail.calendar?.method).toBe('REQUEST')
    expect(mail.calendar?.events[0]?.link?.url).toBe('https://meet.google.com/abc-defg-hij')
    expect(mail.calendar?.events[0]?.start).toBe(Date.UTC(2026, 11, 18, 15))
  })
})
