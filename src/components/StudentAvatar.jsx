import React from 'react'

const PASTEL_PALETTES = [
  'bg-sky-100 text-sky-800 border-sky-200',
  'bg-rose-100 text-rose-800 border-rose-200',
  'bg-amber-100 text-amber-800 border-amber-200',
  'bg-emerald-100 text-emerald-800 border-emerald-200',
  'bg-violet-100 text-violet-800 border-violet-200',
  'bg-teal-100 text-teal-800 border-teal-200',
  'bg-orange-100 text-orange-800 border-orange-200',
  'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
]

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function StudentAvatar({ name = '', id = '', size = 'sm' }) {
  const seed = (id || name).split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  const palette = PASTEL_PALETTES[seed % PASTEL_PALETTES.length]
  const dim = size === 'md' ? 'h-9 w-9 text-xs' : 'h-7 w-7 text-[10px]'
  return (
    <span
      aria-hidden="true"
      className={`${dim} ${palette} shrink-0 inline-flex items-center justify-center rounded-full border font-bold tracking-tight`}
    >
      {getInitials(name)}
    </span>
  )
}

// Deterministic evidence-backed NEP 2020 holistic remark generator (client-side preview of Phase 2 AI Copilot!)
export function draftAiRemark(student, markObj, kpiMeta) {
  const score = markObj?.score ?? 84
  const att = student?.attendancePct ?? 94
  const delta = kpiMeta?.medium?.termDelta
  const streak = kpiMeta?.short?.attStreak
  const first = (student?.name || 'The student').split(' ')[0]

  const opener =
    score >= 90
      ? `${first} demonstrates exceptional conceptual mastery (${score}/100) and consistently applies ideas to unfamiliar problems.`
      : score >= 80
        ? `${first} shows strong command of core concepts (${score}/100) and engages thoughtfully in class discussions.`
        : score >= 70
          ? `${first} is making steady academic progress (${score}/100) with growing confidence on multi-step exercises.`
          : `${first} benefits from guided scaffolded practice (${score}/100) and shows encouraging effort when given clear checkpoints.`

  const middle =
    delta != null && delta >= 3
      ? ` Term momentum is strong (+${delta}% delta)`
      : delta != null && delta < 0
        ? ` Recent term dip (${delta}% delta) merits a brief 1:1 concept recap`
        : ` Steady participation across formative checks`

  const closer =
    att >= 95
      ? ` supported by exemplary ${att}% attendance${streak ? ` (${streak}-day streak)` : ''}.`
      : att < 88
        ? `; improving attendance from ${att}% will significantly accelerate mastery.`
        : ` with ${att}% attendance.`

  const nextStep =
    score >= 88
      ? ' Next step: encourage peer-teaching and Olympiad-level extension tasks.'
      : score >= 75
        ? ' Next step: target timed multi-step problem sets for exam accuracy.'
        : ' Next step: schedule bi-weekly foundational recap sheets with parent check-in.'

  return {
    text: `${opener}${middle}${closer}${nextStep}`,
    evidence: `Att. ${att}% · Score ${score}/100${delta != null ? ` · Δ ${delta > 0 ? '+' : ''}${delta}%` : ''}`,
  }
}
