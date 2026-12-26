"use client"

import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { ShoppingBag } from "lucide-react"
import { useCart } from "./cart-context"
import { ProductBadge, ProductPrice } from "./product-price"
import { useCatalog } from "@/components/catalog-provider"

export function ProductGrid() {
  const { products, categories: allCategories } = useCatalog()
  const categories = allCategories.filter((c) => products.some((p) => p.categoryId === c.id))
  const [chosenCategory, setSelectedCategory] = useState("")
  const selectedCategory = categories.some((c) => c.id === chosenCategory) ? chosenCategory : categories[0]?.id
  const [isVisible, setIsVisible] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [headerVisible, setHeaderVisible] = useState(false)
  const gridRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLDivElement>(null)
  const { addItem } = useCart()

  const filteredProducts = products.filter((p) => p.categoryId === selectedCategory).slice(0, 8)

  const handleCategoryChange = (category: string) => {
    if (category !== selectedCategory) {
      setIsTransitioning(true)
      setTimeout(() => {
        setSelectedCategory(category)
        setTimeout(() => {
          setIsTransitioning(false)
        }, 50)
      }, 300)
    }
  }

  useEffect(() => {
    const gridObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.1 }
    )

    const headerObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHeaderVisible(true)
        }
      },
      { threshold: 0.1 }
    )

    if (gridRef.current) {
      gridObserver.observe(gridRef.current)
    }

    if (headerRef.current) {
      headerObserver.observe(headerRef.current)
    }

    return () => {
      if (gridRef.current) {
        gridObserver.unobserve(gridRef.current)
      }
      if (headerRef.current) {
        headerObserver.unobserve(headerRef.current)
      }
    }
  }, [])

  return (
    <section className="py-12 sm:py-16 lg:py-24 bg-card">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div ref={headerRef} className="text-center mb-10 sm:mb-12 lg:mb-16">
          <span className={`text-xs sm:text-sm tracking-[0.2em] sm:tracking-[0.3em] uppercase text-primary mb-3 sm:mb-4 block ${headerVisible ? 'animate-blur-in opacity-0' : 'opacity-0'}`} style={headerVisible ? { animationDelay: '0.2s', animationFillMode: 'forwards' } : {}}>
            Notre collection
          </span>
          <h2 className={`font-serif leading-tight text-foreground mb-3 sm:mb-4 text-balance text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl ${headerVisible ? 'animate-blur-in opacity-0' : 'opacity-0'}`} style={headerVisible ? { animationDelay: '0.4s', animationFillMode: 'forwards' } : {}}>
            Des expériences uniques
          </h2>
          <p className={`text-sm sm:text-base lg:text-lg text-muted-foreground max-w-md mx-auto ${headerVisible ? 'animate-blur-in opacity-0' : 'opacity-0'}`} style={headerVisible ? { animationDelay: '0.6s', animationFillMode: 'forwards' } : {}}>
            Des offres imaginées avec soin pour vos plus beaux moments
          </p>
        </div>

        {/* Segmented Control */}
        <div className="flex justify-center mb-8 sm:mb-10 lg:mb-12 px-2">
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-[#FCF8EF] p-1">
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => handleCategoryChange(category.id)}
                aria-pressed={selectedCategory === category.id}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium transition-colors duration-300 sm:px-6 sm:py-2.5 sm:text-sm ${
                  selectedCategory === category.id
                    ? "bg-[#572D15] text-[#FCF8EF]"
                    : "text-[#2B160C] hover:text-[#572D15]"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div 
          ref={gridRef}
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
        >
          {filteredProducts.map((product, index) => (
            <Link
              key={`${selectedCategory}-${product.id}`}
              href={`/product/${product.id}`}
              className={`group transition-all duration-500 ease-out ${
                isVisible && !isTransitioning ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
              }`}
              style={{ transitionDelay: isTransitioning ? '0ms' : `${index * 80}ms` }}
            >
              <div className="bg-[#FCF8EF] rounded-2xl sm:rounded-3xl overflow-hidden boty-shadow boty-transition group-hover:scale-[1.02]">
                {/* Image */}
                <div className="relative aspect-square bg-muted overflow-hidden">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    className="object-cover boty-transition group-hover:scale-105"
                  />
                  {/* Badge */}
                  <ProductBadge product={product} className="left-2 top-2 px-2 py-0.5 text-[10px] sm:left-4 sm:top-4 sm:px-3 sm:py-1 sm:text-xs" />
                  {/* Quick add button */}
                  {!product.soldOut && <button
                    type="button"
                    className="absolute bottom-2 sm:bottom-4 right-2 sm:right-4 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#FCF8EF]/90 backdrop-blur-sm flex items-center justify-center opacity-100 sm:opacity-0 translate-y-0 sm:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 boty-transition boty-shadow"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      addItem(product)
                    }}
                    aria-label="Ajouter au panier"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#572D15]" />
                  </button>}
                </div>

                {/* Info */}
                <div className="p-3 sm:p-4 lg:p-5">
                  <h3 className="font-serif text-sm sm:text-base lg:text-lg text-[#572D15] mb-1 line-clamp-1">{product.name}</h3>
                  <p className="text-xs sm:text-sm text-[#2B160C] mb-2 sm:mb-3 line-clamp-2">{product.description}</p>
                  <ProductPrice product={product} className="text-sm sm:text-base" />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* View All Button */}
        <div className="text-center mt-8 sm:mt-10 lg:mt-12">
          <Link
            href="/shop"
            className="inline-flex items-center justify-center gap-2 bg-transparent border border-[#C8982C] text-[#572D15] px-6 sm:px-8 py-3 sm:py-4 rounded-full text-xs sm:text-sm tracking-wide boty-transition hover:bg-[#EABC3D]/10"
          >
            Voir toutes nos offres
          </Link>
        </div>
      </div>
    </section>
  )
}