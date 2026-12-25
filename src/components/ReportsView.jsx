import React, { useState, useMemo, useEffect } from 'react'
import { FileSpreadsheet, Download, Award, Send, CheckCircle2, Cloud, Printer, BarChart3, Users, IndianRupee, ShieldCheck, Landmark, Clock, MessageSquare, Sparkles } from 'lucide-react'
import { computeStudentSubjects, STUDENT_KPI_META, csvCell } from '../data/mockData'
import StudentAvatar, { draftAiRemark } from './StudentAvatar'

function downloadCsv(content, filename) {
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function ReportsView({ state, initialTab, density, onOpenHpc, onOpenStudent360, onPublishTerm, onUpdateMark, onUpdateSubjectMark, onNotify }) {
  const tab = initialTab || 'marksheets'
  const [board, setBoard] = useState('CBSE')
  const [term, setTerm] = useState('Half-Yearly')
  const [classFilter, setClassFilter] = useState('All')
  const [openRemarkId, setOpenRemarkId] = useState(null)

  const activeStudents = state.students.filter((s) => s.active !== false && (classFilter === 'All' || `${s.grade}${s.sec}` === classFilter))

  const rows = useMemo(() => {
    const computed = activeStudents.map((s) => {
      const calc = computeStudentSubjects(s, state.marks[s.id], board, term, state.subjectMarks, state.subjectsMaster)
      return { student: s, ...calc }
    })
    const sorted = [...computed].sort((a, b) => b.totalMarks - a.totalMarks)
    return computed.map((r) => ({ ...r, rank: sorted.findIndex((x) => x.student.id === r.student.id) + 1 }))
  }, [activeStudents, state.marks, state.subjectMarks, state.subjectsMaster, board, term])
  const subjectsList = rows[0]?.subjects || (state.subjectsMaster || []).map((x) => ({ name: x.name, maxMarks: x.maxMarks || 100 }))
  const totalMaxMarks = rows[0]?.maxMarks || subjectsList.reduce((s, x) => s + (x.maxMarks || 100), 0) || 500

  const avgPct = rows.length ? (rows.reduce((s, r) => s + r.pct, 0) / rows.length).toFixed(1) : '0.0'
  const distinctions = rows.filter((r) => r.pct >= 85).length
  const passCount = rows.filter((r) => r.status !== 'Compartment').length
  const highest = rows.length ? Math.max(...rows.map((r) => r.pct)).toFixed(1) : '0.0'
  const isPublished = (state.publishedTerms || []).includes(`${board}-${term}`)
  const pad = density === 'compact' ? 'py-1.5 px-2.5 text-xs' : 'py-2.5 px-3.5 text-sm'

  const handleExportMarksheetsCsv = () => {
    const subHdr = subjectsList.map((x) => csvCell(x.name)).join(',')
    const hdr = `Rank,AdmNo,Student,Class,Board,Term,${subHdr},Total,Pct,Grade,Attendance,Status\n`
    const body = rows.map((r) => {
      const m = r.subjects.map((x) => csvCell(x.total)).join(',')
      return `${[r.rank, r.student.id, r.student.name, `${r.student.grade}${r.student.sec}`, board, term].map(csvCell).join(',')},${m},${[r.totalMarks, `${r.pct}%`, r.overallGrade, `${r.student.attendancePct || 94}%`, r.status].map(csvCell).join(',')}`
    }).join('\n')
    downloadCsv(hdr + body, `marksheet-register-${board}-${term}.csv`)
    onNotify(`Downloaded formula-safe ${board} ${term} Marksheet Register CSV!`)
  }

  const reportCatalog = [
    {
      title: 'Fee Collection & Defaulter Aging',
      cat: 'Finance',
      icon: IndianRupee,
      desc: 'Student-level pending dues, concession tags, overdue days & separate RTE govt. bucket.',
      export: () => {
        const hdr = 'AdmNo,Student,Class,Guardian,Phone,PendingParent,RTEGovtDue,DaysOverdue,Concession\n'
        const body = state.students.map((s) => [s.id, s.name, `${s.grade}${s.sec}`, s.guardian, s.phone, s.rte ? 0 : s.pending, s.rteDue || 0, s.daysOverdue, s.concession].map(csvCell).join(',')).join('\n')
        downloadCsv(hdr + body, `fee-aging-${state.workingDate}.csv`)
        onNotify('Downloaded Fee Aging CSV!')
      },
    },
    {
      title: 'GST-Exempt vs. Taxable Summary',
      cat: 'Compliance',
      icon: ShieldCheck,
      desc: 'Splits SAC 999293/999294 exempt education fees vs. 18% taxable uniform/book store sales.',
      export: () => {
        const hdr = 'ReceiptNo,Date,Student,Mode,GSTClass,Amount,Status\n'
        const body = state.receipts.map((r) => [r.receiptNo, r.date, r.studentName, r.mode, r.gstClass, r.amount, r.bounced ? 'BOUNCED' : r.cancelled ? 'CANCELLED' : 'VALID'].map(csvCell).join(',')).join('\n')
        downloadCsv(hdr + body, `gst-split-summary-${state.workingDate}.csv`)
        onNotify('Downloaded GST Split Summary CSV!')
      },
    },
    {
      title: 'RTE 12(1)(c) Reimbursement Register',
      cat: 'Compliance',
      icon: Landmark,
      desc: 'Tracks quarterly state portal claims, sanctioned student counts & settlement aging.',
      export: () => {
        const hdr = 'ClaimId,Period,Students,Amount,Status\n'
        const body = state.rteClaims.map((c) => [c.id, c.period, c.students, c.amount, c.status].map(csvCell).join(',')).join('\n')
        downloadCsv(hdr + body, `rte-claims-${state.workingDate}.csv`)
        onNotify('Downloaded RTE Claim Register CSV!')
      },
    },
    {
      title: 'Daily Attendance & Absentee Register',
      cat: 'Academics',
      icon: Clock,
      desc: 'Current class-wise attendance snapshot, pre-approved leaves & 30-day average %.',
      export: () => {
        const hdr = 'AdmNo,Student,Class,TodayStatus,MonthlyPct\n'
        const body = state.students.filter((s) => s.active !== false).map((s) => [s.id, s.name, `${s.grade}${s.sec}`, s.status, `${s.attendancePct || 94}%`].map(csvCell).join(',')).join('\n')
        downloadCsv(hdr + body, `attendance-${state.workingDate}.csv`)
        onNotify('Downloaded Daily Attendance Register CSV!')
      },
    },
    {
      title: 'Board Result Analysis Sheet',
      cat: 'Academics',
      icon: BarChart3,
      desc: `${board} ${term} cohort averages, subject toppers, distinction bands & pass rate.`,
      export: handleExportMarksheetsCsv,
    },
    {
      title: 'Admissions Funnel Export',
      cat: 'Growth',
      icon: Users,
      desc: 'Omnichannel leads, source attribution, tour slots, SLA status & Lost reasons.',
      export: () => {
        const hdr = 'LeadId,Child,Grade,Campus,Source,Stage,SiblingMatch,LostReason\n'
        const body = state.leads.map((l) => [l.id, l.childName, l.grade, l.campus, l.source, l.stage, l.siblingMatch, l.lostReason || ''].map(csvCell).join(',')).join('\n')
        downloadCsv(hdr + body, `admissions-funnel-${state.workingDate}.csv`)
        onNotify('Downloaded Admissions Funnel CSV!')
      },
    },
    {
      title: 'Statutory Staff Payroll Summary',
      cat: 'HR / Finance',
      icon: FileSpreadsheet,
      desc: 'Basic, HRA, EPF, ESI, state PT, TDS Sec. 192 & net bank advice ready for Form 24Q.',
      export: () => {
        const hdr = 'StaffId,Name,Role,Regime,Basic,HRA,EPF,ESI,PT,TDS,NetPay\n'
        const body = state.staff.map((p) => [p.id, p.name, p.role, p.regime, p.basic, p.hra, p.pf, p.esi, p.pt, p.tds, p.basic + p.hra - p.pf - p.esi - p.pt - p.tds].map(csvCell).join(',')).join('\n')
        downloadCsv(hdr + body, `payroll-summary-${state.workingDate}.csv`)
        onNotify('Downloaded Staff Payroll Summary CSV!')
      },
    },
    {
      title: 'UDISE+ Ready Export (APAAR / PEN)',
      cat: 'Compliance',
      icon: Cloud,
      desc: 'Column-mapped MoE student identifier sheet flagging any missing APAAR or PEN.',
      export: () => {
        const hdr = 'AdmNo,Student,Class,APAAR,PEN,RTE\n'
        const body = state.students.filter((s) => s.active !== false).map((s) => [s.id, s.name, `${s.grade}${s.sec}`, s.apaar || 'MISSING', s.pen || 'MISSING', s.rte ? 'Y' : 'N'].map(csvCell).join(',')).join('\n')
        downloadCsv(hdr + body, `udise-plus-ready-${state.workingDate}.csv`)
        onNotify('Downloaded UDISE+ Ready CSV!')
      },
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">{tab === 'library' ? 'Report Library (8 Exports)' : 'Marksheet Register'}</h1>
          <p className="text-xs text-slate-500">Bulk CBSE/ICSE/IB marksheets, NEP 2020 HPC PDFs & statutory export library</p>
        </div>
      </div>

      {tab === 'marksheets' && (
        <div className="space-y-4">
          {/* Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {['CBSE', 'ICSE', 'IB'].map((b) => (
                  <button key={b} onClick={() => setBoard(b)} className={`rounded px-2.5 py-1 font-semibold ${board === b ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}>{b}</button>
                ))}
              </div>
              <select value={term} onChange={(e) => setTerm(e.target.value)} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold">
                <option>PT-1</option><option>Half-Yearly</option><option>Pre-Board</option><option>Annual</option>
              </select>
              <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold">
                <option value="All">All Classes</option><option value="7A">Grade 7A</option><option value="3B">Grade 3B</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button onClick={handleExportMarksheetsCsv} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" /> CSV</button>
              <button onClick={() => onNotify(`Queued ${rows.length} immutable ${board} ${term} PDFs for overnight R2 Edge CDN pre-render!`)} className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-800 hover:bg-indigo-100"><Cloud className="h-3.5 w-3.5" /> Pre-Render PDFs</button>
              <button
                onClick={() => onPublishTerm(`${board}-${term}`, rows.length)}
                className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 font-bold text-white ${isPublished ? 'bg-emerald-600' : 'bg-indigo-700 hover:bg-indigo-800'}`}
              >
                {isPublished ? <><CheckCircle2 className="h-3.5 w-3.5" /> Published</> : <><Send className="h-3.5 w-3.5" /> Publish to Parents</>}
              </button>
            </div>
          </div>

          {/* Cohort KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-indigo-700 bg-white p-3.5"><p className="text-[11px] text-slate-500">Class Average</p><p className="text-2xl font-bold tabular-nums">{avgPct}%</p><p className="text-[11px] text-slate-500">{board} · {term}</p></div>
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-3.5"><p className="text-[11px] text-slate-500">Distinctions (≥85%)</p><p className="text-2xl font-bold tabular-nums text-emerald-700">{distinctions} / {rows.length}</p><p className="text-[11px] text-slate-500">{Math.round((distinctions / Math.max(1, rows.length)) * 100)}% of cohort</p></div>
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-amber-500 bg-white p-3.5"><p className="text-[11px] text-slate-500">Highest Score</p><p className="text-2xl font-bold tabular-nums">{highest}%</p><p className="text-[11px] text-slate-500">Top rank in filter</p></div>
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-slate-400 bg-white p-3.5"><p className="text-[11px] text-slate-500">Pass Rate</p><p className="text-2xl font-bold tabular-nums">{Math.round((passCount / Math.max(1, rows.length)) * 100)}%</p><p className="text-[11px] text-slate-500">{isPublished ? 'Live on Parent App' : 'Draft — ready to publish'}</p></div>
          </div>

          {/* Bulk Marksheet Table — Toddle-Inspired Grouped Headers, Pastel Avatars & Inline Remark Bubbles */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr className="border-b border-slate-200/80">
                  <th rowSpan={2} className={`${pad} align-bottom`}>Rank</th>
                  <th rowSpan={2} className={`${pad} align-bottom`}>Student</th>
                  <th colSpan={subjectsList.length} className="px-3 py-1.5 text-center border-x border-slate-200/80 bg-indigo-50/40 text-indigo-800">{board} · {term} Subjects (/100)</th>
                  <th colSpan={2} className="px-3 py-1.5 text-center border-r border-slate-200/80 bg-emerald-50/40 text-emerald-800">Term Summary</th>
                  <th rowSpan={2} className={`${pad} text-center align-bottom`}>Remark</th>
                  <th rowSpan={2} className={`${pad} align-bottom`}>Action</th>
                </tr>
                <tr className="text-[10px]">
                  {subjectsList.map((sub, si) => (
                    <th key={sub.name} className={`px-2.5 py-1.5 text-right whitespace-nowrap ${si === 0 ? 'border-l border-slate-200/80' : ''} ${si === subjectsList.length - 1 ? 'border-r border-slate-200/80' : ''}`}>
                      {sub.name.length > 10 ? sub.name.slice(0, 8) + '…' : sub.name}
                    </th>
                  ))}
                  <th className="px-2.5 py-1.5 text-right">Total / {totalMaxMarks}</th>
                  <th className="px-2.5 py-1.5 text-right border-r border-slate-200/80">% & Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {rows.map((r) => {
                  const key = `${term}::Mathematics::${r.student.id}`
                  const savedCell = state.subjectMarks?.[key]
                  const baseM = state.marks[r.student.id] || { score: r.subjects[0]?.total || 84, remark: '' }
                  const m = savedCell || { score: r.subjects[0]?.total || baseM.score, remark: term === 'Half-Yearly' ? (baseM.remark || '') : '' }
                  const remarkOpen = openRemarkId === r.student.id
                  const kpiMeta = STUDENT_KPI_META[r.student.id]
                  const saveRemark = (nextRemark) => {
                    if (onUpdateSubjectMark) onUpdateSubjectMark(term, 'Mathematics', r.student.id, { ...m, remark: nextRemark })
                    else if (onUpdateMark) onUpdateMark(r.student.id, { ...baseM, remark: nextRemark })
                  }
                  return (
                    <React.Fragment key={r.student.id}>
                      <tr className="hover:bg-slate-50/80 transition">
                        <td className={`${pad} font-bold text-slate-600`}>#{r.rank}</td>
                        <td className={pad}>
                          <div className="flex items-center gap-2.5">
                            <StudentAvatar name={r.student.name} id={r.student.id} />
                            <div className="leading-tight">
                              <button onClick={() => onOpenStudent360(r.student)} className="font-semibold text-slate-900 hover:text-indigo-700 hover:underline text-left">{r.student.name}</button>
                              <div className="flex items-center gap-1 mt-0.5">
                                <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0 text-[9px] font-bold text-slate-600">{r.student.grade}{r.student.sec}</span>
                                <span className="text-[9px] text-slate-400 font-mono">{r.student.id}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        {r.subjects.map((sub, si) => (
                          <td key={sub.name} className={`px-2.5 py-2 text-right text-slate-700 ${si === 0 ? 'border-l border-slate-100' : ''} ${si === r.subjects.length - 1 ? 'border-r border-slate-100' : ''}`}>{sub.total}</td>
                        ))}
                        <td className="px-2.5 py-2 text-right font-bold text-slate-900">{r.totalMarks}</td>
                        <td className="px-2.5 py-2 text-right border-r border-slate-100 whitespace-nowrap">
                          <span className="font-bold text-slate-900">{r.pct}%</span>{' '}
                          <span className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-bold border ${r.pct >= 85 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : r.pct >= 70 ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>{r.overallGrade}</span>
                        </td>
                        <td className={`${pad} text-center`}>
                          <button
                            aria-label={`Toggle remark for ${r.student.name}`}
                            onClick={() => setOpenRemarkId(remarkOpen ? null : r.student.id)}
                            title={m.remark || 'Add qualitative remark'}
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-full border transition ${remarkOpen ? 'bg-indigo-700 text-white border-indigo-700' : m.remark ? 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100' : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'}`}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                          </button>
                        </td>
                        <td className={pad}>
                          <button onClick={() => onOpenHpc(r.student, board, term)} className="inline-flex items-center gap-1 rounded-md bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-100">
                            <Printer className="h-3 w-3" /> Marksheet
                          </button>
                        </td>
                      </tr>
                      {remarkOpen && (
                        <tr className="bg-indigo-50/35">
                          <td colSpan={subjectsList.length + 6} className="px-4 py-3">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                              <span className="font-bold text-indigo-900 whitespace-nowrap">NEP Remark ({term}) · {r.student.name.split(' ')[0]}:</span>
                              <input
                                value={m.remark}
                                onChange={(e) => saveRemark(e.target.value)}
                                placeholder="Write or AI-draft holistic feedback…"
                                className="flex-1 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 outline-none focus:border-indigo-700"
                              />
                              <button
                                onClick={() => {
                                  const draft = draftAiRemark(r.student, m, kpiMeta)
                                  saveRemark(draft.text)
                                  onNotify(`AI drafted remark (${draft.evidence})!`)
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 font-semibold text-white hover:bg-indigo-800 whitespace-nowrap"
                              >
                                <Sparkles className="h-3.5 w-3.5" /> Draft Remark
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500 flex items-center gap-1.5"><Award className="h-3.5 w-3.5 text-indigo-600" /> Every marksheet renders in your active white-label school brand color, name, and affiliation line.</p>
        </div>
      )}

      {tab === 'library' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {reportCatalog.map((rep) => {
            const Icon = rep.icon
            return (
              <div key={rep.title} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <div className="rounded-lg bg-indigo-50 p-2 text-indigo-700"><Icon className="h-4 w-4" /></div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{rep.cat}</span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{rep.title}</h3>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{rep.desc}</p>
                </div>
                <button onClick={rep.export} className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100">
                  <Download className="h-3.5 w-3.5" /> Download CSV
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
