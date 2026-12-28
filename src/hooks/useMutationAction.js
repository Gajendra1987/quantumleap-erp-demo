import { useState, useRef, useCallback } from 'react'

/**
 * Lightweight double-submit guard hook (QLV2-128).
 * Uses a synchronous ref Set to block rapid double-clicks before React re-renders,
 * paired with state so triggering buttons visibly disable while in flight.
 */
export function useMutationAction() {
  const inflightRef = useRef(new Set())
  const [busyKeys, setBusyKeys] = useState(() => new Set())

  const run = useCallback(async (key, fn) => {
    if (inflightRef.current.has(key)) return undefined
    inflightRef.current.add(key)
    setBusyKeys(new Set(inflightRef.current))
    try {
      return await fn()
    } finally {
      inflightRef.current.delete(key)
      setBusyKeys(new Set(inflightRef.current))
    }
  }, [])

  const isBusy = useCallback((key) => busyKeys.has(key), [busyKeys])
  return { run, isBusy, anyBusy: busyKeys.size > 0 }
}

export function newIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
