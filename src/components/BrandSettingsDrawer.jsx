import React from 'react'
import { X, Palette, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react'
import { BRAND_PRESETS, DEFAULT_BRAND, contrastRatio } from '../data/brandTheme'

export default function BrandSettingsDrawer({ open, brand, onChangeBrand, onClose }) {
  if (!open) return null
  const ratio = contrastRatio(brand.primary, '#FFFFFF')
  const aaPass = ratio >= 4.5

  return (
    <div role="dialog" aria-modal="true" aria-label="White-Label Brand Studio" className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]" onClick={onClose}>
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg p-2 text-white" style={{ backgroundColor: brand.primary }}><Palette className="h-4 w-4" /></div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">White-Label School Branding</h2>
              <p className="text-[11px] text-slate-500">Live CSS theme applied across every portal, receipt & HPC</p>
            </div>
          </div>
          <button aria-label="Close branding studio" onClick={onClose} className="rounded p-1 hover:bg-slate-200"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Curated School Presets */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">1-Click School Brand Presets</p>
            <div className="grid grid-cols-2 gap-2">
              {BRAND_PRESETS.map((preset) => {
                const active = brand.primary.toLowerCase() === preset.primary.toLowerCase() && brand.schoolName === preset.schoolName
                return (
                  <button
                    key={preset.id}
                    onClick={() => onChangeBrand({ schoolName: preset.schoolName, tagline: preset.tagline, crest: preset.crest, affiliation: preset.affiliation, primary: preset.primary })}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${active ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900' : 'border-slate-200 hover:bg-slate-50'}`}
                  >
                    <span className="h-7 w-7 rounded-lg shrink-0 flex items-center justify-center text-[10px] font-bold text-white shadow-xs" style={{ backgroundColor: preset.primary }}>{preset.crest}</span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{preset.label}</p>
                      <p className="text-[10px] text-slate-500 truncate">{preset.primary}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Custom Color Picker + WCAG Contrast Check */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Custom Primary Color</p>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={brand.primary}
                onChange={(e) => onChangeBrand({ ...brand, primary: e.target.value })}
                aria-label="Pick brand primary color"
                className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5"
              />
              <input
                value={brand.primary}
                onChange={(e) => onChangeBrand({ ...brand, primary: e.target.value })}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold uppercase outline-none focus:border-indigo-700"
              />
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold border ${aaPass ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                {aaPass ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                {ratio.toFixed(1)}:1 {aaPass ? 'AA' : 'Low'}
              </span>
            </div>
            {!aaPass && (
              <p className="text-[11px] text-amber-800">Tip: Pick a slightly darker shade so white text on buttons stays WCAG 2.1 AA legible (&gt;= 4.5:1).</p>
            )}
          </div>

          {/* School Identity Fields */}
          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">White-Label School Identity</p>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">School / Trust Name</label>
              <input value={brand.schoolName} onChange={(e) => onChangeBrand({ ...brand, schoolName: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-700" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Subtitle / Tagline</label>
                <input value={brand.tagline} onChange={(e) => onChangeBrand({ ...brand, tagline: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-700" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Crest (2–3)</label>
                <input maxLength={3} value={brand.crest} onChange={(e) => onChangeBrand({ ...brand, crest: e.target.value.toUpperCase() })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-center font-bold uppercase outline-none focus:border-indigo-700" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Affiliation / Legal Footer Line</label>
              <input value={brand.affiliation} onChange={(e) => onChangeBrand({ ...brand, affiliation: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-700" />
            </div>
          </div>

          {/* Live Preview */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Live Branded Output Preview</p>
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg flex items-center justify-center text-xs font-bold text-white shadow-xs" style={{ backgroundColor: brand.primary }}>{brand.crest || 'QL'}</div>
              <div>
                <p className="text-sm font-bold text-slate-900">{brand.schoolName}</p>
                <p className="text-[10px] text-slate-500">{brand.affiliation}</p>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <span className="rounded-lg bg-indigo-700 px-3 py-1.5 font-semibold text-white">Collect Fee (F8)</span>
              <span className="rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-1.5 font-semibold text-indigo-800">Active Tab</span>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 flex items-center justify-between">
          <button onClick={() => onChangeBrand(DEFAULT_BRAND)} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900">
            <RotateCcw className="h-3.5 w-3.5" /> Reset Default
          </button>
          <button onClick={onClose} className="rounded-lg bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-800">Apply & Save</button>
        </div>
      </div>
    </div>
  )
}
