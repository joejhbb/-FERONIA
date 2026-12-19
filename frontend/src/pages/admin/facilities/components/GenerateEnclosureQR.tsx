import { useEffect, useState } from 'react'
import { Download, Printer, QrCode, X } from 'lucide-react'
import type { EnrichedEnclosure } from '../../../../types/enclosure'
import {
  downloadEnclosureQrPng,
  generateEnclosureQrDataUrl,
  printEnclosureQrCard,
} from '../../../../services/qrService'

interface GenerateEnclosureQRProps {
  enclosure: EnrichedEnclosure
  onClose: () => void
}

export default function GenerateEnclosureQR({
  enclosure,
  onClose,
}: GenerateEnclosureQRProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void generateEnclosureQrDataUrl({
      enclosureId: enclosure.id,
      enclosureName: enclosure.name,
      facilityId: enclosure.facilityId,
      facilityName: enclosure.facilityName,
    })
      .then((url) => {
        if (active) setQrDataUrl(url)
      })
      .catch(() => {
        if (active) setError('Unable to generate enclosure QR code.')
      })

    return () => {
      active = false
    }
  }, [enclosure.id, enclosure.name, enclosure.facilityId, enclosure.facilityName])

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-sora text-base font-bold text-stone-900">
                Enclosure QR Code
              </h2>
              <p className="text-xs text-stone-500">
                Linked to {enclosure.id} · {enclosure.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center text-center">
          <div className="w-full p-5 rounded-2xl bg-[#F7F9F7] border border-stone-200/80 flex flex-col items-center">
            {error ? (
              <p className="text-xs text-rose-600 py-10">{error}</p>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code for ${enclosure.id}`}
                className="w-48 h-48 rounded-xl bg-white p-2 border border-stone-200/80 shadow-xs"
              />
            ) : (
              <div className="w-48 h-48 rounded-xl bg-stone-100 animate-pulse" />
            )}

            <p className="font-sora text-base font-extrabold text-stone-900 mt-3">
              {enclosure.id}
            </p>
            <p className="text-xs font-semibold text-stone-700">{enclosure.name}</p>
            <p className="text-[11px] text-stone-500 mt-0.5">{enclosure.facilityName}</p>
          </div>

          <div className="w-full grid grid-cols-2 gap-2.5 mt-4">
            <button
              type="button"
              disabled={!qrDataUrl}
              onClick={() => qrDataUrl && downloadEnclosureQrPng(qrDataUrl, enclosure.id)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold disabled:opacity-50 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </button>

            <button
              type="button"
              disabled={!qrDataUrl}
              onClick={() =>
                qrDataUrl &&
                printEnclosureQrCard(qrDataUrl, {
                  enclosureId: enclosure.id,
                  enclosureName: enclosure.name,
                  facilityId: enclosure.facilityId,
                  facilityName: enclosure.facilityName,
                })
              }
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-800 text-xs font-semibold disabled:opacity-50 transition-colors"
            >
              <Printer className="w-4 h-4 text-[#15803D]" />
              <span>Print</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
