"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_SITE_SETTINGS,
  fetchSiteSettingsMap,
} from "@/lib/supabase";
import type { SiteSettingsMap } from "@/types";

interface SiteSettingsContextValue {
  settings: SiteSettingsMap;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | null>(
  null
);

/**
 * Runs in the client, but is *seeded* by the (async) root layout: the layout
 * calls the cached `getSiteSettingsMap()` server-side and passes the result in,
 * so first paint already has the real settings and the provider never needs to
 * fetch over the anon key. `initialSettings` is optional — when omitted (e.g.
 * pre-render mismatch) it falls back to a single client fetch.
 */
export function SiteSettingsProvider({
  children,
  initialSettings,
}: {
  children: ReactNode;
  initialSettings?: SiteSettingsMap;
}) {
  const [settings, setSettings] = useState<SiteSettingsMap>(
    initialSettings ?? DEFAULT_SITE_SETTINGS
  );

  useEffect(() => {
    if (initialSettings !== undefined) return;
    let ignore = false;
    (async () => {
      const data = await fetchSiteSettingsMap();
      if (!ignore) setSettings(data);
    })();
    return () => {
      ignore = true;
    };
  }, [initialSettings]);

  const value = useMemo(() => ({ settings }), [settings]);

  return (
    <SiteSettingsContext.Provider value={value}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings(): SiteSettingsMap {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) {
    return DEFAULT_SITE_SETTINGS;
  }
  return ctx.settings;
}
