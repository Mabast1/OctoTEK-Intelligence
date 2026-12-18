// Finds a joinable Zoom, Google Meet or Microsoft Teams link in free text (an invite's location,
// description or body) and names its platform.

export type MeetingPlatform = 'zoom' | 'google_meet' | 'microsoft_teams'

export type MeetingLink = { platform: MeetingPlatform; url: string }

const PATTERNS: { platform: MeetingPlatform; pattern: RegExp }[] = [
  {
    platform: 'zoom',
    pattern:
      /https:\/\/(?:[\w-]+\.)?zoom(?:gov)?\.us\/(?:j|w|s|my|wc\/join)\/[\w.-]+(?:\?[^\s<>"')\]]*)?/i
  },
  { platform: 'google_meet', pattern: /https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}/i },
  {
    platform: 'microsoft_teams',
    pattern:
      /https:\/\/(?:teams\.microsoft\.com\/(?:l\/meetup-join|meet)\/|teams\.live\.com\/meet\/)[^\s<>"')\]]+/i
  }
]

// Outlook and Gmail wrap links in their own redirectors; look through the ones we know.
function unwrapSafeLinks(text: string): string {
  return text.replace(
    /https:\/\/[\w.-]*(?:safelinks\.protection\.outlook\.com|google\.com\/url)\/?\?[^\s<>"')\]]+/gi,
    (wrapped) => {
      try {
        const url = new URL(wrapped.replace(/&amp;/g, '&'))
        return url.searchParams.get('url') ?? url.searchParams.get('q') ?? wrapped
      } catch {
        return wrapped
      }
    }
  )
}

/** The first meeting link in `text`, in the order the text gives them. */
export function findMeetingLink(text: string | undefined | null): MeetingLink | null {
  if (!text) {
    return null
  }
  const plain = unwrapSafeLinks(text.replace(/&amp;/g, '&'))
  let best: (MeetingLink & { index: number }) | null = null
  for (const { platform, pattern } of PATTERNS) {
    const match = pattern.exec(plain)
    if (match && (best === null || match.index < best.index)) {
      best = { platform, url: cleanUrl(match[0]), index: match.index }
    }
  }
  return best && { platform: best.platform, url: best.url }
}

function cleanUrl(url: string): string {
  return url.replace(/[.,;:!?]+$/, '')
}

/** The same meeting written two ways (a tracking query, a trailing slash) compares equal. */
export function meetingKey(link: MeetingLink): string {
  const url = new URL(link.url)
  if (link.platform === 'zoom') {
    const id = /\/(?:j|w|s|wc\/join)\/(\d+)/.exec(url.pathname)?.[1]
    return id ? `zoom:${id}` : `zoom:${url.host}${url.pathname}`.toLowerCase()
  }
  if (link.platform === 'google_meet') {
    return `google_meet:${url.pathname.slice(1).toLowerCase()}`
  }
  return `microsoft_teams:${decodeURIComponent(url.pathname)}`
}
