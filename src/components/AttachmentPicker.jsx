import React, { useRef, useState } from 'react'
import { Paperclip, FileText, Image as ImageIcon, FileSpreadsheet, X, Upload, AlertTriangle } from 'lucide-react'
import { safeId } from '../data/mockData'

export const MAX_ATTACH_FILES = 5
export const MAX_ATTACH_BYTES = 10 * 1024 * 1024
export const ALLOWED_ATTACH_EXT = /\.(pdf|doc|docx|png|jpe?g|webp|csv|xlsx)$/i
export const DEFAULT_ACCEPT_EXT = '.pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.csv,.xlsx'

export function validateFilesDetailed(fileList, existingCount = 0) {
  const picked = Array.from(fileList || [])
  const remaining = Math.max(0, MAX_ATTACH_FILES - existingCount)
  const accepted = []
  const errors = []

  if (picked.length > remaining && remaining === 0) {
    errors.push(`Maximum ${MAX_ATTACH_FILES} attachments allowed per item. Remove a file to add another.`)
    return { accepted, errors }
  }

  for (const file of picked) {
    if (!ALLOWED_ATTACH_EXT.test(file.name)) {
      errors.push(`${file.name}: unsupported file format (allowed: PDF, DOC, DOCX, PNG, JPG, WEBP, CSV, XLSX).`)
      continue
    }
    if (file.size <= 0) {
      errors.push(`${file.name}: file is empty.`)
      continue
    }
    if (file.size > MAX_ATTACH_BYTES) {
      errors.push(`${file.name}: ${(file.size / (1024 * 1024)).toFixed(1)} MB exceeds the 10 MB limit.`)
      continue
    }
    if (accepted.length >= remaining) {
      errors.push(`${file.name}: skipped — maximum ${MAX_ATTACH_FILES} attachments per item.`)
      continue
    }
    accepted.push({
      id: safeId('att'),
      name: file.name,
      sizeKB: Math.max(1, Math.round(file.size / 1024)),
      sizeBytes: file.size,
      type: file.type || '',
      compressed: false,
      _rawFile: file,
    })
  }
  return { accepted, errors }
}

export function validateAndMapFiles(fileList, existingCount = 0) {
  return validateFilesDetailed(fileList, existingCount).accepted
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
            key={f.id || f.name}
            title={f.name}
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
  accept = DEFAULT_ACCEPT_EXT,
}) {
  const inputRef = useRef(null)
  const [rejectErrors, setRejectErrors] = useState([])

  const handleFiles = (e) => {
    const { accepted, errors } = validateFilesDetailed(e.target.files, files.length)
    setRejectErrors(errors)
    if (accepted.length) onChange([...files, ...accepted])
    e.target.value = ''
  }

  const addSample = () => {
    if (files.length >= MAX_ATTACH_FILES) {
      setRejectErrors([`Maximum ${MAX_ATTACH_FILES} attachments allowed per item.`])
      return
    }
    setRejectErrors([])
    const name = sampleLabel || 'worksheet-sample.pdf'
    onChange([
      ...files,
      {
        id: safeId('att'),
        name,
        sizeKB: 124,
        sizeBytes: 124 * 1024,
        type: name.endsWith('.jpg') || name.endsWith('.png') ? 'image/jpeg' : 'application/pdf',
        compressed: false,
      },
    ])
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <input ref={inputRef} type="file" multiple accept={accept || DEFAULT_ACCEPT_EXT} onChange={handleFiles} className="hidden" />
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
        {!compact && <span className="text-[10px] text-slate-400">{hint} · max 10 MB/file ({MAX_ATTACH_FILES} files) · {files.length}/{MAX_ATTACH_FILES} selected</span>}
      </div>
      {rejectErrors.length > 0 && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-800 space-y-0.5">
          {rejectErrors.map((msg, i) => (
            <p key={i} className="flex items-start gap-1.5"><AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-600" /><span>{msg}</span></p>
          ))}
        </div>
      )}
      <AttachmentChips
        files={files}
        compact={compact}
        onRemove={(id) => {
          setRejectErrors([])
          onChange(files.filter((f) => f.id !== id))
        }}
      />
    </div>
  )
}
