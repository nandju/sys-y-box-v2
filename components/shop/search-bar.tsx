"use client"

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Search } from "lucide-react"
import { useCatalog } from "@/components/catalog-provider"
import { searchProducts } from "@/lib/search"
import { formatPrice } from "@/lib/utils"

export function SearchBar() {
  return (
    <Suspense fallback={<div className="h-11" />}>
      <SearchForm />
    </Suspense>
  )
}

function SearchForm() {
  const router = useRouter()
  const current = useSearchParams().get("q") ?? ""
  const { products, categories } = useCatalog()
  const [query, setQuery] = useState(current)
  const [isOpen, setIsOpen] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => setQuery(current), [current])

  const text = query.trim()
  const suggestions = isOpen && text.length >= 2 ? searchProducts(products, categories, text).slice(0, 6) : []

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setIsOpen(false)
    ;(document.activeElement as HTMLElement | null)?.blur() // ferme le clavier du téléphone
    router.push(text ? `/shop?q=${encodeURIComponent(text)}` : "/shop")
  }

  return (
    <form
      ref={formRef}
      action="/shop"
      role="search"
      onSubmit={submit}
      onBlur={(e) => !formRef.current?.contains(e.relatedTarget) && setIsOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setIsOpen(false)}
      className="relative flex gap-2"
    >
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#6B5648]" />
        <input
          type="search"
          name="q"
          value={query}
          maxLength={80}
          autoComplete="off"
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
          }}
          onFocus={() => setIsOpen(true)}
          aria-label="Rechercher un produit"
          placeholder="Rechercher une box, un bouquet…"
          className="h-11 w-full rounded border border-[#B9A896] bg-white pl-11 pr-3 text-base text-[#2B160C] outline-none focus:border-[#572D15] focus:ring-2 focus:ring-[#EABC3D]/50"
        />
      </div>
      <button
        type="submit"
        className="h-11 shrink-0 rounded bg-[#572D15] px-4 text-sm font-semibold text-white hover:bg-[#2B160C] sm:px-6"
      >
        <span className="hidden sm:inline">Rechercher</span>
        <span className="sm:hidden">OK</span>
      </button>

      {suggestions.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded border border-[#E4DACD] bg-white shadow-xl">
          {suggestions.map((product) => (
            <li key={product.id}>
              <Link
                href={`/product/${product.id}`}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 hover:bg-[#F5F1EA] focus:bg-[#F5F1EA]"
              >
                <img src={product.image} alt="" className="h-11 w-11 rounded object-cover" />
                <span className="min-w-0 flex-1 truncate text-sm">{product.name}</span>
                <span className="whitespace-nowrap text-sm font-semibold">{formatPrice(product.currentPrice)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
