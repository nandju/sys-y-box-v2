"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useSettings } from "@/components/settings-provider";
import { whatsappLink } from "@/lib/settings";
import { createUuid } from "@/lib/utils";
import { QUESTIONS, type QuestionId } from "@/lib/special-request";
import styles from "./SpecialOrderBubble.module.css";

/**
 * Bulle "Commande spéciale" — SYS'Y BOX EVENTS
 *  1. Invitation à cliquer
 *  2. Questionnaire (5 questions) puis coordonnées du client
 *  3. Confirmation, une fois la demande enregistrée dans Supabase
 */

type Step = "bubble" | "popup" | "confirmation";

export default function SpecialOrderBubble() {
  const [step, setStep] = useState<Step>("bubble");
  const [openQuestion, setOpenQuestion] = useState<QuestionId | null>("pour_qui");
  const [answers, setAnswers] = useState<Partial<Record<QuestionId, string>>>({});

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [requestId, setRequestId] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const { whatsappNumber } = useSettings();

  const allAnswered = QUESTIONS.every((q) => answers[q.id]);
  const whatsapp = whatsappLink(
    whatsappNumber,
    "Bonjour, je viens d'envoyer une demande de commande spéciale sur votre site."
  );

  function open() {
    setRequestId(createUuid());
    setStep("popup");
  }

  function selectAnswer(id: QuestionId, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    const idx = QUESTIONS.findIndex((q) => q.id === id);
    const next = QUESTIONS[idx + 1];
    setOpenQuestion(next ? next.id : null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!allAnswered || sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/special-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, name, phone, answers, website }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setError(result?.error ?? "Une erreur est survenue. Veuillez réessayer.");
        return;
      }
      setStep("confirmation");
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau puis réessayez.");
    } finally {
      setSending(false);
    }
  }

  function reset() {
    setStep("bubble");
    setOpenQuestion("pour_qui");
    setAnswers({});
    setError("");
  }

  return (
    <div className={styles.wrapper}>
      {/* ÉTAPE 1 — Avatar + bulle de dialogue */}
      {step === "bubble" && (
        <div className={styles.bubbleContainer}>
          <div className={styles.speechBubble}>
            <p>Vous avez une commande spéciale en tête ?</p>
            <p>Cliquez ici pour créer le cadeau parfait !</p>
          </div>
          <div className={styles.avatarRow}>
            <div className={styles.avatarCircle}>
              <Image
                src="/image/avatar/avatar-invitation.png"
                alt="Avatar SYS'Y BOX — invitation à créer une commande spéciale"
                width={110}
                height={110}
                className={styles.avatarImg}
                priority
              />
            </div>
            <button
              type="button"
              className={styles.ctaButton}
              onClick={open}
            >
              🎁 Commande spéciale <span aria-hidden>›</span>
            </button>
          </div>
        </div>
      )}

      {/* ÉTAPE 2 — Popup questionnaire */}
      {step === "popup" && (
        <div className={styles.overlay} role="dialog" aria-modal="true">
          <div className={styles.popupCard}>
            <button
              type="button"
              className={styles.closeButton}
              aria-label="Fermer"
              onClick={() => setStep("bubble")}
            >
              ×
            </button>

            <div className={styles.popupAvatar}>
              <Image
                src="/image/avatar/avatar-popup.png"
                alt="Avatar SYS'Y BOX — questionnaire cadeau parfait"
                width={130}
                height={130}
                className={styles.avatarImg}
              />
            </div>

            <h2 className={styles.popupTitle}>🎁 Trouver le cadeau parfait</h2>
            <p className={styles.popupSubtitle}>
              Quelques questions pour nous aider à imaginer la surprise idéale.
            </p>

            <div className={styles.questionList}>
              {QUESTIONS.map((q) => {
                const isOpen = openQuestion === q.id;
                const answer = answers[q.id];
                return (
                  <div key={q.id} className={styles.questionItem}>
                    <button
                      type="button"
                      className={styles.questionHeader}
                      onClick={() => setOpenQuestion(isOpen ? null : q.id)}
                    >
                      <span className={styles.questionNumber}>{q.number}</span>
                      <span className={styles.questionLabel}>
                        {q.label}
                        {answer && <span className={styles.questionAnswer}>{answer}</span>}
                      </span>
                      <span className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ""}`}>
                        {answer && !isOpen ? "✓" : "›"}
                      </span>
                    </button>

                    {isOpen && (
                      <div className={styles.optionsGrid}>
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            className={`${styles.optionButton} ${
                              answer === opt ? styles.optionButtonSelected : ""
                            }`}
                            onClick={() => selectAnswer(q.id, opt)}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <form onSubmit={submit}>
              <div className={styles.contactFields}>
                <label>
                  Votre nom *
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={120}
                    autoComplete="name"
                    required
                  />
                </label>
                <label>
                  Votre téléphone *
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={40}
                    placeholder="07 XX XX XX XX"
                    autoComplete="tel"
                    required
                  />
                </label>
              </div>

              {/* Piège à robots, invisible pour les clients */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              {error && (
                <p className={styles.errorText} role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className={styles.submitButton}
                disabled={!allAnswered || sending}
              >
                {sending ? "Envoi en cours…" : "Envoyer ma demande"}{" "}
                <span aria-hidden>›</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ÉTAPE 3 — Avatar de validation */}
      {step === "confirmation" && (
        <div className={styles.overlay} role="dialog" aria-modal="true">
          <div className={styles.popupCard}>
            <button
              type="button"
              className={styles.closeButton}
              aria-label="Fermer"
              onClick={reset}
            >
              ×
            </button>

            <div className={styles.popupAvatar}>
              <Image
                src="/image/avatar/avatar-confirmation.png"
                alt="Avatar SYS'Y BOX — commande confirmée"
                width={140}
                height={140}
                className={styles.avatarImg}
              />
            </div>

            <div className={styles.checkCircle}>✓</div>

            <h2 className={styles.popupTitle}>Demande envoyée !</h2>
            <p className={styles.confirmationText}>
              Merci pour votre confiance !
              <br />
              Votre demande a bien été enregistrée.
              <br />
              Nous vous contacterons très bientôt au numéro indiqué.
            </p>
            <p className={styles.signature}>À très vite ! 🤎</p>

            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.whatsappLink}
              >
                Écrire sur WhatsApp
              </a>
            )}
            <button type="button" className={styles.submitButton} onClick={reset}>
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
