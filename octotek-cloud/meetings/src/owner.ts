// Who in a call is the colleague's owner. Calls only give display names, so this goes by name:
// a name the owner claimed, their full name, or their first name when nobody else shares it.

export type OwnerHints = {
  ownerName: string | undefined
  /** Names the owner claimed: in this call, then remembered from earlier calls. */
  claimed: string[]
  remembered: string[]
  /** Everyone seen in the call, to tell two people with the same first name apart. */
  people: string[]
}

export function callName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^\p{L}\p{N}@.'\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function firstName(name: string): string {
  return callName(name).split(/[\s.@_-]+/)[0] ?? ''
}

export function isOwnerSpeaker(speaker: string, hints: OwnerHints): boolean {
  const name = callName(speaker)
  if (!name) {
    return false
  }
  if ([...hints.claimed, ...hints.remembered].some((entry) => callName(entry) === name)) {
    return true
  }
  // Once the owner pointed themselves out in this call, nobody else passes on a name alone.
  if (hints.claimed.length > 0) {
    return false
  }
  const owner = callName(hints.ownerName ?? '')
  if (!owner) {
    return false
  }
  if (name === owner) {
    return true
  }
  const first = firstName(owner)
  if (first.length < 2 || firstName(speaker) !== first) {
    return false
  }
  const namesakes = new Set(
    hints.people.map(callName).filter((entry) => entry && firstName(entry) === first)
  )
  namesakes.add(name)
  return namesakes.size === 1
}
