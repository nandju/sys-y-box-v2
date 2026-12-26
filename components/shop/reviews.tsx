import { Star } from "lucide-react"
import type { Review } from "@/lib/content"

/** Avis saisis dans le tableau de bord. Rien ne s'affiche tant qu'il n'y en a pas. */
export function Reviews({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return null
  return (
    <section aria-label="Avis de nos clients" className="overflow-hidden rounded bg-white">
      <h2 className="bg-[#F6E3AE] px-3 py-2.5 text-base font-semibold sm:px-4 sm:text-lg">Avis de nos clients</h2>
      <ul className="flex snap-x gap-3 overflow-x-auto p-3 sm:p-4">
        {reviews.map((review) => (
          <li
            key={review.id}
            className="flex w-[80%] shrink-0 snap-start flex-col gap-3 rounded border border-[#EFE8DE] p-4 sm:w-80"
          >
            {review.rating && (
              <p className="flex" role="img" aria-label={`${review.rating} sur 5`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${star <= review.rating! ? "fill-[#EABC3D] text-[#C8982C]" : "text-[#CFC3B4]"}`}
                  />
                ))}
              </p>
            )}
            <p className="whitespace-pre-line break-words text-sm leading-relaxed">{review.message}</p>
            <p className="mt-auto text-sm">
              <span className="font-semibold">{review.name}</span>
              {review.detail && <span className="block text-[#6B5648]">{review.detail}</span>}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
