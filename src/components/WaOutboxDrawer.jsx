import React from 'react'
import { X, MessageCircle, CheckCheck } from 'lucide-react'

export default function WaOutboxDrawer({ open, items, onClose }) {
  if (!open) return null
  return (
    <div role="dialog" aria-modal="true" aria-label="WhatsApp Outbox" className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]" onClick={onClose}>
      <div className="w-full max-w-md bg-[#ECE5DD] h-full shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="bg-[#075E54] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            <div>
              <h2 className="text-sm font-bold">Push → WhatsApp Outbox ({items.length})</h2>
              <p className="text-[10px] opacity-80">Free FCM Push first · WA Utility fallback only when needed</p>
            </div>
          </div>
          <button aria-label="Close WhatsApp outbox" onClick={onClose} className="rounded p-1 hover:bg-white/10"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.map((m) => (
            <div key={m.id} className="rounded-xl bg-white p-3.5 shadow-sm text-xs space-y-1.5 border border-slate-200/60">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold text-slate-700">To: {m.to}</span>
                <span className={`rounded-full px-2 py-0.5 font-semibold ${m.channel.includes('Push') ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'}`}>{m.channel}</span>
              </div>
              <p className="text-slate-800 leading-relaxed">{m.body}</p>
              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                <span className="font-mono">{m.template}</span>
                <span className="inline-flex items-center gap-1">{m.ts} <CheckCheck className="h-3.5 w-3.5 text-sky-500" /></span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
