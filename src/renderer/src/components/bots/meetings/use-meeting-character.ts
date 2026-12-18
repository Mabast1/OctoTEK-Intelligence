// A mascot colleague's character without its tile color, drawn once per look while its Meetings tab is
// open, so its call tile shows it on the call's own backdrop instead of on a colored square.
import { useEffect } from 'react'
import { parseBotAvatar } from '../../../../../shared/bot-avatar'
import type { Bot } from '../../../../../shared/bot-types'
import { wornBotOutfit } from '../../../../../shared/bots/bot-avatar-outfit'
import { botSlackIconLook } from '../../../../../shared/bots/bot-slack-icon'
import { drawBotSlackIcon } from '../bot-slack-icon-raster'

export function useMeetingCharacter(bot: Bot, onSent: () => void): void {
  const parsed = parseBotAvatar(bot.avatar)
  const id = parsed?.kind === 'mascot' ? parsed.id : null
  const look = botSlackIconLook(bot)
  const outfit = bot.avatarOutfit
  useEffect(() => {
    if (!id || !look || (outfit && !wornBotOutfit(outfit))) {
      return
    }
    let live = true
    void drawBotSlackIcon(id, null, wornBotOutfit(outfit))
      .then((png) =>
        png && live ? window.api.orcaProfiles.setMeetingCharacter(bot.id, look, png) : false
      )
      .then((sent) => {
        if (sent && live) {
          onSent()
        }
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [bot.id, id, look, outfit, onSent])
}
