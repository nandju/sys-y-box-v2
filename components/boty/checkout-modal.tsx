"use client"

import { useEffect, useState, type FormEvent } from "react"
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
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)

  // Un identifiant par panier : cliquer deux fois ne crée pas deux commandes.
  useEffect(() => {
    if (isOpen) setRequestId(createUuid())
  }, [isOpen, items])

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
          items: items.map(({ id, size, quantity }) => ({ id, size, quantity })),
        }),
      })
      const result = await response.json().catch(() => null)

      if (!response.ok || !result?.orderNumber) {
        setError(result?.error ?? "Une erreur est survenue. Veuillez réessayer.")
        return
      }

      setConfirmation(result)
      setForm(emptyForm)
      clearCart()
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
                  {item.name}, {item.size} (x{item.quantity})
                </span>
                <span className="whitespace-nowrap">{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="flex justify-between font-medium text-[#572D15] pt-2 border-t border-[#C8982C]">
              <span>Total</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
          </div>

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
