// Every colleague on this computer gets its character layer (its picture without the background) made as
// soon as its picture is set, and kept by the app, which sends it to the meetings service ahead of any
// call: a joining colleague never waits for a cutout. A mascot is drawn without its tile; an upload has its
// plain background cut out. One at a time, once per look per session; the app drops a layer it already has.
import { useEffect } from 'react'
import { readBots, subscribeToBotChanges } from '@/lib/bot-catalog-snapshot'
import { encodeBase64Bytes } from '@/lib/base64-bytes'
import { BOT_AVATAR_SIZE, parseBotAvatar } from '../../../../../shared/bot-avatar'
import type { Bot } from '../../../../../shared/bot-types'
import { wornBotOutfit } from '../../../../../shared/bots/bot-avatar-outfit'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../shared/execution-host/execution-host'
import { cutAvatarBackground } from '../../../../../shared/octotek/avatar-cutout'
import { meetingCharacterLook } from '../../../../../shared/octotek/meeting-character-look'
import { readBotUploadSrc } from '../bot-avatar-image'
import { drawBotSlackIcon } from '../bot-slack-icon-raster'

const made = new Map<string, string>()
let running = false

async function uploadCharacter(bot: Bot, version: string): Promise<string | null> {
  const src = await readBotUploadSrc(bot, version)
  if (!src) {
    return null
  }
  const image = new Image()
  image.src = src
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = BOT_AVATAR_SIZE
  try {
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) {
      return null
    }
    context.drawImage(image, 0, 0, BOT_AVATAR_SIZE, BOT_AVATAR_SIZE)
    const pixels = context.getImageData(0, 0, BOT_AVATAR_SIZE, BOT_AVATAR_SIZE)
    // A busy photo stays whole: the app then sends the picture itself.
    if (cutAvatarBackground(pixels.data, BOT_AVATAR_SIZE, BOT_AVATAR_SIZE).mode === 'whole') {
      return null
    }
    context.putImageData(pixels, 0, 0)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    return blob ? encodeBase64Bytes(new Uint8Array(await blob.arrayBuffer())) : null
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
}

function characterOf(bot: Bot): Promise<string | null> {
  const parsed = parseBotAvatar(bot.avatar)
  if (parsed?.kind === 'upload') {
    return uploadCharacter(bot, parsed.version)
  }
  if (parsed?.kind !== 'mascot' || (bot.avatarOutfit && !wornBotOutfit(bot.avatarOutfit))) {
    return Promise.resolve(null)
  }
  // No tile color: the mascot's own background is clear and it has no rim.
  return drawBotSlackIcon(parsed.id, null, wornBotOutfit(bot.avatarOutfit))
}

async function makeAll(): Promise<void> {
  if (running) {
    return
  }
  running = true
  try {
    for (;;) {
      const bot = readBots().find(
        (entry) =>
          entry.hostId === LOCAL_EXECUTION_HOST_ID &&
          !entry.shareViewer &&
          meetingCharacterLook(entry) !== null &&
          made.get(entry.id) !== meetingCharacterLook(entry)
      )
      if (!bot) {
        return
      }
      const look = meetingCharacterLook(bot)!
      made.set(bot.id, look)
      const png = await characterOf(bot).catch(() => null)
      if (png) {
        await window.api.orcaProfiles.setMeetingCharacter(bot.id, look, png).catch(() => false)
      }
    }
  } finally {
    running = false
  }
}

/** Mounted while bots are on and Pintella™ sign-in is available. */
export function MeetingCharactersPublisher(): null {
  useEffect(() => {
    void makeAll()
    return subscribeToBotChanges(() => void makeAll())
  }, [])
  return null
}
