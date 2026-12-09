import { renderOctotekQrSvg } from '../../../../../shared/branding/octotek-qr-svg'

export type MobilePairingQrResult =
  | { ok: true; qrDataUrl: string; qrSize: number }
  | { ok: false; reason: 'encoding_failed' }

// OctoTEK: branded vector QR (octopus in the middle needs level Q or higher); shown at a fixed size.
const DISPLAY_SIZE_PX = 256

export async function encodeMobilePairingQr(pairingUrl: string): Promise<MobilePairingQrResult> {
  try {
    const { default: QRCode } = await import('qrcode')
    const qrCode = QRCode.create(pairingUrl, { errorCorrectionLevel: 'Q' })
    const svg = renderOctotekQrSvg(qrCode.modules)
    const qrDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`
    return { ok: true, qrDataUrl, qrSize: DISPLAY_SIZE_PX }
  } catch {
    return { ok: false, reason: 'encoding_failed' }
  }
}
