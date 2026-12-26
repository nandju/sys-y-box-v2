"use client"

import { useActionState } from "react"
import { login } from "@/app/admin/actions"
import { buttonClass, inputClass } from "@/components/admin/styles"

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {})

  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm font-medium">
        E-mail
        <input name="email" type="email" required autoComplete="username" className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        Mot de passe
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </label>
      {state.error && <p role="alert" className="text-sm text-[#AA2D25]">{state.error}</p>}
      <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  )
}
