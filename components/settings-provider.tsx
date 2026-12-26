"use client"

import { createContext, useContext, type ReactNode } from "react"
import { defaultSettings, type SiteSettings } from "@/lib/settings"

const SettingsContext = createContext<SiteSettings>(defaultSettings)

export function SettingsProvider({ settings, children }: { settings: SiteSettings; children: ReactNode }) {
  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>
}

export const useSettings = () => useContext(SettingsContext)
