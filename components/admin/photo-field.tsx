"use client"

import { useState } from "react"
import { ArrowLeft, ImagePlus, Images, X } from "lucide-react"
import { compressPhoto } from "@/lib/admin/compress-photo"

const buttonStyle =
  "inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D9CFC4] bg-white px-4 py-2.5 text-sm font-medium hover:bg-[#F6F2EC]"

/** Photos d'un produit ou d'un pop-up. La première est la photo principale. */
export function PhotoField({ initial, max, sitePhotos }: { initial: string[]; max: number; sitePhotos: string[] }) {
  const [photos, setPhotos] = useState(initial)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [showLibrary, setShowLibrary] = useState(false)

  const add = (url: string) =>
    setPhotos((current) => {
      if (current.includes(url)) return current
      return max === 1 ? [url] : [...current, url].slice(0, max)
    })

  const upload = async (files: File[]) => {
    setUploading(true)
    setError("")
    for (const file of files.slice(0, max === 1 ? 1 : max - photos.length)) {
      try {
        const photo = await compressPhoto(file).catch(() => null)
        if (!photo) {
          setError(`${file.name} : format non reconnu. Utilisez une photo JPG ou PNG.`)
          continue
        }
        const response = await fetch("/api/admin/upload", { method: "POST", body: photo })
        const result = await response.json().catch(() => null)
        if (!response.ok || !result?.url) {
          setError(result?.error ?? "La photo n'a pas été envoyée. Réessayez.")
          break
        }
        add(result.url)
      } catch {
        setError("Connexion impossible. Réessayez.")
        break
      }
    }
    setUploading(false)
  }

  const isFull = max > 1 && photos.length >= max

  return (
    <fieldset data-uploading={uploading}>
      <legend className="text-sm font-medium">{max === 1 ? "Photo" : `Photos (${max} maximum)`}</legend>
      {photos.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-3">
          {photos.map((url, index) => (
            <li key={url} className="relative">
              <input type="hidden" name="images" value={url} />
              <img src={url} alt="" className="h-24 w-24 rounded-lg object-cover" />
              {index === 0 && max > 1 && (
                <span className="absolute inset-x-0 bottom-0 rounded-b-lg bg-[#2B160C]/75 py-0.5 text-center text-xs text-white">
                  Principale
                </span>
              )}
              {index > 0 && (
                <button
                  type="button"
                  aria-label="Avancer cette photo"
                  onClick={() =>
                    setPhotos((current) => {
                      const next = [...current]
                      ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
                      return next
                    })
                  }
                  className="absolute bottom-1 left-1 rounded-full bg-white p-1 shadow"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                aria-label="Retirer cette photo"
                onClick={() => setPhotos((current) => current.filter((photo) => photo !== url))}
                className="absolute -right-2 -top-2 rounded-full bg-[#AA2D25] p-1 text-white shadow"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!isFull && (
        <div className="mt-3 flex flex-wrap gap-2">
          <label className={`${buttonStyle} ${uploading ? "pointer-events-none opacity-60" : ""}`}>
            <ImagePlus className="h-4 w-4" />
            {uploading ? "Envoi…" : "Envoyer une photo"}
            <input
              type="file"
              accept="image/*"
              multiple={max > 1}
              disabled={uploading}
              className="sr-only"
              onChange={(e) => {
                const files = [...(e.target.files ?? [])]
                e.target.value = ""
                void upload(files)
              }}
            />
          </label>
          <button type="button" onClick={() => setShowLibrary(!showLibrary)} aria-expanded={showLibrary} className={buttonStyle}>
            <Images className="h-4 w-4" /> Photos du site
          </button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-[#AA2D25]">{error}</p>}
      {showLibrary && !isFull && (
        <ul className="mt-3 grid max-h-80 grid-cols-4 gap-2 overflow-y-auto rounded-lg border border-[#D9CFC4] p-2 sm:grid-cols-6">
          {sitePhotos.map((url) => (
            <li key={url}>
              <button
                type="button"
                onClick={() => add(url)}
                aria-label={`Choisir ${url.split("/").pop()}`}
                aria-pressed={photos.includes(url)}
                className={`block w-full overflow-hidden rounded-md border-2 ${photos.includes(url) ? "border-[#EABC3D]" : "border-transparent"}`}
              >
                <img src={url} alt="" loading="lazy" className="aspect-square w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  )
}
