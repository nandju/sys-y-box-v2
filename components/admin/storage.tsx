import Link from "next/link"
import { AlertTriangle } from "lucide-react"
import { formatSize, type Gauge } from "@/lib/admin/usage"

const colors = { ok: "bg-[#3E8E4E]", warning: "bg-[#D98A1C]", critical: "bg-[#AA2D25]" }

const formatPercent = (percent: number) => (percent > 0 && percent < 1 ? "moins de 1 %" : `${Math.floor(percent)} %`)

/** Alerte en haut de chaque page du tableau de bord, à partir de 70 %. */
export function StorageAlert({ gauges }: { gauges: Gauge[] }) {
  const worst = gauges.filter(({ level }) => level !== "ok").sort((a, b) => b.percent - a.percent)[0]
  if (!worst) return null
  const isCritical = worst.level === "critical"
  return (
    <Link
      href="/admin/reglages#espace"
      role="alert"
      className={`mb-5 flex items-center gap-3 rounded-lg border p-4 text-sm ${
        isCritical ? "border-[#AA2D25] bg-[#AA2D25] text-white" : "border-[#D98A1C] bg-[#FDF1DC]"
      }`}
    >
      <AlertTriangle className="h-5 w-5 shrink-0" />
      <span>
        <strong>
          {worst.label} : {formatPercent(worst.percent)} de l’espace Supabase utilisé.
        </strong>{" "}
        {isCritical ? "Libérez de la place ou changez d’abonnement maintenant." : "Pensez à libérer de la place."}
      </span>
    </Link>
  )
}

export function StorageGauge({ gauge }: { gauge: Gauge }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-medium">{gauge.label}</span>
        <span className="tabular-nums text-[#6B5648]">
          {formatSize(gauge.used)} sur {formatSize(gauge.limit)} ({formatPercent(gauge.percent)})
        </span>
      </div>
      <div
        role="meter"
        aria-label={gauge.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, Math.round(gauge.percent))}
        className="mt-2 h-3 overflow-hidden rounded-full bg-[#EDE6DC]"
      >
        <div
          className={`h-full rounded-full ${colors[gauge.level]}`}
          style={{ width: `${Math.min(100, Math.max(1, gauge.percent))}%` }}
        />
      </div>
    </div>
  )
}
