// Which picture a colleague's call-tile character layer was made from, so a stale layer is never used.
import type { Bot } from '../bot-types'
import { botSlackIconLook } from '../bots/bot-slack-icon'

/** Which picture a colleague's character layer was made from: its mascot look, or its upload's version. */
export function meetingCharacterLook(
  bot: Pick<Bot, 'avatar' | 'avatarColor' | 'avatarOutfit'>
): string | null {
  if (bot.avatar?.startsWith('upload:')) {
    const version = bot.avatar.slice('upload:'.length).replace(/[^\w-]/g, '')
    return version ? `upload-${version.slice(0, 100)}` : null
  }
  return botSlackIconLook(bot)
}
