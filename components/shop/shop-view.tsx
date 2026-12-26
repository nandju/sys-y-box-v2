"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { SlidersHorizontal } from "lucide-react"
import { useCatalog } from "@/components/catalog-provider"
import { ProductCard } from "@/components/shop/product-card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { discountPercent, type Category, type Product } from "@/lib/catalog"
import { searchProducts } from "@/lib/search"

const PAGE_SIZE = 24

const sorts: Record<string, { label: string; compare?: (a: Product, b: Product) => number }> = {
  selection: { label: "Notre sélection" },
  "prix-croissant": { label: "Prix croissant", compare: (a, b) => a.currentPrice - b.currentPrice },
  "prix-decroissant": { label: "Prix décroissant", compare: (a, b) => b.currentPrice - a.currentPrice },
  reductions: { label: "Meilleures réductions", compare: (a, b) => discountPercent(b) - discountPercent(a) },
}

const readPrice = (value: string | null) => {
  const price = Number(value)
  return value && Number.isFinite(price) && price > 0 ? price : null
}

/** Tous les filtres sont dans l'adresse : une recherche se partage et le bouton retour marche. */
export function ShopView() {
  const router = useRouter()
  const params = useSearchParams()
  const { products, categories } = useCatalog()
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [showFilters, setShowFilters] = useState(false)

  const query = params.get("q")?.trim() ?? ""
  const hasPromos = products.some((product) => product.oldPrice)
  const choices: Category[] = [
    { id: "", name: "Tous les produits" },
    ...(hasPromos ? [{ id: "promos", name: "Promotions" }] : []),
    ...categories,
  ]
  const category = choices.find(({ id }) => id === params.get("category")) ?? choices[0]
  const min = readPrice(params.get("min"))
  const max = readPrice(params.get("max"))
  const sortId = Object.hasOwn(sorts, params.get("tri") ?? "") ? params.get("tri")! : "selection"

  const results = searchProducts(products, categories, query).filter(
    (product) =>
      (!category.id || (category.id === "promos" ? product.oldPrice !== null : product.categoryId === category.id)) &&
      (min === null || product.currentPrice >= min) &&
      (max === null || product.currentPrice <= max),
  )
  const { compare } = sorts[sortId]
  // Les produits épuisés passent toujours à la fin.
  const sorted = [...results].sort((a, b) => Number(a.soldOut) - Number(b.soldOut) || (compare?.(a, b) ?? 0))

  const signature = params.toString()
  useEffect(() => setLimit(PAGE_SIZE), [signature])

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(signature)
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    setShowFilters(false)
    router.push(next.size > 0 ? `/shop?${next}` : "/shop", { scroll: false })
  }

  const filters = (
    <Filters
      key={signature}
      choices={choices}
      selected={category.id}
      min={min}
      max={max}
      onChange={update}
    />
  )

  return (
    <div className="mx-auto max-w-7xl px-2 py-3 sm:px-4 sm:py-4">
      <nav aria-label="Fil d’Ariane" className="mb-3 px-1 text-sm text-[#6B5648]">
        <Link href="/" className="hover:underline">Accueil</Link> / {query ? "Recherche" : category.name}
      </nav>

      <div className="grid items-start gap-4 lg:grid-cols-[15rem_1fr]">
        <aside aria-label="Filtres" className="hidden rounded bg-white p-4 lg:block">{filters}</aside>

        <div>
          <div className="mb-2 rounded bg-white p-3 sm:mb-3 sm:p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h1 className="min-w-0 break-words text-lg font-semibold sm:text-xl">
                {query ? `Résultats pour « ${query} »` : category.name}
              </h1>
              <p className="text-sm text-[#6B5648]" role="status">
                {sorted.length} {sorted.length > 1 ? "articles" : "article"}
              </p>
            </div>
            <div className="mt-3 flex gap-2 border-t border-[#EFE8DE] pt-3">
              <Sheet open={showFilters} onOpenChange={setShowFilters}>
                <SheetTrigger className="flex flex-1 items-center justify-center gap-2 rounded border border-[#B9A896] text-sm font-medium lg:hidden">
                  <SlidersHorizontal className="h-4 w-4" /> Filtrer
                </SheetTrigger>
                <SheetContent side="left" className="w-[85%] max-w-sm gap-0 overflow-y-auto bg-white p-5 text-[#2B160C]">
                  <SheetHeader className="mb-4 p-0">
                    <SheetTitle>Filtrer</SheetTitle>
                    <SheetDescription className="sr-only">Catégorie et prix</SheetDescription>
                  </SheetHeader>
                  {filters}
                </SheetContent>
              </Sheet>
              <select
                aria-label="Trier par"
                value={sortId}
                onChange={(e) => update({ tri: e.target.value === "selection" ? "" : e.target.value })}
                className="h-10 min-w-0 flex-1 rounded border border-[#B9A896] bg-white px-2 text-sm lg:ml-auto lg:flex-none"
              >
                {Object.entries(sorts).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
          </div>

          {sorted.length === 0 ? (
            <div className="rounded bg-white p-10 text-center">
              <p className="mb-5 font-medium">Aucun produit ne correspond.</p>
              <Link href="/shop" className="inline-block rounded bg-[#572D15] px-6 py-3 text-sm font-semibold text-white">
                Voir tous les produits
              </Link>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
              {sorted.slice(0, limit).map((product) => (
                <li key={product.id} className="flex"><ProductCard product={product} className="w-full" /></li>
              ))}
            </ul>
          )}
          {sorted.length > limit && (
            <button
              type="button"
              onClick={() => setLimit(limit + PAGE_SIZE)}
              className="mx-auto mt-6 block rounded border border-[#572D15] bg-white px-8 py-3 text-sm font-semibold hover:bg-[#F5F1EA]"
            >
              Afficher plus de produits
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

interface FiltersProps {
  choices: Category[]
  selected: string
  min: number | null
  max: number | null
  onChange: (changes: Record<string, string>) => void
}

function Filters({ choices, selected, min, max, onChange }: FiltersProps) {
  const submitPrices = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const read = (name: string) => String(form.get(name) ?? "").replace(/\D/g, "")
    onChange({ min: read("min"), max: read("max") })
  }
  const inputClass = "h-10 w-full min-w-0 rounded border border-[#B9A896] px-2 text-base"

  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-2 font-semibold">Catégorie</h2>
        <ul>
          {choices.map(({ id, name }) => (
            <li key={id}>
              <button
                type="button"
                aria-pressed={id === selected}
                onClick={() => onChange({ category: id })}
                className={`w-full rounded px-2 py-2.5 text-left text-sm lg:py-2 ${
                  id === selected ? "bg-[#F6E3AE] font-semibold" : "hover:bg-[#F5F1EA]"
                }`}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={submitPrices}>
        <h2 className="mb-2 font-semibold">Prix (FCFA)</h2>
        <div className="flex items-center gap-2">
          <input name="min" inputMode="numeric" defaultValue={min ?? ""} placeholder="Min" aria-label="Prix minimum" className={inputClass} />
          <span aria-hidden="true">-</span>
          <input name="max" inputMode="numeric" defaultValue={max ?? ""} placeholder="Max" aria-label="Prix maximum" className={inputClass} />
        </div>
        <button type="submit" className="mt-3 w-full rounded bg-[#572D15] py-2.5 text-sm font-semibold text-white hover:bg-[#2B160C]">
          Appliquer
        </button>
      </form>
    </div>
  )
}
