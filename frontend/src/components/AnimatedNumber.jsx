import { useEffect, useRef, useState } from 'react'

export default function AnimatedNumber({
  value,
  formatter = (n) => Math.round(n).toLocaleString('en-IN'),
  durationMs = 340,
}) {
  const numericTarget = Number(value)
  const isValid = Number.isFinite(numericTarget)
  const [displayVal, setDisplayVal] = useState(() => (isValid ? numericTarget : 0))
  const prevRef = useRef(isValid ? numericTarget : 0)

  useEffect(() => {
    if (!isValid) return
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reduced || prevRef.current === numericTarget) {
      prevRef.current = numericTarget
      setDisplayVal(numericTarget)
      return
    }

    const startVal = prevRef.current
    const diff = numericTarget - startVal
    let rafId = null
    const startTime = performance.now()

    const tick = (now) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / durationMs)
      const eased = 1 - Math.pow(1 - progress, 3)
      const next = startVal + diff * eased
      setDisplayVal(next)
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        prevRef.current = numericTarget
        setDisplayVal(numericTarget)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      prevRef.current = numericTarget
    }
  }, [durationMs, isValid, numericTarget])

  if (!isValid) return <span>—</span>
  return <span>{formatter(displayVal)}</span>
}
