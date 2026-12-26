export const orderStatuses = {
  nouvelle: { label: "Nouvelle", className: "bg-[#AA2D25] text-white" },
  confirmee: { label: "Confirmée", className: "bg-[#EABC3D] text-[#2B160C]" },
  preparation: { label: "En préparation", className: "bg-[#F6E3AE] text-[#572D15]" },
  livraison: { label: "En livraison", className: "bg-[#CFE3F1] text-[#1F4B69]" },
  livree: { label: "Livrée", className: "bg-[#D3EBD6] text-[#1F5A2A]" },
  annulee: { label: "Annulée", className: "bg-[#E7E2DE] text-[#5F544C]" },
} as const

export const requestStatuses = {
  nouvelle: orderStatuses.nouvelle,
  contactee: { label: "Contactée", className: "bg-[#EABC3D] text-[#2B160C]" },
  terminee: { label: "Terminée", className: "bg-[#D3EBD6] text-[#1F5A2A]" },
  annulee: orderStatuses.annulee,
} as const

export type OrderStatus = keyof typeof orderStatuses
export type RequestStatus = keyof typeof requestStatuses

export const isOrderStatus = (value: unknown): value is OrderStatus =>
  typeof value === "string" && Object.hasOwn(orderStatuses, value)
export const isRequestStatus = (value: unknown): value is RequestStatus =>
  typeof value === "string" && Object.hasOwn(requestStatuses, value)
