import { PromoPopup } from "@/components/promo-popup/promo-popup"
import { HomeView } from "@/components/shop/home-view"
import SpecialOrderBubble from "@/components/special-order-bubble/SpecialOrderBubble"

export default function HomePage() {
  return (
    <main>
      <PromoPopup />
      <HomeView />
      <SpecialOrderBubble />
    </main>
  )
}
