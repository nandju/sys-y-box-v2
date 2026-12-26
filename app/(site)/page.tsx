import { PromoPopup } from "@/components/promo-popup/promo-popup"
import { HomeView } from "@/components/shop/home-view"
import SpecialOrderBubble from "@/components/special-order-bubble/SpecialOrderBubble"
import { getHomeContent } from "@/lib/get-content"

export default async function HomePage() {
  const { banners, reviews } = await getHomeContent()

  return (
    <main>
      <PromoPopup />
      <HomeView customBanners={banners} reviews={reviews} />
      <SpecialOrderBubble />
    </main>
  )
}
