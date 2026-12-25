import React, { useState, useEffect } from 'react'
import { X, Printer, Award, CheckCircle2, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { computeStudentSubjects, STUDENT_KPI_META } from '../data/mockData'
import StudentAvatar, { draftAiRemark } from './StudentAvatar'

export default function HpcReportModal({ student, students = [], role = 'principal', onSelectStudent, onUpdateMark, mark, subjectMarks = {}, subjectsMaster = [], brand, initialBoard = 'CBSE', initialTerm = 'Half-Yearly', onClose, onNotify }) {
  const isParent = role === 'parent'
  const [board, setBoard] = useState(initialBoard)
  const [term, setTerm] = useState(initialTerm)

  useEffect(() => { setBoard(initialBoard) }, [initialBoard])
  useEffect(() => { setTerm(initialTerm) }, [initialTerm])

  if (!student) return null

  const activeList = students.filter((s) => s.active !== false)
  const curIdx = activeList.findIndex((s) => s.id === student.id)
  const canStep = !isParent && activeList.length > 1 && curIdx >= 0 && !!onSelectStudent
  const prevStudent = canStep ? activeList[(curIdx - 1 + activeList.length) % activeList.length] : null
  const nextStudent = canStep ? activeList[(curIdx + 1) % activeList.length] : null
  const kpiMeta = STUDENT_KPI_META[student.id]

  const { subjects, totalMarks, maxMarks, pct, overallGrade, status } = computeStudentSubjects(student, mark, board, term, subjectMarks, subjectsMaster)
  const schoolName = brand?.schoolName || 'Vidya Education Trust'
  const affiliation = brand?.affiliation || 'CBSE #1130482 · Pune'
  const isIB = board === 'IB'
  const seed = (student.id || 'ADM-101').split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const isLowerGrade = Number(student.grade) <= 4
  const selfQuotes = isLowerGrade
    ? [
        'I love drawing shapes and reading storybooks with my friends.',
        'Counting games in class are fun; I want to practice neat handwriting.',
        'I enjoyed our group craft project and singing assembly songs.',
        'I like nature walks and asking questions in EVS.',
      ]
    : [
        'I enjoy lab experiments and want to improve speed on geometry proofs.',
        'Reading non-fiction helps my essays; aiming for clearer step-by-step math work.',
        'I loved presenting our group science project and want to practice time management.',
        'Hands-on coding and robotics keep me curious; focusing on neat diagrams next term.',
      ]
  const peerQuotes = [
    'Always helps teammates understand group math projects calmly.',
    'Encourages quieter group members to share ideas during class debates.',
    'Reliable partner who finishes lab notes on time and checks everyone’s work.',
    'Brings positive energy and creative examples during group presentations.',
  ]
  const parentQuotes = [
    'Reading habit has improved noticeably; enjoys evening coding club.',
    'More confident discussing school concepts at home this quarter.',
    'Morning routine is steady; appreciates regular teacher feedback notes.',
    'Excited about science experiments and sports practice after school.',
  ]

  return (
    <div role="dialog" aria-modal="true" aria-label="NEP 2020 Holistic Progress Card" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[1px]" onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200" onClick={(e) => e.stopPropagation()}>
        <div className="no-print sticky top-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800"><Award className="h-4 w-4" /> {isParent ? `${board} · ${term} Report Card` : 'Marksheet & HPC'}</span>
            {!isParent && (
              <>
                <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
                  {['CBSE', 'ICSE', 'IB'].map((b) => (
                    <button key={b} onClick={() => setBoard(b)} className={`rounded px-2 py-0.5 font-semibold ${board === b ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}>{b}</button>
                  ))}
                </div>
                <select value={term} onChange={(e) => setTerm(e.target.value)} className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold">
                  <option>PT-1</option><option>Half-Yearly</option><option>Pre-Board</option><option>Annual</option>
                </select>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canStep && (
              <div className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white px-1 py-0.5 text-[11px]">
                <button aria-label="Previous student report" onClick={() => onSelectStudent(prevStudent)} className="rounded p-1 hover:bg-slate-100"><ChevronLeft className="h-3.5 w-3.5" /></button>
                <span className="px-1 font-semibold tabular-nums text-slate-600">{curIdx + 1}/{activeList.length}</span>
                <button aria-label="Next student report" onClick={() => onSelectStudent(nextStudent)} className="rounded p-1 hover:bg-slate-100"><ChevronRight className="h-3.5 w-3.5" /></button>
              </div>
            )}
            <button onClick={() => window.print()} className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white"><Printer className="h-3.5 w-3.5" /> Print / PDF</button>
            <button aria-label="Close report card" onClick={onClose} className="rounded p-1 hover:bg-slate-200"><X className="h-4 w-4" /></button>
          </div>
        </div>

        <div className="p-6 space-y-5 text-xs">
          <div className="flex items-start justify-between border-b-2 border-indigo-900 pb-4">
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl shrink-0 flex items-center justify-center text-sm font-bold text-white shadow-xs" style={{ backgroundColor: brand?.primary || '#3730A3' }}>
                {brand?.crest || 'QL'}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-700">{schoolName} · {affiliation}</p>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">{board === 'IB' ? 'IB MYP Criteria Transcript' : `${board} Holistic Progress Card`} ({term})</h2>
                <p className="text-slate-600 mt-0.5"><strong>{student.name}</strong> · Adm No: <span className="font-mono">{student.id}</span> · Grade {student.grade}{student.sec} · Guardian: {student.guardian}</p>
              </div>
            </div>
            <div className="text-right rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 shrink-0">
              <p className="text-[10px] font-semibold uppercase text-emerald-700">{status}</p>
              <p className="text-xl font-bold tabular-nums text-emerald-900">{pct}% ({overallGrade})</p>
              <p className="text-[10px] text-emerald-800 tabular-nums">{totalMarks} / {maxMarks}</p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-100 text-[11px] uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2">{isIB ? 'Subject Group' : 'Subject'}</th>
                  <th className="px-3 py-2 text-right">{isIB ? 'Formative (/20)' : 'PT (/20)'}</th>
                  <th className="px-3 py-2 text-right">{isIB ? 'Summative (/80)' : 'Exam (/80)'}</th>
                  <th className="px-3 py-2 text-right">{isIB ? 'Composite (/100)' : 'Total (/100)'}</th>
                  <th className="px-3 py-2 text-center">{isIB ? 'MYP Level (1–7)' : 'Grade'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {subjects.map((sub) => (
                  <tr key={sub.name}>
                    <td className="px-3 py-2 font-semibold text-slate-900">{sub.name}</td>
                    <td className="px-3 py-2 text-right">{sub.pt}</td>
                    <td className="px-3 py-2 text-right">{sub.hy}</td>
                    <td className="px-3 py-2 text-right font-bold">{sub.total}</td>
                    <td className="px-3 py-2 text-center font-bold text-indigo-700">{sub.grade}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-3 space-y-1">
              <p className="font-bold text-indigo-900">Student Self-Assessment</p>
              <p className="text-slate-700">"{selfQuotes[seed % selfQuotes.length]}"</p>
            </div>
            <div className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-3 space-y-1">
              <p className="font-bold text-emerald-900">Peer Feedback</p>
              <p className="text-slate-700">"{peerQuotes[seed % peerQuotes.length]}"</p>
            </div>
            <div className="rounded-lg border border-amber-100 bg-amber-50/40 p-3 space-y-1">
              <p className="font-bold text-amber-900">Parent Reflection</p>
              <p className="text-slate-700">"{parentQuotes[seed % parentQuotes.length]}"</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-slate-900 inline-flex items-center gap-1.5">
                  <StudentAvatar name={student.name} id={student.id} /> Teacher Qualitative Remark
                </p>
                {!isParent && onUpdateMark && (
                  <button
                    onClick={() => {
                      const d = draftAiRemark(student, mark, kpiMeta)
                      onUpdateMark(student.id, { score: mark?.score ?? 84, remark: d.text })
                      onNotify && onNotify(`AI drafted remark (${d.evidence})`)
                    }}
                    className="no-print inline-flex items-center gap-1 rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800 hover:bg-indigo-100"
                  >
                    <Sparkles className="h-3 w-3" /> Draft Remark
                  </button>
                )}
              </div>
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
