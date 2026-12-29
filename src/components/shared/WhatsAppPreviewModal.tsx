import { CheckCircle2, Copy, ExternalLink, MessageCircle, X } from 'lucide-react'
import { useState } from 'react'
import { buildWhatsAppClickToChatUrl } from '@/core/whatsapp/whatsappUtils'

interface WhatsAppPreviewModalProps {
  open: boolean
  customerName: string
  phone: string
  message: string
  onClose: () => void
  onOpened?: () => void
  onConfirmedSent?: () => void
}

export function WhatsAppPreviewModal({
  open,
  customerName,
  phone,
  message,
  onClose,
  onOpened,
  onConfirmedSent,
}: WhatsAppPreviewModalProps) {
  const [copied, setCopied] = useState(false)
  const [openedOnce, setOpenedOnce] = useState(false)

  if (!open) return null

  const waUrl = buildWhatsAppClickToChatUrl(phone, message)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore clipboard restriction
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
      <div className="w-full max-w-md rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2A303C] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <MessageCircle className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">WhatsApp Mesajı Hazırla</h3>
              <p className="text-xs text-slate-400">
                {customerName} • {phone}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-target flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-[#2A303C] bg-[#0F1115] p-3.5 text-sm leading-relaxed text-slate-200">
            {message}
          </div>

          <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
            <strong>Click-to-Chat (wa.me):</strong> Mesaj otomatik gönderilmez. Bağlantı WhatsApp sohbetini hazır metinle açar; son gönderim butonuna personel basar.
          </p>

          <div className="grid grid-cols-1 gap-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setOpenedOnce(true)
                onOpened?.()
              }}
              className="touch-target flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              <ExternalLink className="h-4 w-4" /> WhatsApp Sohbetini Aç (wa.me)
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[#2A303C] bg-[#1F242E] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-slate-500"
            >
              <Copy className="h-4 w-4" /> {copied ? 'Mesaj Kopyalandı!' : 'Mesaj Metnini Kopyala'}
            </button>

            {onConfirmedSent && (
              <button
                type="button"
                onClick={() => {
                  onConfirmedSent()
                  onClose()
                }}
                className="touch-target flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-bold text-emerald-300 hover:bg-emerald-500/25"
              >
                <CheckCircle2 className="h-4 w-4" />
                {openedOnce ? 'Gönderdim Olarak İşaretle' : 'Gönderildi Olarak Onayla'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
