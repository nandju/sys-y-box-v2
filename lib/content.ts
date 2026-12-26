/** Textes du site modifiables dans /admin/contenu/textes, avec leur valeur d'origine. */

interface TextField {
  label: string
  value: string
  max: number
  multiline?: boolean
  /** Peut être vidé pour ne rien afficher. */
  optional?: boolean
}

const field = (label: string, value: string, max: number, options: Partial<TextField> = {}): TextField => ({
  label,
  value,
  max,
  ...options,
})

export const contentGroups = {
  "En-tête et pied de page": {
    announcement: field("Bandeau tout en haut", "Commandez sans créer de compte, on vous rappelle", 120, { optional: true }),
    footer_text: field(
      "Présentation en bas de page",
      "Nous imaginons des événements élégants, chaleureux et inoubliables, pensés pour vous.",
      300,
      { multiline: true, optional: true },
    ),
  },
  Coordonnées: {
    phone: field("Téléphone", "", 40, { optional: true }),
    address: field("Adresse", "", 200, { optional: true }),
    hours: field("Horaires", "", 200, { multiline: true, optional: true }),
  },
  Commande: {
    delivery_label: field("Livraison, affichée dans le panier", "Offerte", 40, { optional: true }),
    checkout_text: field(
      "Texte au-dessus du formulaire",
      "Laissez vos coordonnées, nous vous contacterons pour la livraison.",
      200,
    ),
    order_success: field(
      "Message après une commande",
      "Merci pour votre confiance. Nous vous appellerons pour confirmer la livraison.",
      200,
    ),
    product_note: field("Note sur les fiches produit", "Nous vous appelons pour confirmer chaque commande.", 200, {
      optional: true,
    }),
  },
  "Comment ça marche": {
    step1_title: field("Étape 1, titre", "Choisissez", 40),
    step1_text: field("Étape 1, texte", "Ajoutez vos box au panier, sans créer de compte", 120),
    step2_title: field("Étape 2, titre", "On vous rappelle", 40),
    step2_text: field("Étape 2, texte", "Nous confirmons la commande et la livraison", 120),
    step3_title: field("Étape 3, titre", "Offrez", 40),
    step3_text: field("Étape 3, texte", "Un cadeau personnalisé, prêt à émouvoir", 120),
  },
  "Présentation sur l'accueil": {
    story_title: field("Titre", "L’art de créer des souvenirs", 80),
    story_text: field(
      "Texte",
      "Chaque événement mérite d’être unique. Nous composons chaque box avec soin, pour les particuliers comme pour les entreprises.",
      600,
      { multiline: true },
    ),
    story_button: field("Bouton WhatsApp", "Parler de votre événement", 40),
  },
  "Commande spéciale": {
    special_question: field("Message, première ligne", "Vous avez une commande spéciale en tête ?", 80),
    special_text: field("Message, deuxième ligne", "Cliquez ici pour créer le cadeau parfait !", 100),
    special_button: field("Bouton", "Commande spéciale", 30),
  },
  "Google et partages": {
    seo_title: field("Titre du site", "Sys’y Box Events — Vos événements, notre passion", 70),
    seo_description: field(
      "Description du site",
      "Découvrez Sys’y Box Events, votre partenaire pour créer des événements inoubliables.",
      160,
      { multiline: true },
    ),
  },
} as const satisfies Record<string, Record<string, TextField>>

type Groups = typeof contentGroups
type KeysOf<T> = T extends unknown ? keyof T : never
export type ContentKey = KeysOf<Groups[keyof Groups]> & string
export type SiteContent = Record<ContentKey, string>

export const contentFields = Object.values(contentGroups).flatMap((group) =>
  Object.entries(group as Record<string, TextField>).map(([key, value]) => ({ ...value, key: key as ContentKey })),
)

export const defaultContent = Object.fromEntries(contentFields.map(({ key, value }) => [key, value])) as SiteContent

/** Complète les textes enregistrés avec les valeurs d'origine. */
export function mergeContent(saved: unknown): SiteContent {
  const values = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>
  const content = { ...defaultContent }
  for (const { key, optional } of contentFields) {
    const value = values[key]
    if (typeof value === "string" && (value || optional)) content[key] = value
  }
  return content
}

export interface HomeBanner {
  id: string
  title: string
  text: string
  image: string
  href: string
  button: string
}

export interface Review {
  id: string
  name: string
  detail: string
  message: string
  rating: number | null
}

export interface PageLink {
  slug: string
  title: string
}
