// Whether an email really came from the address in its From line: Cloudflare's receiving server
// records DMARC, DKIM and SPF results in Authentication-Results. An invite only counts as the
// owner's (and books a colleague without asking) when DMARC passed, or DKIM passed for the From
// domain.

function domainOf(address: string): string {
  return address.toLowerCase().split('@')[1]?.trim() ?? ''
}

function aligned(signer: string, fromDomain: string): boolean {
  return (
    signer === fromDomain || fromDomain.endsWith(`.${signer}`) || signer.endsWith(`.${fromDomain}`)
  )
}

export function senderVerified(headers: Headers, from: string): boolean {
  const fromDomain = domainOf(from)
  if (!fromDomain) {
    return false
  }
  const results = [headers.get('authentication-results'), headers.get('arc-authentication-results')]
    .filter((value): value is string => !!value)
    .join(';')
    .toLowerCase()
  for (const clause of results.split(';').map((part) => part.trim())) {
    const dmarc = /^dmarc=pass\b.*header\.from=([^\s;]+)/.exec(clause)
    if (dmarc && aligned(dmarc[1]!, fromDomain)) {
      return true
    }
    const dkim = /^dkim=pass\b.*header\.(?:d|i)=@?([^\s;]+)/.exec(clause)
    if (dkim && aligned(dkim[1]!.replace(/^.*@/, ''), fromDomain)) {
      return true
    }
  }
  return false
}
