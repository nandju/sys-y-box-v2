"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, MessageCircle } from "lucide-react"
import { useCart } from "./cart-context"
import { useSettings } from "@/components/settings-provider"
import { whatsappLink } from "@/lib/settings"
import { createUuid, formatPrice } from "@/lib/utils"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

const emptyForm = { name: "", phone: "", address: "", notes: "", website: "" }

interface AppliedCode {
  code: string
  discount: number
}

interface Confirmation {
  orderNumber: string
  total: number
}

export function CheckoutModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { items, subtotal, clearCart, setIsOpen } = useCart()
  const { whatsappNumber } = useSettings()
  const [form, setForm] = useState(emptyForm)
  const [requestId, setRequestId] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()
  const [codeInput, setCodeInput] = useState("")
  const [codeError, setCodeError] = useState("")
  const [applied, setApplied] = useState<AppliedCode | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)

  const cartSignature = items.map((item) => `${item.key}x${item.quantity}`).join(",")

  // Un identifiant par panier : cliquer deux fois ne crée pas deux commandes.
  useEffect(() => {
    if (isOpen) setRequestId(createUuid())
  }, [isOpen, cartSignature])

  // La réduction dépend du panier et des prix : on la redemande s'ils changent.
  useEffect(() => setApplied(null), [cartSignature, subtotal])

  const lines = items.map(({ id, size, quantity }) => ({ id, size, quantity }))
  const total = subtotal - (applied?.discount ?? 0)

  const applyCode = async () => {
    if (!codeInput.trim() || isChecking) return
    setIsChecking(true)
    setCodeError("")
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: lines, promoCode: codeInput }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok || typeof result?.discount !== "number") {
        setCodeError(result?.error ?? "Vérification impossible. Réessayez.")
        return
      }
      setApplied({ code: result.promoCode, discount: result.discount })
      setCodeInput("")
    } catch {
      setCodeError("Connexion impossible. Vérifiez votre réseau puis réessayez.")
    } finally {
      setIsChecking(false)
    }
  }

  const setField = (field: keyof typeof emptyForm) => (e: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleClose = () => {
    if (isSubmitting) return
    onClose()
    setError("")
    if (confirmation) {
      setConfirmation(null)
      setIsOpen(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setError("")

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          requestId,
          items: lines,
          promoCode: applied?.code ?? "",
          expectedTotal: total,
        }),
      })
      const result = await response.json().catch(() => null)

      if (!response.ok || !result?.orderNumber) {
        setError(result?.error ?? "Une erreur est survenue. Veuillez réessayer.")
        // Prix, stock ou code modifiés entre-temps : on recharge le catalogue.
        if (response.status === 409) {
          setApplied(null)
          router.refresh()
        }
        return
      }

      setConfirmation(result)
      setForm(emptyForm)
      setApplied(null)
      clearCart()
      router.refresh()
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau puis réessayez.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (items.length === 0 && !confirmation) return null

  if (confirmation) {
    const whatsapp = whatsappLink(
      whatsappNumber,
      `Bonjour, je viens de passer la commande ${confirmation.orderNumber} sur votre site.`,
    )
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
        <DialogContent className="sm:max-w-[440px] text-center">
          <DialogHeader className="items-center sm:text-center">
            <CheckCircle2 className="w-14 h-14 text-[#C8982C]" />
            <DialogTitle className="font-serif text-2xl text-[#572D15]">Commande enregistrée !</DialogTitle>
            <DialogDescription>
              Merci pour votre confiance. Nous vous appellerons pour confirmer la livraison.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-[#FCF8EF] rounded-lg p-4 text-[#572D15]">
            <p className="text-sm">Numéro de commande</p>
            <p className="text-lg font-semibold tracking-wide">{confirmation.orderNumber}</p>
            <p className="text-sm mt-2">Total : {formatPrice(confirmation.total)}</p>
          </div>
          {whatsapp && (
            <Button asChild variant="outline" className="border-[#C8982C] text-[#572D15]">
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4" />
                Écrire sur WhatsApp
              </a>
            </Button>
          )}
          <Button onClick={handleClose} className="bg-[#572D15] text-[#FCF8EF] hover:bg-[#2B160C]">
            Fermer
          </Button>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl text-[#572D15]">Finaliser votre commande</DialogTitle>
          <DialogDescription>
            Laissez vos coordonnées, nous vous contacterons pour la livraison.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-[#FCF8EF] p-4 rounded-lg space-y-2">
            <h3 className="font-medium text-[#572D15]">Récapitulatif de commande</h3>
            {items.map((item) => (
              <div key={item.key} className="flex justify-between gap-4 text-sm">
                <span>
                  {item.product.name}, {item.size} (x{item.quantity})
                </span>
                <span className="whitespace-nowrap">{formatPrice(item.product.currentPrice * item.quantity)}</span>
              </div>
            ))}
            {applied && (
              <div className="flex justify-between gap-4 text-sm text-[#AA2D25]">
                <span>
                  Code {applied.code}{" "}
                  <button type="button" onClick={() => setApplied(null)} className="underline">
                    retirer
                  </button>
                </span>
                <span className="whitespace-nowrap">- {formatPrice(applied.discount)}</span>
              </div>
            )}
            <div className="flex justify-between font-medium text-[#572D15] pt-2 border-t border-[#C8982C]">
              <span>Total</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>

          {!applied && (
            <div>
              <Label htmlFor="promo" className="text-[#572D15]">Code promo</Label>
              <div className="mt-1 flex gap-2">
                <Input
                  id="promo"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      void applyCode()
                    }
                  }}
                  maxLength={30}
                  autoComplete="off"
                  placeholder="Facultatif"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={applyCode}
                  disabled={isChecking || !codeInput.trim()}
                  className="border-[#C8982C] text-[#572D15]"
                >
                  {isChecking ? "…" : "Appliquer"}
                </Button>
              </div>
              {codeError && <p role="alert" className="mt-1 text-sm text-[#AA2D25]">{codeError}</p>}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <Label htmlFor="name" className="text-[#572D15]">Nom complet *</Label>
              <Input
                id="name"
                value={form.name}
                onChange={setField("name")}
                required
                maxLength={120}
                autoComplete="name"
                placeholder="Votre nom"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="phone" className="text-[#572D15]">Téléphone *</Label>
              <Input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={setField("phone")}
                required
                maxLength={40}
                autoComplete="tel"
                placeholder="07 XX XX XX XX"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="address" className="text-[#572D15]">Adresse de livraison *</Label>
              <Input
                id="address"
                value={form.address}
                onChange={setField("address")}
                required
                maxLength={300}
                autoComplete="street-address"
                placeholder="Commune, quartier, point de repère"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="notes" className="text-[#572D15]">Notes supplémentaires</Label>
              <Textarea
                id="notes"
                value={form.notes}
                onChange={setField("notes")}
                maxLength={1000}
                placeholder="Date de livraison souhaitée, message à inscrire, etc."
                className="mt-1"
              />
            </div>
          </div>

          {/* Piège à robots, invisible pour les clients */}
          <input
            type="text"
            name="website"
            value={form.website}
            onChange={setField("website")}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />

          {error && (
            <p role="alert" className="text-sm text-[#AA2D25]">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1 border-[#C8982C] text-[#572D15]"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-[#572D15] text-[#FCF8EF] hover:bg-[#2B160C]"
            >
              {isSubmitting ? "Envoi en cours…" : "Confirmer la commande"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
