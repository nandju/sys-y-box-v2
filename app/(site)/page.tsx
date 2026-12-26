import { Header } from "@/components/boty/header"
import { Hero } from "@/components/boty/hero"
import { TrustBadges } from "@/components/boty/trust-badges"
import { FeatureSection } from "@/components/boty/feature-section"
import { ProductGrid } from "@/components/boty/product-grid"
import { Testimonials } from "@/components/boty/testimonials"
import { CTABanner } from "@/components/boty/cta-banner"
import { ContactBanner } from "@/components/boty/contact-banner"
import { Footer } from "@/components/boty/footer"
import SpecialOrderBubble from "@/components/special-order-bubble/SpecialOrderBubble"
import { FlashDeals } from "@/components/daily-deals/flash-deals"
import { PromoPopup } from "@/components/promo-popup/promo-popup"

export default function HomePage() {
  return (
    <main>
      <PromoPopup />
      <Header />
      <Hero />
      <TrustBadges />
      <FlashDeals />
      <ProductGrid />
      <FeatureSection />
      <Testimonials />
      <CTABanner />
      <ContactBanner />
      <Footer />
      <SpecialOrderBubble />
    </main>
  )
}
