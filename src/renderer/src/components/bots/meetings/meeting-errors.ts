// Words for why meetings can't be reached, or why a call action failed.
import type { Translate } from '@/i18n/use-translate'

export function unavailableText(reason: string, t: Translate): string {
  switch (reason) {
    case 'signed-out':
      return t('bots.meetings.signedOut', 'Sign in to Pintella™ to bring colleagues to your calls.')
    case 'offline':
      return t('bots.meetings.offline', 'Meetings could not be reached. Check your connection.')
    case 'unsupported':
      return t('bots.meetings.unsupported', 'Only colleagues on this computer can join calls.')
    default:
      return t('bots.meetings.unavailable', 'Meetings are not available right now.')
  }
}

export function joinErrorText(error: string, t: Translate): string {
  switch (error) {
    case 'invalid_link':
      return t(
        'bots.meetings.error.link',
        'That is not a Zoom, Google Meet or Microsoft Teams link.'
      )
    case 'signed_out':
      return t('bots.meetings.error.signedOut', 'Sign in to Pintella™ first.')
    case 'offline':
      return t(
        'bots.meetings.error.offline',
        'Meetings could not be reached. Check your connection.'
      )
    default:
      return t('bots.meetings.error.failed', 'Something went wrong. Try again.')
  }
}
