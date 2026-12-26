import React, { useRef } from 'react'
import { Paperclip, FileText, Image as ImageIcon, FileSpreadsheet, X, Upload } from 'lucide-react'
import { safeId } from '../data/mockData'

export const MAX_ATTACH_FILES = 5
export const MAX_ATTACH_BYTES = 10 * 1024 * 1024
export const ALLOWED_ATTACH_EXT = /\.(pdf|doc|docx|png|jpe?g|webp|csv|xlsx)$/i

export function validateAndMapFiles(fileList, existingCount = 0) {
  const picked = Array.from(fileList || [])
  const remaining = Math.max(0, MAX_ATTACH_FILES - existingCount)
  return picked
    .filter((file) => ALLOWED_ATTACH_EXT.test(file.name) && file.size > 0 && file.size <= MAX_ATTACH_BYTES)
    .slice(0, remaining)
    .map((file) => ({
      id: safeId('att'),
      name: file.name,
      sizeKB: Math.round(file.size / 1024),
      type: file.type || '',
      compressed: false,
    }))
}

function fileIcon(name = '', type = '') {
  const n = name.toLowerCase()
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(n)) return ImageIcon
  if (/\.(csv|xlsx?|xls)$/.test(n)) return FileSpreadsheet
  return FileText
}

function fmtSize(kb) {
  if (!kb && kb !== 0) return ''
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`
  return `${Math.max(1, Math.round(kb))} KB`
}

export function AttachmentChips({ files = [], onRemove, compact = false }) {
  if (!files || files.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {files.map((f) => {
        const Icon = fileIcon(f.name, f.type)
        return (
          <span
            key={f.id}
            className={`inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 ${
              compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
            } font-medium max-w-full`}
          >
            <Icon className="h-3 w-3 text-indigo-700 shrink-0" />
            <span className="truncate max-w-[170px]">{f.name}</span>
            {f.sizeKB ? <span className="text-[9px] text-slate-400 tabular-nums shrink-0">{fmtSize(f.sizeKB)}</span> : null}
            {onRemove && (
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                onClick={() => onRemove(f.id)}
                className="ml-0.5 rounded-full p-0.5 text-slate-400 hover:bg-rose-100 hover:text-rose-700"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            )}
          </span>
        )
      })}
    </div>
  )
}

export default function AttachmentPicker({
  files = [],
  onChange,
  label = 'Attach files',
  hint = 'PDF, DOC, JPG, PNG, CSV',
  sampleLabel,
  compact = false,
  accept = '.pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.csv,.xlsx',
}) {
  const inputRef = useRef(null)

  const handleFiles = (e) => {
    const next = validateAndMapFiles(e.target.files, files.length)
    if (next.length) onChange([...files, ...next])
    e.target.value = ''
  }

  const addSample = () => {
    if (files.length >= MAX_ATTACH_FILES) return
    const name = sampleLabel || 'worksheet-sample.pdf'
    onChange([
      ...files,
      {
        id: safeId('att'),
        name,
        sizeKB: 124,
        type: name.endsWith('.jpg') || name.endsWith('.png') ? 'image/jpeg' : 'application/pdf',
        compressed: false,
      },
    ])
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <input ref={inputRef} type="file" multiple accept={accept} onChange={handleFiles} className="hidden" />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/50 text-indigo-800 hover:bg-indigo-50 font-semibold transition ${
            compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'
          }`}
        >
          <Paperclip className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} /> {label}
        </button>
        {sampleLabel && (
          <button
            type="button"
            onClick={addSample}
            className={`inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-medium transition ${
              compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
            }`}
          >
            <Upload className="h-3 w-3" /> + Sample ({sampleLabel})
          </button>
        )}
        {!compact && <span className="text-[10px] text-slate-400">{hint} · max 10 MB/file (5 files) · auto-compressed on cloud upload</span>}
      </div>
      <AttachmentChips
        files={files}
        compact={compact}
        onRemove={(id) => onChange(files.filter((f) => f.id !== id))}
      />
    </div>
  )
}
