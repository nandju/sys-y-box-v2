import type { InputHTMLAttributes, ReactNode } from "react"
import { inputClass } from "@/components/admin/styles"

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
}

export function Field({ label, hint, ...input }: FieldProps) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input className={inputClass} {...input} />
      {hint && <span className="mt-1 block font-normal text-[#6B5648]">{hint}</span>}
    </label>
  )
}

export function TextArea({ label, name, defaultValue, rows = 3, maxLength }: { label: string; name: string; defaultValue?: string; rows?: number; maxLength?: number }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <textarea name={name} defaultValue={defaultValue} rows={rows} maxLength={maxLength} className={inputClass} />
    </label>
  )
}

export function Select({ label, name, defaultValue, children }: { label: string; name: string; defaultValue?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <select name={name} defaultValue={defaultValue} className={inputClass}>{children}</select>
    </label>
  )
}

export function Checkbox({ label, name, defaultChecked }: { label: string; name: string; defaultChecked: boolean }) {
  return (
    <label className="flex items-center gap-3 text-sm font-medium">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-5 w-5 accent-[#572D15]" />
      {label}
    </label>
  )
}
