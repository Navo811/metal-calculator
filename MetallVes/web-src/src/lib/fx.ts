import { create } from "zustand";
import { currencyById } from "@/lib/metal";

// Real rates from https://open.er-api.com/v6/latest/RUB on 2026-12-23 (1 RUB = X currency)
export const FX_API_URL = "https://open.er-api.com/v6/latest/RUB";
export const FALLBACK_FX_DATE = "2026-12-23";
export const FALLBACK_FX_RATES: Record<string, number> = {
  RUB: 1,
  BYN: 0.036557,
  KZT: 5.611998,
  UZS: 145.227113,
  KGS: 1.057568,
  TJS: 0.112147,
  AMD: 4.323135,
  AZN: 0.020568,
  MDL: 0.225845,
  TMT: 0.042304,
  USD: 0.012097,
  EUR: 0.011305,
  CNY: 0.0811,
};

const CACHE_KEY = "metallves-fx-v1";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

type FxCache = {
  date: string;
  fetchedAt: number;
  rates: Record<string, number>;
  live: boolean;
};

function readCache(): FxCache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FxCache;
    if (!parsed || typeof parsed.rates !== "object" || !parsed.rates.RUB) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(entry: FxCache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // ignore storage quota errors
  }
}

type FxState = {
  rates: Record<string, number>;
  date: string;
  live: boolean;
  refresh: () => Promise<void>;
};

const cached = typeof window !== "undefined" ? readCache() : null;

export const useFx = create<FxState>((set) => ({
  rates: cached?.rates ?? FALLBACK_FX_RATES,
  date: cached?.date ?? FALLBACK_FX_DATE,
  live: cached?.live ?? false,
  refresh: async () => {
    const existing = readCache();
    if (existing && Date.now() - existing.fetchedAt < CACHE_TTL_MS) {
      set({ rates: existing.rates, date: existing.date, live: existing.live });
      return;
    }
    try {
      const res = await fetch(FX_API_URL);
      if (!res.ok) return;
      const data = (await res.json()) as {
        result?: string;
        time_last_update_utc?: string;
        rates?: Record<string, number>;
      };
      if (data?.result !== "success" || !data.rates?.USD) return;
      const nextRates: Record<string, number> = { ...FALLBACK_FX_RATES };
      for (const k of Object.keys(FALLBACK_FX_RATES)) {
        const v = data.rates[k];
        if (typeof v === "number" && Number.isFinite(v) && v > 0) nextRates[k] = v;
      }
      nextRates.RUB = 1;
      const parsedDate = data.time_last_update_utc
        ? new Date(data.time_last_update_utc)
        : new Date();
      const isoDate = Number.isNaN(parsedDate.getTime())
        ? FALLBACK_FX_DATE
        : parsedDate.toISOString().slice(0, 10);
      const entry: FxCache = { date: isoDate, fetchedAt: Date.now(), rates: nextRates, live: true };
      writeCache(entry);
      set({ rates: nextRates, date: isoDate, live: true });
    } catch {
      // keep cached or fallback rates
    }
  },
}));

export function fromRub(rub: number, currencyId: string, rates: Record<string, number>): number {
  const r = rates[currencyId] ?? FALLBACK_FX_RATES[currencyId] ?? 1;
  return rub * r;
}

export function toRub(amount: number, currencyId: string, rates: Record<string, number>): number {
  const r = rates[currencyId] ?? FALLBACK_FX_RATES[currencyId] ?? 1;
  return r > 0 ? amount / r : amount;
}

export function moneyFromRub(rub: number, currencyId: string, rates: Record<string, number>): string {
  const amount = fromRub(rub, currencyId, rates);
  const symbol = currencyById(currencyId).symbol;
  const abs = Math.abs(amount);
  const digits = currencyId === "RUB" || abs >= 100 ? 0 : 2;
  const formatted = amount.toLocaleString("ru-RU", { maximumFractionDigits: digits });
  return `${formatted} ${symbol}`;
}

export function formatFxDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  if (y && m && d) return `${d}.${m}.${y}`;
  return isoDate;
}
