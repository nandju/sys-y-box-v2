import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/admin/login-form"
import { getAdmin } from "@/lib/admin/auth"

export const metadata: Metadata = { title: "Connexion — Sys’y Box Events", robots: { index: false, follow: false } }

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin")

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#572D15] p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl p-8 text-[#2B160C]">
        <img src="/images/sysy-box-logo.jpeg" alt="Sys’y Box Events" className="h-20 mx-auto mb-4" />
        <h1 className="text-xl font-semibold text-center mb-6">Tableau de bord</h1>
        <LoginForm />
      </div>
    </main>
  )
}
