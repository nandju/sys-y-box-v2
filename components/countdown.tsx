"use client"

import { useEffect, useState } from "react"

/** Temps restant avant une date. Vide jusqu'au chargement, pour rester identique au serveur. */
export function Countdown({ endsAt, className }: { endsAt: number; className?: string }) {
  const [remaining, setRemaining] = useState<number | null>(null)

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, endsAt - Date.now()))
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [endsAt])

  if (remaining === null) return <span className={className} />
  const seconds = Math.floor(remaining / 1000)
  const days = Math.floor(seconds / 86_400)
  const pad = (n: number) => String(n).padStart(2, "0")
  return (
    <span className={className}>
      {days > 0 && `${days}j `}
      {pad(Math.floor(seconds / 3600) % 24)}h {pad(Math.floor(seconds / 60) % 60)}m {pad(seconds % 60)}s
    </span>
  )
}
