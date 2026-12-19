import QRCode from 'qrcode'

export interface EnclosureQrPayload {
  enclosureId: string
  enclosureName: string
  facilityId: string
  facilityName: string
}

export function buildEnclosureQrValue(payload: EnclosureQrPayload): string {
  return JSON.stringify({
    system: 'FERONIA',
    type: 'ENCLOSURE',
    enclosureId: payload.enclosureId,
    facilityId: payload.facilityId,
    url: `/admin/facilities/${payload.facilityId}?enclosure=${payload.enclosureId}`,
  })
}

export async function generateEnclosureQrDataUrl(payload: EnclosureQrPayload): Promise<string> {
  const value = buildEnclosureQrValue(payload)
  return QRCode.toDataURL(value, {
    width: 280,
    margin: 2,
    color: {
      dark: '#116B34',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  })
}

export function downloadEnclosureQrPng(dataUrl: string, enclosureId: string): void {
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = `${enclosureId}-feronia-qr.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Prints the QR label card via a hidden sandboxed iframe so window.open is never needed.
 */
export function printEnclosureQrCard(dataUrl: string, payload: EnclosureQrPayload): void {
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  iframe.setAttribute('aria-hidden', 'true')
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument || iframe.contentWindow?.document
  if (!doc) {
    document.body.removeChild(iframe)
    return
  }

  doc.open()
  doc.write(`<!doctype html>
<html>
  <head>
    <title>FERONIA QR - ${escapeHtml(payload.enclosureId)}</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 32px; display: flex; justify-content: center; background: #fff; color: #1c1917; }
      .card { border: 2px solid #116B34; border-radius: 16px; padding: 24px 28px; text-align: center; max-width: 320px; }
      .brand { font-size: 11px; font-weight: 700; letter-spacing: 0.14em; color: #116B34; text-transform: uppercase; margin-bottom: 10px; }
      img { width: 220px; height: 220px; display: block; margin: 0 auto 14px; }
      .code { font-size: 22px; font-weight: 800; margin: 0 0 4px; }
      .name { font-size: 14px; font-weight: 600; color: #44403c; margin: 0 0 4px; }
      .facility { font-size: 12px; color: #78716c; margin: 0; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="brand">FERONIA Wildlife Facility</div>
      <img src="${dataUrl}" alt="${escapeHtml(payload.enclosureId)} QR Code" />
      <p class="code">${escapeHtml(payload.enclosureId)}</p>
      <p class="name">${escapeHtml(payload.enclosureName)}</p>
      <p class="facility">${escapeHtml(payload.facilityName)}</p>
    </div>
  </body>
</html>`)
  doc.close()

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe)
        }
      }, 1000)
    }
  }, 150)
}
