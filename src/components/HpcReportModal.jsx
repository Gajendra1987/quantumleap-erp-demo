import React, { useState } from 'react'
import { X, Printer, Award, CheckCircle2 } from 'lucide-react'

export default function HpcReportModal({ student, mark, onClose }) {
  const [board, setBoard] = useState('CBSE')
  if (!student) return null
  const score = mark?.score ?? 88
  const seed = student.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const vary = (offset) => Math.min(98, Math.max(68, score + ((seed + offset) % 11) - 5))
  const grade = (n) => {
    if (board === 'IB') return n >= 90 ? '7' : n >= 82 ? '6' : n >= 74 ? '5' : '4'
    return n >= 91 ? 'A1' : n >= 81 ? 'A2' : n >= 71 ? 'B1' : 'B2'
  }

  const subjects = [
    { name: 'Mathematics', pt: Math.round(score * 0.2), hy: score - Math.round(score * 0.2), total: score },
    { name: 'Science', pt: 17, hy: vary(1) - 17, total: vary(1) },
    { name: 'English', pt: 18, hy: vary(3) - 18, total: vary(3) },
    { name: 'Social Studies', pt: 16, hy: vary(5) - 16, total: vary(5) },
    { name: '2nd Language', pt: 18, hy: vary(7) - 18, total: vary(7) },
  ]
  const overall = Math.round(subjects.reduce((s, x) => s + x.total, 0) / subjects.length)
  const boardHeader = board === 'CBSE' ? 'CBSE Affiliation #1130482 · NEP 2020 HPC' : board === 'ICSE' ? 'CISCE / ICSE Council · Term 1 Transcript' : 'IB MYP Criteria (1–7 Scale) · Term 1'

  return (
    <div role="dialog" aria-modal="true" aria-label="NEP 2020 Holistic Progress Card" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[1px]" onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200" onClick={(e) => e.stopPropagation()}>
        <div className="no-print sticky top-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800"><Award className="h-4 w-4" /> Holistic Progress Card</span>
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
              {['CBSE', 'ICSE', 'IB'].map((b) => (
                <button key={b} onClick={() => setBoard(b)} className={`rounded px-2 py-0.5 font-semibold ${board === b ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}>{b}</button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white"><Printer className="h-3.5 w-3.5" /> Print / PDF</button>
            <button aria-label="Close report card" onClick={onClose} className="rounded p-1 hover:bg-slate-200"><X className="h-4 w-4" /></button>
          </div>
        </div>

        <div className="p-6 space-y-5 text-xs">
          <div className="flex items-start justify-between border-b-2 border-indigo-900 pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-700">Vidya Education Trust · {boardHeader}</p>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">Holistic Progress Card (Term 1 · AY 2026–27)</h2>
              <p className="text-slate-600 mt-1"><strong>{student.name}</strong> · Adm No: <span className="font-mono">{student.id}</span> · Grade {student.grade}{student.sec} · Guardian: {student.guardian}</p>
            </div>
            <div className="text-right rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase text-emerald-700">Overall</p>
              <p className="text-xl font-bold tabular-nums text-emerald-900">{overall}% ({grade(overall)})</p>
            </div>
          </div>

          {/* Scholastic Table */}
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-100 text-[11px] uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2">Subject</th>
                  <th className="px-3 py-2 text-right">PT-1 (/20)</th>
                  <th className="px-3 py-2 text-right">Half-Yearly (/80)</th>
                  <th className="px-3 py-2 text-right">Total (/100)</th>
                  <th className="px-3 py-2 text-center">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {subjects.map((sub) => (
                  <tr key={sub.name}>
                    <td className="px-3 py-2 font-semibold text-slate-900">{sub.name}</td>
                    <td className="px-3 py-2 text-right">{sub.pt}</td>
                    <td className="px-3 py-2 text-right">{sub.hy}</td>
                    <td className="px-3 py-2 text-right font-bold">{sub.total}</td>
                    <td className="px-3 py-2 text-center font-bold text-indigo-700">{grade(sub.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 360 Degree NEP Voices */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-3 space-y-1">
              <p className="font-bold text-indigo-900">Student Self-Assessment</p>
              <p className="text-slate-700">"I enjoy lab experiments and want to get faster at geometry proofs."</p>
            </div>
            <div className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-3 space-y-1">
              <p className="font-bold text-emerald-900">Peer Feedback</p>
              <p className="text-slate-700">"Always helps teammates understand group math projects calmly."</p>
            </div>
            <div className="rounded-lg border border-amber-100 bg-amber-50/40 p-3 space-y-1">
              <p className="font-bold text-amber-900">Parent Reflection</p>
              <p className="text-slate-700">"Reading habit has improved noticeably; enjoys evening coding club."</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
              <p className="font-bold text-slate-900">Teacher Qualitative Remark</p>
              <p className="text-slate-700">"{mark?.remark || 'Consistent effort and active classroom participation.'}"</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold"><CheckCircle2 className="h-3.5 w-3.5" /> Attendance: {student.attendancePct || 94.2}% · Pre-rendered on Edge CDN (R2)</span>
            <span className="font-semibold text-slate-700">Class Teacher · Principal · Parent</span>
          </div>
        </div>
      </div>
    </div>
  )
}
