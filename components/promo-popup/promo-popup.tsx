"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useCatalog } from "@/components/catalog-provider"
import styles from "./promo-popup.module.css"

const OPEN_DELAY = 2000
const SLIDE_DURATION = 6000
const STORAGE_KEY = "sysybox-popups-vus"

function readSeen(): string[] {
  try {
    const seen: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]")
    return Array.isArray(seen) ? seen : []
  } catch {
    return []
  }
}

/** Pop-up programmés dans le tableau de bord, montrés une fois par visite. */
export function PromoPopup() {
  const { popups } = useCatalog()
  const [isOpen, setIsOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const [copied, setCopied] = useState(false)
  const ids = popups.map((popup) => popup.id).join(",")

  useEffect(() => {
    if (!ids) return
    const seen = readSeen()
    if (ids.split(",").every((id) => seen.includes(id))) return
    const timer = setTimeout(() => {
      setIsOpen(true)
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set([...seen, ...ids.split(",")])]))
      } catch {
        // Navigation privée : le pop-up pourra revenir à la prochaine page.
      }
    }, OPEN_DELAY)
    return () => clearTimeout(timer)
  }, [ids])

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isOpen])

  useEffect(() => {
    setCopied(false)
    if (!isOpen || popups.length < 2) return
    const timer = setTimeout(() => setIndex((current) => current + 1), SLIDE_DURATION)
    return () => clearTimeout(timer)
  }, [isOpen, index, popups.length])

  if (!isOpen || popups.length === 0) return null

  const active = index % popups.length
  const popup = popups[active]

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(popup.promoCode)
      setCopied(true)
    } catch {
      // Copie refusée par le navigateur : le code reste lisible sur le bouton.
    }
  }

  return (
    <div className={styles.overlay} onClick={() => setIsOpen(false)}>
      <div
        className={styles.popup}
        role="dialog"
        aria-modal="true"
        aria-label={popup.title}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className={styles.closeButton} onClick={() => setIsOpen(false)} aria-label="Fermer">
          ×
        </button>

        <div className={styles.content}>
          <div className={styles.imageSection}>
            <div className={styles.imageWrapper}>
              <Image
                src={popup.image || "/image/avatar/avatar-invitation.png"}
                alt=""
                fill
                className={styles.productImage}
                priority
              />
            </div>
          </div>

          <div className={styles.textSection}>
            <h2 className={styles.title}>{popup.title}</h2>
            {popup.message && (
              <div className={styles.speechBubble}>
                <p className={styles.bubbleSubtitle}>{popup.message}</p>
              </div>
            )}
            {popup.promoCode && (
              <button type="button" className={styles.codeButton} onClick={copyCode}>
                {copied ? "Code copié !" : <>Code : <strong>{popup.promoCode}</strong> (copier)</>}
              </button>
            )}
            {popup.buttonLabel && popup.buttonUrl && (
              <Link href={popup.buttonUrl} className={styles.ctaButton} onClick={() => setIsOpen(false)}>
                {popup.buttonLabel}
              </Link>
            )}
            {popups.length > 1 && (
              <div className={styles.slideIndicators}>
                {popups.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Offre ${i + 1}`}
                    onClick={() => setIndex(i)}
                    className={`${styles.indicator} ${i === active ? styles.activeIndicator : ""}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
