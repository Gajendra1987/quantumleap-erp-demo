import React, { useState, useRef } from 'react'
import { Bold, Italic, List, ListOrdered, Heading2, Eye, Pencil } from 'lucide-react'

// Zero-XSS lightweight rich-text editor using simple Markdown-like tokens
// Renders cleanly via React elements (<FormattedText />) and persists safely in localStorage.
export default function RichTextEditor({
  value = '',
  onChange,
  placeholder = 'Write formatted instructions, topics, due date, and notes…',
  rows = 4,
  label,
}) {
  const [preview, setPreview] = useState(false)
  const taRef = useRef(null)

  const wrapSelection = (before, after = before, fallback = 'text') => {
    const el = taRef.current
    if (!el) return
    const start = el.selectionStart ?? value.length
    const end = el.selectionEnd ?? value.length
    const sel = value.slice(start, end) || fallback
    const next = value.slice(0, start) + before + sel + after + value.slice(end)
    onChange(next)
    setTimeout(() => {
      el.focus()
      el.setSelectionRange(start + before.length, start + before.length + sel.length)
    }, 10)
  }

  const prefixLine = (prefix) => {
    const el = taRef.current
    if (!el) return
    const start = el.selectionStart ?? value.length
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    const needNewline = lineStart > 0 && value[lineStart] === '\n'
    const next = value.slice(0, lineStart) + (needNewline ? '\n' : '') + prefix + value.slice(lineStart)
    onChange(next)
    setTimeout(() => {
      el.focus()
      el.setSelectionRange(start + prefix.length, start + prefix.length)
    }, 10)
  }

  return (
    <div className="space-y-1">
      {label && <label className="block text-[11px] font-semibold text-slate-700">{label}</label>}
      <div className="rounded-lg border border-slate-300 bg-white overflow-hidden focus-within:border-indigo-700 focus-within:ring-1 focus-within:ring-indigo-700/20">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
          <div className="flex items-center gap-0.5">
            {[
              { icon: Bold, title: 'Bold (**text**)', fn: () => wrapSelection('**', '**', 'important') },
              { icon: Italic, title: 'Italic (*text*)', fn: () => wrapSelection('*', '*', 'note') },
              { icon: Heading2, title: 'Section heading (## Heading)', fn: () => prefixLine('## ') },
              { icon: List, title: 'Bullet list (- item)', fn: () => prefixLine('- ') },
              { icon: ListOrdered, title: 'Numbered list (1. item)', fn: () => prefixLine('1. ') },
            ].map(({ icon: Icon, title, fn }) => (
              <button
                key={title}
                type="button"
                disabled={preview}
                title={title}
                aria-label={title}
                onClick={fn}
                className="rounded p-1.5 text-slate-600 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-40 transition"
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPreview(!preview)}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-bold transition ${
              preview ? 'bg-indigo-700 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {preview ? <><Pencil className="h-3 w-3" /> Edit</> : <><Eye className="h-3 w-3" /> Preview</>}
          </button>
        </div>

        {/* Editor / Live Formatted Preview */}
        {preview ? (
          <div className="min-h-[88px] px-3 py-2.5 text-xs text-slate-800 bg-white">
            {value.trim() ? <FormattedText text={value} /> : <p className="italic text-slate-400">Nothing to preview yet.</p>}
          </div>
        ) : (
          <textarea
            ref={taRef}
            rows={rows}
            maxLength={5000}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full resize-y px-3 py-2 text-xs text-slate-900 outline-none leading-relaxed"
          />
        )}
      </div>
    </div>
  )
}

function renderInline(line) {
  // Parse **bold** and *italic* safely into React nodes (no dangerouslySetInnerHTML)
  const parts = []
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g
  let last = 0
  let m
  let idx = 0
  while ((m = regex.exec(line)) !== null) {
    if (m.index > last) parts.push(line.slice(last, m.index))
    const tok = m[0]
    if (tok.startsWith('**')) parts.push(<strong key={idx++} className="font-bold text-slate-900">{tok.slice(2, -2)}</strong>)
    else parts.push(<em key={idx++} className="italic">{tok.slice(1, -1)}</em>)
    last = m.index + tok.length
  }
  if (last < line.length) parts.push(line.slice(last))
  return parts
}

export function FormattedText({ text = '', className = '' }) {
  if (!text) return null
  const lines = text.split('\n')
  const blocks = []
  let listItems = []
  let listType = null

  const flushList = () => {
    if (!listItems.length) return
    if (listType === 'ol') {
      blocks.push(<ol key={`l-${blocks.length}`} className="list-decimal list-inside space-y-0.5 pl-1">{listItems}</ol>)
    } else {
      blocks.push(<ul key={`l-${blocks.length}`} className="list-disc list-inside space-y-0.5 pl-1">{listItems}</ul>)
    }
    listItems = []
    listType = null
  }

  lines.forEach((raw, i) => {
    const line = raw.trimEnd()
    if (!line.trim()) { flushList(); return }
    if (/^##\s+/.test(line)) {
      flushList()
      blocks.push(<p key={i} className="font-bold text-slate-900 text-xs pt-0.5">{renderInline(line.replace(/^##\s+/, ''))}</p>)
    } else if (/^[-*]\s+/.test(line)) {
      if (listType && listType !== 'ul') flushList()
      listType = 'ul'
      listItems.push(<li key={i}>{renderInline(line.replace(/^[-*]\s+/, ''))}</li>)
    } else if (/^\d+\.\s+/.test(line)) {
      if (listType && listType !== 'ol') flushList()
      listType = 'ol'
      listItems.push(<li key={i}>{renderInline(line.replace(/^\d+\.\s+/, ''))}</li>)
    } else {
      flushList()
      blocks.push(<p key={i}>{renderInline(line)}</p>)
    }
  })
  flushList()

  return <div className={`space-y-1 text-slate-700 leading-relaxed ${className}`}>{blocks}</div>
}
