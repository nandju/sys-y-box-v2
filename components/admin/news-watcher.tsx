"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Bell, BellOff, X } from "lucide-react"

const INTERVAL = 20_000
const STORAGE_KEY = "sysybox-admin-son"

interface News {
  order: string
  request: string
}

/** Vérifie les nouveautés toutes les 20 secondes : sonnerie, message et liste mise à jour. */
export function NewsWatcher() {
  const router = useRouter()
  const last = useRef<News | null>(null)
  const audio = useRef<AudioContext | null>(null)
  const soundOn = useRef(true)
  const [isSoundOn, setIsSoundOn] = useState(true)
  const [message, setMessage] = useState("")

  const ring = useCallback(() => {
    const context = audio.current
    if (!context || !soundOn.current) return
    for (const [index, frequency] of [880, 1175, 880, 1175].entries()) {
      const start = context.currentTime + index * 0.22
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0.35, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start(start)
      oscillator.stop(start + 0.2)
    }
  }, [])

  useEffect(() => {
    try {
      soundOn.current = localStorage.getItem(STORAGE_KEY) !== "non"
      setIsSoundOn(soundOn.current)
    } catch {
      // stockage indisponible : son activé par défaut
    }

    // Les navigateurs n'autorisent le son qu'après un premier clic sur la page.
    const unlock = () => {
      audio.current ??= new AudioContext()
      void audio.current.resume()
    }
    window.addEventListener("pointerdown", unlock)
    window.addEventListener("keydown", unlock)

    const check = async () => {
      try {
        const response = await fetch("/api/admin/news", { cache: "no-store" })
        if (response.status === 401) return router.refresh()
        if (!response.ok) return
        const news: News = await response.json()
        const previous = last.current
        last.current = news
        if (!previous) return

        const hasOrder = news.order > previous.order
        const hasRequest = news.request > previous.request
        if (!hasOrder && !hasRequest) return
        setMessage(
          hasOrder && hasRequest
            ? "Nouvelle commande et nouvelle demande spéciale !"
            : hasOrder
              ? "Nouvelle commande !"
              : "Nouvelle demande spéciale !",
        )
        ring()
        router.refresh()
      } catch {
        // Coupure réseau : on réessaie au prochain passage.
      }
    }

    void check()
    const timer = setInterval(check, INTERVAL)
    return () => {
      clearInterval(timer)
      window.removeEventListener("pointerdown", unlock)
      window.removeEventListener("keydown", unlock)
    }
  }, [ring, router])

  const toggleSound = () => {
    soundOn.current = !soundOn.current
    setIsSoundOn(soundOn.current)
    try {
      localStorage.setItem(STORAGE_KEY, soundOn.current ? "oui" : "non")
    } catch {
      // le choix vaut pour cette visite
    }
    ring()
  }

  return (
    <>
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={isSoundOn}
        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-white/10"
      >
        {isSoundOn ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
        {isSoundOn ? "Son activé" : "Son coupé"}
      </button>
      {message && (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-sm items-center justify-between gap-4 rounded-xl bg-[#AA2D25] px-5 py-4 font-medium text-white shadow-xl"
        >
          {message}
          <button type="button" onClick={() => setMessage("")} aria-label="Fermer">
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </>
  )
}
