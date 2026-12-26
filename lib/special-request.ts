/** Questions de la bulle "Commande spéciale". Partagées entre l'affichage et le contrôle serveur. */
export type QuestionId = "pour_qui" | "occasion" | "budget" | "style" | "delai"

export interface Question {
  id: QuestionId
  number: string
  label: string
  options: string[]
}

export const QUESTIONS: Question[] = [
  {
    id: "pour_qui",
    number: "01",
    label: "Pour qui ?",
    options: [
      "Mon/ma partenaire",
      "Un(e) ami(e)",
      "Un membre de ma famille",
      "Un(e) collègue",
    ],
  },
  {
    id: "occasion",
    number: "02",
    label: "Pour quelle occasion ?",
    options: [
      "Anniversaire",
      "Amour",
      "Naissance",
      "Remerciement",
      "Sans occasion particulière",
    ],
  },
  {
    id: "budget",
    number: "03",
    label: "Quel budget ?",
    options: [
      "20 000 – 30 000 FCFA",
      "30 000 – 50 000 FCFA",
      "50 000 – 70 000 FCFA",
      "70 000 – 100 000 FCFA",
      "100 000 FCFA et plus",
    ],
  },
  {
    id: "style",
    number: "04",
    label: "Quel style ?",
    options: ["Élégant & sobre", "Gourmand", "Cocooning", "Romantique", "Fun & coloré"],
  },
  {
    id: "delai",
    number: "05",
    label: "Pour quand ?",
    options: [
      "Cette semaine",
      "Dans 2 à 3 semaines",
      "Le mois prochain",
      "Je regarde simplement",
    ],
  },
]
