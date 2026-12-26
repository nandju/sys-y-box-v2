import type { CSSProperties } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import type { Category } from "@/lib/catalog"
import { categoryUrl } from "@/lib/search"

interface Props {
  categories: Category[]
  imageOf: (categoryId: string) => string
}

/**
 * Téléphone : petites vignettes qui défilent.
 * Ordinateur : grandes cartes qui remplissent toute la largeur, quel que soit leur nombre
 * (une ligne jusqu'à 4 catégories, puis deux lignes).
 */
export function CategoryTiles({ categories, imageOf }: Props) {
  const count = categories.length
  const columns = count <= 4 ? count : Math.min(5, Math.ceil(count / 2))

  return (
    <ul
      style={{ "--columns": columns } as CSSProperties}
      className="flex gap-3 overflow-x-auto rounded bg-white p-3 sm:gap-6 sm:p-4 lg:flex-wrap lg:gap-4 lg:overflow-visible lg:bg-transparent lg:p-0"
    >
      {categories.map(({ id, name }) => (
        <li key={id} className="w-24 shrink-0 sm:w-32 lg:w-auto lg:grow lg:basis-[calc(100%/var(--columns)-1rem)]">
          <Link
            href={categoryUrl(id)}
            className="group block text-center lg:flex lg:h-52 lg:overflow-hidden lg:rounded lg:bg-white lg:text-left lg:transition-shadow lg:hover:shadow-lg"
          >
            <span className="relative block aspect-square overflow-hidden rounded bg-[#F5F1EA] lg:order-last lg:aspect-auto lg:w-1/2 lg:rounded-none">
              <Image
                src={imageOf(id)}
                alt=""
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </span>
            <span className="mt-2 block text-xs font-medium sm:text-sm lg:mt-0 lg:flex lg:w-1/2 lg:flex-col lg:justify-center lg:gap-3 lg:p-6 lg:text-xl lg:font-semibold lg:leading-tight">
              {name}
              <span className="hidden items-center gap-1 text-sm font-medium text-[#8A5A12] group-hover:underline lg:flex">
                Découvrir <ChevronRight className="h-4 w-4" />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
