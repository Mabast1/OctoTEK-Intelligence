// Who a colleague is, as the meetings service shows it: name, role, color, SOUL.md and picture.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { app, nativeImage } from 'electron'
import type { Bot } from '../../../shared/bot-types'
import { isUploadAvatar } from '../../../shared/bot-avatar'
import { soulDescription } from '../../../shared/bot-soul'
import { meetingCharacterLook } from '../../../shared/octotek/meeting-character-look'
import { botRoleColor, botRoleLabel } from '../../../shared/branding/octotek-bot-role'
import type { AnswersMode, InvitePolicy, SpeakingMode } from '../../../shared/octotek/meetings'
import { botHomeFolder, botsRootFolder, localBotHomeFilesystem } from '../../bots/bot-home'
import { mainProcessState as state } from '../../startup/main-process-state'
import { MeetingsRequestError } from './meetings-client'
import {
  ensureAccount,
  hash,
  localBot,
  meetings,
  saveState,
  signedInAccount,
  stateFor,
  type CloudColleague
} from './meetings-session'

const ROLE_HEX: Record<string, string> = {
  pink: '#ff5c8a',
  orange: '#ff8a3d',
  amber: '#e9a23b',
  green: '#2fb874',
  teal: '#1fb2a6',
  blue: '#4d8dff',
  violet: '#8b6cff',
  slate: '#7a879a'
}
const AVATAR_SIZE = 512
const SOUL_MAX = 12_000

function voiceIdOf(
  settings: ColleagueMeetingSettings | undefined,
  current: CloudColleague | undefined
): string | undefined {
  return settings?.voiceId === null ? undefined : (settings?.voiceId ?? current?.voiceId)
}

// Each colleague's character layer (its picture without the background), made by a window as soon as the
// picture is set and kept per look, on disk too, then sent to the meetings service ahead of any call, so a
// joining colleague never waits for a cutout. Until one arrives, the whole picture is sent and the tile
// cuts that out.
const characters = new Map<string, { look: string; png: Buffer }>()
const characterFile = (botId: string, look: string): string =>
  join(
    app.getPath('userData'),
    'pintella-meeting-characters',
    `${botId.replace(/[^\w-]/g, '_')}-${look}.png`
  )

/** True when `png` is this colleague's current look and new; a colleague the service knows gets it now. */
export async function setColleagueCharacter(
  botId: string,
  look: string,
  png: Buffer
): Promise<boolean> {
  const bot = localBot(botId)
  const kept = await characterOf(botId, look)
  if (!bot || meetingCharacterLook(bot) !== look || kept?.equals(png)) {
    return false
  }
  characters.set(botId, { look, png })
  const file = characterFile(botId, look)
  await mkdir(dirname(file), { recursive: true })
    .then(() => writeFile(file, png))
    .catch(() => {})
  void sendIfKnown(bot)
  return true
}

async function characterOf(botId: string, look: string): Promise<Buffer | null> {
  const kept = characters.get(botId)
  if (kept?.look === look) {
    return kept.png
  }
  const png = await readFile(characterFile(botId, look)).catch(() => null)
  if (png) {
    characters.set(botId, { look, png })
  }
  return png
}

async function colleaguePicture(bot: Bot): Promise<Buffer | null> {
  const controller = state.core.runtime?.bots
  if (!controller) {
    return null
  }
  const look = meetingCharacterLook(bot)
  const stored =
    (look ? await characterOf(bot.id, look) : null) ??
    (isUploadAvatar(bot.avatar)
      ? await controller.readAvatarImage(bot.id).catch(() => null)
      : ((await controller.slackIcons.read(bot.id).catch(() => null))?.png ?? null))
  if (!stored) {
    return null
  }
  const image = nativeImage.createFromBuffer(stored)
  const { width, height } = image.getSize()
  if (image.isEmpty()) {
    return null
  }
  return width <= AVATAR_SIZE && height <= AVATAR_SIZE
    ? stored
    : image.resize({ width: AVATAR_SIZE, height: AVATAR_SIZE, quality: 'best' }).toPNG()
}

export type ColleagueMeetingSettings = {
  invitePolicy?: InvitePolicy
  joinMessage?: string
  /** null goes back to the voice the service picks. */
  voiceId?: string | null
  speaking?: SpeakingMode
  answers?: AnswersMode
}

/** Sends a colleague's look and words to the service when they changed since the last send. */
export async function pushColleague(
  bot: Bot,
  settings?: ColleagueMeetingSettings,
  current?: CloudColleague
): Promise<CloudColleague> {
  const account = await signedInAccount()
  if (!account) {
    throw new MeetingsRequestError(401, 'signed_out')
  }
  const record = await stateFor(account)
  await ensureAccount(account)
  const soul =
    (await localBotHomeFilesystem.readText(
      join(botHomeFolder(bot, botsRootFolder()), 'SOUL.md')
    )) ?? ''
  const role = botRoleLabel(bot, soul ? soulDescription(soul) : null) ?? ''
  const profile = {
    name: bot.name,
    role,
    soul: soul.slice(0, SOUL_MAX),
    color: bot.avatarColor ?? ROLE_HEX[botRoleColor(bot, role)] ?? ROLE_HEX.pink,
    invitePolicy: settings?.invitePolicy ?? current?.invitePolicy ?? 'me',
    ...((settings?.joinMessage ?? current?.joinMessage)
      ? { joinMessage: settings?.joinMessage ?? current?.joinMessage }
      : {}),
    language: (app.getLocale() || 'en').split('-')[0] || 'en',
    ...(voiceIdOf(settings, current) ? { voiceId: voiceIdOf(settings, current) } : {}),
    speaking: settings?.speaking ?? current?.speaking ?? 'addressed',
    answers: settings?.answers ?? current?.answers ?? 'owner'
  }
  let saved = current
  const profileHash = hash(profile)
  if (!current || record.profiles[bot.id] !== profileHash || settings) {
    saved = await meetings().call<CloudColleague>(
      'PUT',
      `/v1/meetings/colleagues/${encodeURIComponent(bot.id)}`,
      profile
    )
    record.profiles[bot.id] = profileHash
  }
  const picture = await colleaguePicture(bot)
  const pictureHash = picture ? hash(picture) : ''
  if (picture && (record.pictures[bot.id] !== pictureHash || !saved?.avatarRev)) {
    saved = await meetings().call<CloudColleague>(
      'PUT',
      `/v1/meetings/colleagues/${encodeURIComponent(bot.id)}/avatar`,
      new Uint8Array(picture)
    )
    record.pictures[bot.id] = pictureHash
  }
  await saveState()
  return saved!
}

// A colleague already on the meetings service gets its new layer right away, not at its next call.
async function sendIfKnown(bot: Bot): Promise<void> {
  const account = await signedInAccount().catch(() => null)
  if (account && (await stateFor(account)).profiles[bot.id]) {
    await pushColleague(bot).catch(() => {})
  }
}
