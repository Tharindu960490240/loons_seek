'use client';
import { useEffect, useState } from 'react';
import { api } from './api';

/** Switches the server reports at /api/meta/config. Defaults match the current launch setup. */
export type SiteConfig = {
  digestMode: 'scheduled' | 'daily';
  maxCvMb: number;
  alertChannels: ('EMAIL' | 'SMS' | 'WHATSAPP')[];
  /** Paid featured listings. Off while posting is free for everyone. */
  featured: boolean;
};

const DEFAULTS: SiteConfig = { digestMode: 'scheduled', maxCvMb: 4, alertChannels: ['EMAIL'], featured: false };
let cached: Promise<SiteConfig> | null = null;

/** Loads the config once per page load and shares it between components. */
export function useSiteConfig() {
  const [config, setConfig] = useState<SiteConfig>(DEFAULTS);
  useEffect(() => {
    cached ??= api<Partial<SiteConfig>>('/meta/config').then((c) => ({ ...DEFAULTS, ...c })).catch(() => { cached = null; return DEFAULTS; });
    let alive = true;
    cached.then((c) => alive && setConfig(c));
    return () => { alive = false; };
  }, []);
  return config;
}
