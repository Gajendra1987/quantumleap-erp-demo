import React, { useState, useEffect, useCallback } from 'react'
import { MessageSquare, Moon, Send } from 'lucide-react'
import { wellbeingFinanceApi } from '../../api/wellbeingFinanceApi'
import { t } from '../../i18n/translations'
import { formatDateTimeWithTz, DEFAULT_TZ_LABEL } from '../../utils/formatters'

export default function DirectMessagesPanel({ isParent = false, lang = 'en', notify, fail }) {
  const [contacts, setContacts] = useState([])
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)

  const loadContacts = useCallback(async () => {
    try {
      const list = (await wellbeingFinanceApi.listMessageContacts()) || []
      setContacts(list)
      setSelected((prev) => prev || list[0] || null)
    } catch (e) {
      fail(e)
    }
  }, [fail])

  const loadMessages = useCallback(async (peerUserId) => {
    if (!peerUserId) {
      setMessages([])
      return
    }
    try {
      setMessages((await wellbeingFinanceApi.listMessages(peerUserId)) || [])
    } catch (e) {
      fail(e)
    }
  }, [fail])

  useEffect(() => { loadContacts() }, [loadContacts])
  useEffect(() => { if (selected?.userId) loadMessages(selected.userId) }, [selected?.userId, loadMessages])

  const send = async (e) => {
    e.preventDefault()
    if (!selected?.userId || !body.trim()) return
    setBusy(true)
    try {
      const res = await wellbeingFinanceApi.sendMessage({
        recipientUserId: selected.userId,
        studentId: selected.studentId || null,
        body: body.trim(),
      })
      setBody('')
      notify(res.quietHoursDeferred ? `Message saved — queued for 8:00 AM ${DEFAULT_TZ_LABEL} (Quiet Hours).` : 'Message sent securely!')
      loadMessages(selected.userId)
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-slate-900 flex items-center gap-1.5">
          <MessageSquare className="h-4 w-4 text-indigo-700" />
          {isParent ? t(lang, 'parent_directMessages') : 'Direct Messages with Parents'}
        </h2>
        <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-800">
          <Moon className="h-3 w-3" /> {t(lang, 'teacher_quietHours')}
        </span>
      </div>

      {contacts.length === 0 ? (
        <p className="text-slate-400">No linked {isParent ? 'teachers' : 'parent accounts'} available for messaging yet.</p>
      ) : (
        <>
          <select
            aria-label="Select conversation"
            value={selected ? `${selected.userId}:${selected.studentId || ''}` : ''}
            onChange={(e) => {
              const found = contacts.find((c) => `${c.userId}:${c.studentId || ''}` === e.target.value)
              setSelected(found || null)
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
          >
            {contacts.map((c) => (
              <option key={`${c.userId}:${c.studentId || ''}`} value={`${c.userId}:${c.studentId || ''}`}>
                {c.fullName} ({c.roleCode === 'PARENT' ? 'Parent' : c.roleCode === 'PRINCIPAL' ? 'Principal' : 'Class Teacher'}) · {c.studentName}{c.contextLabel ? ` (${c.contextLabel})` : ''}
              </option>
            ))}
          </select>

          <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 space-y-2">
            {messages.length === 0 ? (
              <p className="text-center text-slate-400 py-3">No messages yet. Start a polite, school-hours conversation.</p>
            ) : (
              messages.map((m) => {
                const mine = isParent ? m.senderRole === 'PARENT' : m.senderRole !== 'PARENT'
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <div className={`max-w-[85%] rounded-xl px-3 py-1.5 border ${mine ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-800 border-slate-200'}`}>
                      <p className="text-[11px] leading-snug">{m.body}</p>
                    </div>
                    <span className="text-[9.5px] text-slate-400 mt-0.5">
                      {m.senderName} · {formatDateTimeWithTz(m.createdAt)}
                      {m.quietHoursDeferred ? ` · Queued for 8:00 AM ${DEFAULT_TZ_LABEL}` : ''}
                    </span>
                  </div>
                )
              })
            )}
          </div>

          <form onSubmit={send} className="flex gap-2">
            <input
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={800}
              placeholder={isParent ? 'Write a short note to the teacher…' : 'Reply to parent (no phone shared)…'}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 outline-none focus:border-indigo-600"
            />
            <button
              type="submit"
              disabled={busy || !body.trim()}
              className="rounded-lg bg-indigo-700 text-white px-3.5 py-1.5 font-bold inline-flex items-center gap-1 hover:bg-indigo-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" /> {busy ? '…' : t(lang, 'send')}
            </button>
          </form>
        </>
      )}
    </div>
  )
}
