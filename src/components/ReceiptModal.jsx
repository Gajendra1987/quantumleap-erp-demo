import React, { useState } from 'react'
import { X, Printer, MessageCircle, CheckCircle2, QrCode } from 'lucide-react'
import { formatINR } from '../data/mockData'
import { AttachmentChips } from './AttachmentPicker'

export default function ReceiptModal({ receipt, brand, role = 'accountant', onClose, onSendWa, onNotify }) {
  const [format, setFormat] = useState('a4')
  if (!receipt) return null

  const trustName = brand?.schoolName || receipt.trust || 'Vidya Education Trust'
  const isTaxable = receipt.gstClass === 'taxable'
  const isVoided = !!(receipt.bounced || receipt.cancelled)
  const storeItems = isTaxable && receipt.lineItems?.length ? receipt.lineItems : null
  const baseAmt = isTaxable ? (storeItems ? storeItems.reduce((s, x) => s + x.baseAmt, 0) : Math.round((receipt.amount / 1.18) * 100) / 100) : receipt.amount
  const totalGstAmt = isTaxable ? Math.round((receipt.amount - baseAmt) * 100) / 100 : 0
  const cgstAmt = isTaxable ? Math.round((totalGstAmt / 2) * 100) / 100 : 0
  const sgstAmt = isTaxable ? Math.round((totalGstAmt - cgstAmt) * 100) / 100 : 0

  return (
    <div role="dialog" aria-modal="true" aria-label="Fee receipt" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]" onClick={onClose}>
      <div className={`w-full rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden ${format === 'thermal' ? 'max-w-sm' : 'max-w-xl'}`} onClick={(e) => e.stopPropagation()}>
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="text-slate-500">Format:</span>
            <button onClick={() => setFormat('a4')} className={`rounded px-2.5 py-1 ${format === 'a4' ? 'bg-indigo-700 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>A4 / A5 PDF</button>
            <button onClick={() => setFormat('thermal')} className={`rounded px-2.5 py-1 ${format === 'thermal' ? 'bg-indigo-700 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>80mm Thermal</button>
          </div>
          <button aria-label="Close receipt modal" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-200"><X className="h-4 w-4" /></button>
        </div>

        <div className="p-6 space-y-4 relative overflow-hidden">
          {(receipt.bounced || receipt.cancelled) && (
            <div aria-label="Reversed receipt watermark" className="pointer-events-none select-none absolute inset-0 flex items-center justify-center">
              <span className="rotate-[-24deg] rounded-xl border-4 border-rose-500/70 px-6 py-2 text-3xl font-black tracking-widest text-rose-600/35 uppercase">
                {receipt.bounced ? 'BOUNCED' : 'CANCELLED'}
              </span>
            </div>
          )}
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">{receipt.gstClass === 'taxable' ? receipt.trust : (brand?.schoolName || receipt.trust || 'Vidya Education Trust')}</p>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                Fee Receipt #{receipt.receiptNo}
                {(receipt.bounced || receipt.cancelled) && (
                  <span className="ml-2 rounded bg-rose-100 border border-rose-300 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 uppercase align-middle">{receipt.bounced ? 'BOUNCED' : 'CANCELLED'}</span>
                )}
              </h3>
              <p className="text-xs text-slate-500">{brand?.affiliation || 'Pune Main Campus (CBSE)'} · Date: {receipt.date}</p>
            </div>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border ${isVoided ? 'bg-rose-50 text-rose-800 border-rose-300' : isTaxable ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-800 border-emerald-200'}`}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isVoided ? (receipt.bounced ? 'BOUNCED / VOID' : 'CANCELLED / VOID') : isTaxable ? 'STORE · ITEMIZED HSN GST' : 'GST EXEMPT · SAC 999293/94'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-slate-500">Student:</span> <strong className="text-slate-900">{receipt.studentName}</strong> ({receipt.studentId})</div>
            <div className="text-right"><span className="text-slate-500">Mode:</span> <strong className="text-slate-900">{receipt.mode}</strong> · {receipt.ref}</div>
          </div>

          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Fee Line & Payout Account</th>
                  <th className="px-3 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isTaxable ? (
                  <>
                    {storeItems ? storeItems.map((it, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 text-slate-800">{it.name} <span className="block text-[10px] text-slate-500">HSN {it.hsn} · {it.gstPct === 0 ? '0% Exempt (No GST)' : `${it.gstPct}% GST (CGST ${it.gstPct / 2}% + SGST ${it.gstPct / 2}%)`}</span></td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">{formatINR(it.baseAmt)}</td>
                      </tr>
                    )) : (
                      <tr>
                        <td className="px-3 py-2 text-slate-800">Uniform &amp; Books Package</td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">{formatINR(baseAmt)}</td>
                      </tr>
                    )}
                    {cgstAmt > 0 && (
                      <tr>
                        <td className="px-3 py-2 text-slate-600">Output CGST</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatINR(cgstAmt)}</td>
                      </tr>
                    )}
                    {sgstAmt > 0 && (
                      <tr>
                        <td className="px-3 py-2 text-slate-600">Output SGST</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatINR(sgstAmt)}</td>
                      </tr>
                    )}
                  </>
                ) : (
                  <>
                    {(receipt.allocations?.length > 1) ? receipt.allocations.map((al) => (
                      <tr key={al.studentId}>
                        <td className="px-3 py-2 text-slate-800">{al.studentName} ({al.studentId}) <span className="block text-[10px] text-slate-500">Tuition {formatINR(al.tuitionAmt)} · Bus {formatINR(al.busAmt)}{al.fineAmt ? ` · Fine ${formatINR(al.fineAmt)}` : ''}</span></td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">{formatINR(al.amount)}</td>
                      </tr>
                    )) : (
                      <>
                        {(receipt.tuitionAmt ?? (receipt.busAmt || receipt.fineAmt ? 0 : receipt.amount)) > 0 && (
                          <tr>
                            <td className="px-3 py-2 text-slate-800">Tuition Fee (SAC 999293) <span className="block text-[10px] text-indigo-700">→ Settled to {trustName} A/C</span></td>
                            <td className="px-3 py-2 text-right tabular-nums font-medium">{formatINR(receipt.tuitionAmt ?? receipt.amount)}</td>
                          </tr>
                        )}
                        {Number(receipt.busAmt) > 0 && (
                          <tr>
                            <td className="px-3 py-2 text-slate-800">Bus Transport (SAC 999294) <span className="block text-[10px] text-emerald-700">→ Split-settled to Infra Society A/C</span></td>
                            <td className="px-3 py-2 text-right tabular-nums font-medium">{formatINR(receipt.busAmt)}</td>
                          </tr>
                        )}
                        {Number(receipt.fineAmt) > 0 && (
                          <tr>
                            <td className="px-3 py-2 text-slate-800">Late Fine / Recovery <span className="block text-[10px] text-rose-700">→ Late Fine &amp; Recovery Income</span></td>
                            <td className="px-3 py-2 text-right tabular-nums font-medium">{formatINR(receipt.fineAmt)}</td>
                          </tr>
                        )}
                        {Number(receipt.bounceAmt) > 0 && (
                          <tr>
                            <td className="px-3 py-2 text-slate-800">Cheque Bounce Fee Clearing <span className="block text-[10px] text-amber-700">→ Clears accrued BNC- receivable</span></td>
                            <td className="px-3 py-2 text-right tabular-nums font-medium">{formatINR(receipt.bounceAmt)}</td>
                          </tr>
                        )}
                        {Number(receipt.advanceAmt) > 0 && (
                          <tr>
                            <td className="px-3 py-2 text-slate-800">Advance Fee Credit <span className="block text-[10px] text-indigo-700">→ Advance Fee Liability (Current Liability)</span></td>
                            <td className="px-3 py-2 text-right tabular-nums font-medium">{formatINR(receipt.advanceAmt)}</td>
                          </tr>
                        )}
                      </>
                    )}
                  </>
                )}
                <tr className="bg-slate-50 font-bold text-slate-900">
                  <td className="px-3 py-2.5">{isVoided ? 'Amount Reversed' : 'Total Paid'}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-sm">{formatINR(receipt.amount)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {receipt.attachments && receipt.attachments.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Supporting Payment Proof</p>
              <AttachmentChips files={receipt.attachments} compact />
            </div>
          )}

          <div className="flex items-center justify-between pt-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-2">
              <div className="rounded border border-slate-200 p-1.5 bg-slate-50"><QrCode className="h-7 w-7 text-slate-700" /></div>
              <span>Scan to verify receipt authenticity.<br />i18n-ready English template · Stored on R2</span>
            </div>
            <div className="text-right"><div className="font-medium text-slate-700">Authorised Signatory</div><div>QuantumLeap School OS</div></div>
          </div>
        </div>

        <div className="no-print flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"><Printer className="h-3.5 w-3.5" /> Print PDF</button>
          {role !== 'parent' && (
            <button onClick={() => { if (onSendWa) onSendWa(receipt); else onNotify(`WhatsApp PDF receipt ${receipt.receiptNo} queued for parent mobile!`); onClose() }} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"><MessageCircle className="h-3.5 w-3.5" /> Send on WhatsApp</button>
          )}
        </div>
      </div>
    </div>
  )
}
