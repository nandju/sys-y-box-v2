"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"

export interface Banner {
  id: string
  title: string
  text: string
  image: string
  href: string
  button: string
}

const SLIDE_DURATION = 6000
const arrowClass =
  "absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-white/85 p-2 text-[#2B160C] hover:bg-white sm:block"

export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  const show = (index: number) => {
    const track = trackRef.current
    if (!track) return
    const next = (index + banners.length) % banners.length
    track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" })
  }

  useEffect(() => {
    if (isPaused || banners.length < 2) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = setTimeout(() => show(active + 1), SLIDE_DURATION)
    return () => clearTimeout(timer)
  })

  return (
    <section
      aria-roledescription="carrousel"
      aria-label="À la une"
      className="relative h-52 overflow-hidden rounded sm:h-72 lg:h-[23rem]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div
        ref={trackRef}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {banners.map((banner, index) => (
          <div key={banner.id} className="relative flex h-full w-full shrink-0 snap-start bg-[#572D15] text-white">
            <div className="flex w-[55%] flex-col items-start justify-center gap-2 p-4 pb-8 sm:gap-4 sm:py-10 sm:pl-16 sm:pr-8">
              <h2 className="text-balance text-xl font-bold leading-tight sm:text-3xl lg:text-4xl">{banner.title}</h2>
              <p className="line-clamp-3 text-xs text-[#FCF8EF] sm:text-base">{banner.text}</p>
              <Link
                href={banner.href}
                className="rounded bg-[#EABC3D] px-4 py-2 text-sm font-semibold text-[#2B160C] hover:bg-white sm:px-6 sm:py-3"
              >
                {banner.button}
              </Link>
            </div>
            <div className="relative w-[45%]">
              <Image src={banner.image} alt="" fill priority={index === 0} className="object-cover" />
            </div>
          </div>
        ))}
      </div>

      {banners.length > 1 && (
        <>
          <button type="button" aria-label="Bannière précédente" onClick={() => show(active - 1)} className={`${arrowClass} left-2`}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" aria-label="Bannière suivante" onClick={() => show(active + 1)} className={`${arrowClass} right-2`}>
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute inset-x-0 bottom-0 flex justify-center">
            {banners.map((banner, index) => (
              <button
                key={banner.id}
                type="button"
                aria-label={`Bannière ${index + 1}`}
                aria-current={index === active}
                onClick={() => show(index)}
                className="px-1 py-3"
              >
                <span
                  className={`block h-2 rounded-full ring-1 ring-black/20 ${index === active ? "w-5 bg-[#EABC3D]" : "w-2 bg-white"}`}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
