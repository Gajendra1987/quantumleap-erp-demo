import React, { useState, useEffect } from 'react'
import {
  ShieldCheck, Lock, Smartphone, Mail, Eye, EyeOff, ArrowLeft,
  ArrowRight, CheckCircle2, KeyRound, MessageCircle, Building2, AlertCircle
} from 'lucide-react'
import { PERSONAS } from '../data/mockData'
import { IS_DEMO_MODE, authApi, setAccessToken } from '../api/client'

const DEMO_OTP = '482910'

const STAFF_ACCOUNTS = [
  { personaId: 'trustee', label: 'Trustee', email: 'trustee@vidyatrust.edu.in', name: 'Rajendra Kulkarni' },
  { personaId: 'principal', label: 'Principal', email: 'principal@vidyatrust.edu.in', name: 'Dr. Meenakshi Deshmukh' },
  { personaId: 'accountant', label: 'Accountant', email: 'accounts@vidyatrust.edu.in', name: 'Prakash Nair' },
  { personaId: 'counsellor', label: 'Admissions Counsellor', email: 'admissions@vidyatrust.edu.in', name: 'Ankita Joshi' },
  { personaId: 'teacher', label: 'Teacher', email: 'sunita.verma@vidyatrust.edu.in', name: 'Mrs. Sunita Verma' },
]

export default function LoginScreen({ brand, onLogin, onBackToSandbox }) {
  const [tab, setTab] = useState('staff') // 'staff' | 'parent'
  const [tenantCode, setTenantCode] = useState('VIDYA')
  const [staffEmail, setStaffEmail] = useState(IS_DEMO_MODE ? STAFF_ACCOUNTS[0].email : '')
  const [password, setPassword] = useState(IS_DEMO_MODE ? '••••••••••••' : '')
  const [authBusy, setAuthBusy] = useState(false)
  const [authErr, setAuthErr] = useState('')
  const [devOtpHint, setDevOtpHint] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [staffStep, setStaffStep] = useState('creds') // 'creds' | 'mfa' | 'forgot'
  const [mfaCode, setMfaCode] = useState('')
  const [mfaErr, setMfaErr] = useState('')
  const [forgotSent, setForgotSent] = useState(false)

  // Parent OTP state
  const [phone, setPhone] = useState(IS_DEMO_MODE ? '9876543210' : '')
  const [parentStep, setParentStep] = useState('phone') // 'phone' | 'otp'
  const [otp, setOtp] = useState('')
  const [otpErr, setOtpErr] = useState('')
  const [attemptsLeft, setAttemptsLeft] = useState(3)
  const [otpSentVia, setOtpSentVia] = useState('WhatsApp')
  const [secondsLeft, setSecondsLeft] = useState(300)

  useEffect(() => {
    if (tab !== 'parent' || parentStep !== 'otp' || secondsLeft <= 0) return
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [tab, parentStep, secondsLeft])

  useEffect(() => {
    if (!IS_DEMO_MODE || !onBackToSandbox) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onBackToSandbox()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBackToSandbox])

  const matchedStaff = STAFF_ACCOUNTS.find((a) => a.email.toLowerCase() === staffEmail.trim().toLowerCase()) || STAFF_ACCOUNTS[0]
  const cleanDigits = phone.replace(/\D/g, '').slice(-10)
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')

  const handleStaffCreds = async (e) => {
    e.preventDefault()
    if (!staffEmail.trim() || !password) return
    setMfaErr('')
    setAuthErr('')
    if (IS_DEMO_MODE) {
      setMfaCode('')
      setStaffStep('mfa')
      return
    }
    setAuthBusy(true)
    try {
      const data = await authApi.staffLogin(tenantCode.trim(), staffEmail.trim(), password)
      setAccessToken(data.accessToken)
      onLogin(data.user.landingModule || 'teacher', `Signed in via API (${data.user.role})`, { ...data.user, ...(data.plan || {}) })
    } catch (err) {
      if (err?.problem?.type?.endsWith('/mfa-required')) {
        setMfaCode('')
        setStaffStep('mfa')
      } else {
        setAuthErr(err.message || 'Sign-in failed.')
      }
    } finally {
      setAuthBusy(false)
    }
  }

  const handleMfaVerify = async (e) => {
    e.preventDefault()
    if (authBusy) return
    if (mfaCode.trim().length !== 6) {
      setMfaErr('Enter the 6-digit authenticator code' + (IS_DEMO_MODE ? ' (demo: 482910).' : '.'))
      return
    }
    if (IS_DEMO_MODE) {
      onLogin(matchedStaff.personaId, `Signed in via Staff MFA preview (${matchedStaff.email})`)
      return
    }
    setAuthBusy(true)
    try {
      const data = await authApi.staffLogin(tenantCode.trim(), staffEmail.trim(), password, mfaCode.trim())
      setAccessToken(data.accessToken)
      onLogin(data.user.landingModule || 'teacher', `Signed in via Staff MFA (${data.user.role})`, { ...data.user, ...(data.plan || {}) })
    } catch (err) {
      setMfaErr(err.message || 'Invalid authenticator code.')
    } finally {
      setAuthBusy(false)
    }
  }

  const handleSendOtp = async (channel) => {
    if (cleanDigits.length !== 10) {
      setOtpErr('Enter a valid 10-digit Indian mobile number.')
      return
    }
    setOtpErr('')
    setOtp('')
    setAttemptsLeft(3)
    setSecondsLeft(300)
    setOtpSentVia(channel)
    if (IS_DEMO_MODE) {
      setParentStep('otp')
      return
    }
    setAuthBusy(true)
    try {
      const resp = await authApi.requestParentOtp(tenantCode.trim(), cleanDigits)
      setDevOtpHint(resp?.devOtpPreview || '')
      setParentStep('otp')
    } catch (err) {
      setOtpErr(err.message || 'Could not request OTP.')
    } finally {
      setAuthBusy(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    if (authBusy || attemptsLeft <= 0) return
    if (IS_DEMO_MODE) {
      if (otp.trim() === DEMO_OTP) {
        onLogin('parent', `Signed in via Parent ${otpSentVia} OTP preview (+91 ${cleanDigits.slice(0, 2)}•••••${cleanDigits.slice(-3)})`)
        return
      }
      const next = attemptsLeft - 1
      setAttemptsLeft(next)
      setOtpErr(next > 0 ? `Invalid code — try sandbox OTP ${DEMO_OTP} (${next} attempt${next === 1 ? '' : 's'} left).` : 'Too many attempts — resend a new OTP to continue.')
      return
    }
    setAuthBusy(true)
    try {
      const data = await authApi.verifyParentOtp(tenantCode.trim(), cleanDigits, otp.trim())
      setAccessToken(data.accessToken)
      onLogin('parent', 'Signed in via Parent OTP API', { ...data.user, ...(data.plan || {}) })
    } catch (err) {
      setOtpErr(err.message || 'Invalid OTP.')
    } finally {
      setAuthBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Slim Preview Top Bar (hidden completely when VITE_DEMO_MODE=false) */}
      {IS_DEMO_MODE && (
        <div className="bg-slate-900 text-slate-200 px-4 py-2 text-[11px]">
          <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-amber-300" />
              <span><strong className="text-white">Login Screen Preview:</strong> Interactive UI mockup · Production uses JWT + TOTP MFA + server-side OTP.</span>
            </span>
            <button
              onClick={onBackToSandbox}
              className="inline-flex items-center gap-1 font-semibold text-indigo-300 hover:text-white transition cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sandbox
            </button>
          </div>
        </div>
      )}

      {/* Main Split Card */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-5xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left White-Label Brand & Security Panel */}
          <div
            className="order-2 lg:order-1 lg:col-span-5 p-6 sm:p-10 text-white flex flex-col justify-between gap-6 relative overflow-hidden"
            style={{
              background: `linear-gradient(155deg, ${brand.primary || '#3730A3'} 0%, #0F172A 100%)`,
            }}
          >
            <div className="space-y-6 relative z-10">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center text-base font-extrabold text-white shadow-sm">
                  {brand.crest || 'QL'}
                </div>
                <div>
                  <h1 className="text-lg font-extrabold tracking-tight leading-tight">{brand.schoolName}</h1>
                  <p className="text-[11px] text-white/75">{brand.affiliation}</p>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-white/70">Unified School Portal</p>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  One calm login for trustees, staff &amp; parents.
                </h2>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  {brand.tagline} · Zero training needed, role-scoped permissions, and DPDP Act 2023 children&apos;s data protection built in.
                </p>
              </div>
            </div>

            <div className="space-y-3 relative z-10 text-xs">
              {[
                ['Role-Based Access Control', 'Each user sees only their campus, classes & approved modules.'],
                ['DPDP Act 2023 Compliant', 'Opt-in parental consents · Strictly zero ads or profiling.'],
                ['Enterprise Security', 'Two-factor auth for staff · 6-digit OTP · Immutable audit logs.'],
              ].map(([title, desc]) => (
                <div key={title} className="flex items-start gap-2.5 rounded-xl bg-white/10 border border-white/15 p-3">
                  <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">{title}</p>
                    <p className="text-[11px] text-white/75 leading-snug">{desc}</p>
                  </div>
                </div>
              ))}
              <p className="text-[10px] text-white/55 pt-1">Powered by QuantumLeap v7.9 · {brand.schoolName}</p>
            </div>
          </div>

          {/* Right Auth Form Card */}
          <div className="order-1 lg:order-2 lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-6">
            {/* School Code input (production/live-API mode) + Role Category Switcher */}
              <div className="space-y-3">
                <h3 className="text-xl font-extrabold tracking-tight text-slate-900">Sign in to your account</h3>
                {!IS_DEMO_MODE && (
                  <div className="text-xs space-y-1">
                    <label htmlFor="ql-tenant-code" className="font-bold text-slate-700">School / Trust Code</label>
                    <input
                      id="ql-tenant-code"
                      value={tenantCode}
                      onChange={(e) => setTenantCode(e.target.value.toUpperCase())}
                      placeholder="VIDYA"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold uppercase tracking-wide outline-none focus:border-indigo-700"
                    />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => { setTab('staff'); setStaffStep('creds'); setMfaErr('') }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 transition cursor-pointer ${tab === 'staff' ? 'bg-white text-indigo-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    <Building2 className="h-3.5 w-3.5" /> Staff &amp; Leadership
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTab('parent'); setParentStep('phone'); setOtpErr('') }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 transition cursor-pointer ${tab === 'parent' ? 'bg-white text-indigo-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    <Smartphone className="h-3.5 w-3.5" /> Parent (Mobile OTP)
                  </button>
                </div>
              </div>

              {/* STAFF LOGIN FLOW */}
              {tab === 'staff' && staffStep === 'creds' && (
                <form onSubmit={handleStaffCreds} className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="ql-staff-email" className="font-bold text-slate-700">Work Email</label>
                      {IS_DEMO_MODE && (
                        <select
                          aria-label="Pick seeded staff account"
                          value={matchedStaff.email}
                          onChange={(e) => setStaffEmail(e.target.value)}
                          className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700"
                        >
                          {STAFF_ACCOUNTS.map((a) => (
                            <option key={a.personaId} value={a.email}>Demo: {a.label}</option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="ql-staff-email"
                        type="email"
                        required
                        value={staffEmail}
                        onChange={(e) => setStaffEmail(e.target.value)}
                        placeholder="you@school.edu.in"
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm outline-none focus:border-indigo-700"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="ql-staff-pwd" className="font-bold text-slate-700">Password</label>
                      <button
                        type="button"
                        onClick={() => { setStaffStep('forgot'); setForgotSent(false) }}
                        className="text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="ql-staff-pwd"
                        type={showPwd ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-10 py-2.5 text-sm outline-none focus:border-indigo-700"
                      />
                      <button
                        type="button"
                        aria-label={showPwd ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPwd((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {authErr && (
                    <p className="flex items-center gap-1.5 text-rose-700 font-semibold"><AlertCircle className="h-3.5 w-3.5 shrink-0" /> {authErr}</p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 py-3 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-50 transition shadow-sm cursor-pointer"
                  >
                    {authBusy ? 'Signing in…' : IS_DEMO_MODE ? <>Continue to 2FA Verification <ArrowRight className="h-4 w-4" /></> : <>Sign In <ArrowRight className="h-4 w-4" /></>}
                  </button>

                  {IS_DEMO_MODE && (
                    <>
                      <div className="relative py-1">
                        <div className="border-t border-slate-200" />
                        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">or single sign-on</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        {['Google Workspace', 'Microsoft Entra SSO'].map((provider) => (
                          <button
                            key={provider}
                            type="button"
                            onClick={() => onLogin(matchedStaff.personaId, `Signed in via ${provider} preview (${matchedStaff.email})`)}
                            className="rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                          >
                            {provider}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </form>
              )}

              {/* STAFF 2FA / MFA STEP */}
              {tab === 'staff' && staffStep === 'mfa' && (
                <form onSubmit={handleMfaVerify} className="space-y-4 text-xs">
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 flex items-start gap-2.5">
                    <KeyRound className="h-4 w-4 text-indigo-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-indigo-950">Two-Factor Verification Required ({matchedStaff.label})</p>
                      <p className="text-[11px] text-indigo-800 mt-0.5">Signing in as <strong>{matchedStaff.email}</strong>. Enter the 6-digit TOTP code from your Authenticator app.</p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="ql-mfa-code" className="font-bold text-slate-700">6-Digit Authenticator Code</label>
                      {IS_DEMO_MODE && (
                        <button
                          type="button"
                          onClick={() => { setMfaCode(DEMO_OTP); setMfaErr('') }}
                          className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                        >
                          Fill demo code ({DEMO_OTP})
                        </button>
                      )}
                    </div>
                    <input
                      id="ql-mfa-code"
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      maxLength={6}
                      placeholder="••••••"
                      className="w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-center text-2xl font-bold tracking-[0.45em] tabular-nums outline-none focus:border-indigo-700"
                    />
                  </div>

                  {mfaErr && (
                    <p className="flex items-center gap-1.5 text-rose-700 font-semibold"><AlertCircle className="h-3.5 w-3.5 shrink-0" /> {mfaErr}</p>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setStaffStep('creds')}
                      className="rounded-xl border border-slate-300 px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 py-3 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" /> {authBusy ? 'Verifying…' : 'Verify & Enter Portal'}
                    </button>
                  </div>
                </form>
              )}

              {/* FORGOT PASSWORD */}
              {tab === 'staff' && staffStep === 'forgot' && (
                <div className="space-y-4 text-xs">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                    <p className="font-bold text-slate-900">Reset Staff Password</p>
                    <p className="text-slate-600">We&apos;ll send a single-use reset link (15-min expiry) to your registered school email address.</p>
                    <input
                      type="email"
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-700"
                    />
                  </div>
                  {forgotSent && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-900 font-semibold flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      Reset link preview sent to {staffEmail} (no real email dispatched in demo).
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button onClick={() => setStaffStep('creds')} className="rounded-xl border border-slate-300 px-4 py-2.5 font-bold text-slate-700 cursor-pointer">Back to Login</button>
                    <button onClick={() => setForgotSent(true)} className="flex-1 rounded-xl bg-indigo-700 py-2.5 font-bold text-white hover:bg-indigo-800 cursor-pointer">Send Reset Link</button>
                  </div>
                </div>
              )}

              {/* PARENT OTP LOGIN FLOW */}
              {tab === 'parent' && parentStep === 'phone' && (
                <div className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <label htmlFor="ql-parent-phone" className="block font-bold text-slate-700">Registered Parent Mobile Number</label>
                    <div className="flex">
                      <span className="inline-flex items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-100 px-3 text-sm font-bold text-slate-600">+91</span>
                      <input
                        id="ql-parent-phone"
                        type="tel"
                        maxLength={10}
                        value={cleanDigits}
                        onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); setOtpErr('') }}
                        placeholder="9876543210"
                        className="flex-1 rounded-r-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold tabular-nums outline-none focus:border-indigo-700"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">One mobile login links all siblings automatically (Demo family: <strong>Rajesh Sharma</strong> · Aarav 7A &amp; Diya 3B).</p>
                  </div>

                  {otpErr && (
                    <p className="flex items-center gap-1.5 text-rose-700 font-semibold"><AlertCircle className="h-3.5 w-3.5 shrink-0" /> {otpErr}</p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSendOtp('WhatsApp')}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 transition cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4" /> Send OTP on WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendOtp('SMS')}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-50 transition cursor-pointer"
                    >
                      Send via SMS Fallback
                    </button>
                  </div>
                </div>
              )}

              {tab === 'parent' && parentStep === 'otp' && (
                <form onSubmit={handleVerifyOtp} className="space-y-4 text-xs">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-emerald-950">OTP sent via {otpSentVia} to +91 {cleanDigits.slice(0, 2)}•••••{cleanDigits.slice(-3)}</p>
                      <p className="text-[11px] text-emerald-800 mt-0.5">Expires in <strong className="tabular-nums">{mm}:{ss}</strong> · {attemptsLeft} attempt{attemptsLeft === 1 ? '' : 's'} left</p>
                    </div>
                    {IS_DEMO_MODE && (
                      <button
                        type="button"
                        onClick={() => { setOtp(DEMO_OTP); setOtpErr('') }}
                        className="shrink-0 rounded-lg bg-white border border-emerald-300 px-2.5 py-1 text-[10px] font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                      >
                        Fill ({DEMO_OTP})
                      </button>
                    )}
                  </div>

                  <input
                    aria-label="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    maxLength={6}
                    placeholder="••••••"
                    className="w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-center text-2xl font-bold tracking-[0.45em] tabular-nums outline-none focus:border-indigo-700"
                  />

                  {otpErr && (
                    <p className="flex items-center gap-1.5 text-rose-700 font-semibold"><AlertCircle className="h-3.5 w-3.5 shrink-0" /> {otpErr}</p>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setParentStep('phone')}
                      className="rounded-xl border border-slate-300 px-4 py-3 font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Change #
                    </button>
                    <button
                      type="submit"
                      disabled={authBusy || attemptsLeft <= 0}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 py-3 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-40 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" /> {authBusy ? 'Verifying…' : 'Verify & Open Parent Portal'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Quick-Pick Demo Shortcuts (strictly stripped when VITE_DEMO_MODE=false) */}
            <div className="pt-5 border-t border-slate-200 space-y-2.5">
              {IS_DEMO_MODE && (
                <>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-slate-400">Or skip login — jump directly into sandbox</span>
                    <span className="text-slate-400">Zero login needed</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PERSONAS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onLogin(p.id, `Quick-entered sandbox as ${p.label}`)}
                        className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 transition cursor-pointer"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {import.meta.env.DEV && !IS_DEMO_MODE && devOtpHint && (
                <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-[11px] font-semibold text-amber-900">
                  Local Dev OTP Preview: <strong className="font-mono">{devOtpHint}</strong>
                </p>
              )}
              <p className="text-[10px] text-slate-400 leading-relaxed pt-1">
                By signing in, you agree to {brand.schoolName}&apos;s privacy notice under the <strong>DPDP Act 2023</strong>. Sessions auto-expire after 15 minutes of inactivity in production.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
