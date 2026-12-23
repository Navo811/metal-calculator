import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LenUnit, MassUnit, Material } from "@/lib/metal";
import { stockKey } from "@/lib/metal";

export type StockItem = {
  key: string;
  profileId: string;
  matId: string;
  dims: Record<string, number>;
  kpm: number;
  meters: number;
  kg: number;
  price: number;
  color?: string;
};

export type Move = {
  id: string;
  t: number;
  kind: "in" | "out";
  profileId: string;
  matId: string;
  dims?: Record<string, number>;
  kpm?: number;
  meters: number;
  kg: number;
  price: number;
  note: string;
};

export type Hist = {
  id: string;
  t: number;
  profile: string;
  mat: string;
  mass: number;
  len: number;
  kpm: number;
  price: number;
  profileId?: string;
  matId?: string;
  gradeId?: string;
  gradeName?: string;
  dims?: Record<string, number>;
  system?: "metric" | "imperial";
  mode?: "len" | "mass";
  lenUnit?: LenUnit;
  massUnit?: MassUnit;
  density?: string;
  qty?: number;
  blank?: {
    bar: string;
    barUnit: LenUnit;
    part: string;
    partUnit: LenUnit;
    kerf: string;
    scrap?: string;
    need: string;
  };
};

type Snapshot = {
  custom: Material[];
  inventory: StockItem[];
  moves: Move[];
  history: Hist[];
};

type MetalState = Snapshot & {
  theme: "dark" | "light";
  currency: string;
  profileOrder: string[];
  setTheme: (theme: "dark" | "light") => void;
  setCurrency: (currency: string) => void;
  setProfileOrder: (ids: string[]) => void;
  addCustom: (name: string, dens: number) => void;
  applyStock: (
    pos: Omit<StockItem, "key">,
    kind: "in" | "out",
    note: string,
    when: number,
  ) => string | null;
  updateMove: (id: string, pos: Omit<StockItem, "key"> & { kind: "in" | "out"; note: string; t: number }) => string | null;
  deleteMove: (id: string) => void;
  removePosition: (key: string) => void;
  setStockColor: (key: string, color: string) => void;
  addHistory: (row: Omit<Hist, "id" | "t">) => void;
  clearHistory: () => void;
  replaceAll: (data: Partial<Snapshot>) => void;
};

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function shiftStock(inventory: StockItem[], pos: Omit<StockItem, "key">, sign: 1 | -1): StockItem[] {
  const key = stockKey(pos.profileId, pos.matId, pos.dims ?? {});
  const row = inventory.find((item) => item.key === key);
  if (!row) {
    if (sign < 0) return inventory;
    return [...inventory, { ...pos, key, meters: pos.meters, kg: pos.kg }];
  }
  const meters = +(row.meters + sign * pos.meters).toFixed(4);
  const kg = +(row.kg + sign * pos.kg).toFixed(4);
  if (meters <= 0.0001 && kg <= 0.0001) return inventory.filter((item) => item.key !== key);
  return inventory.map((item) =>
    item.key === key
      ? {
          ...item,
          meters,
          kg,
          kpm: pos.kpm || item.kpm,
          price: sign > 0 && pos.price ? pos.price : item.price,
          dims: pos.dims,
        }
      : item,
  );
}

function asPos(move: Move): Omit<StockItem, "key"> {
  return {
    profileId: move.profileId,
    matId: move.matId,
    dims: move.dims ?? {},
    kpm: move.kpm || 0,
    meters: move.meters,
    kg: move.kg,
    price: move.price,
  };
}

export const useMetal = create<MetalState>()(
  persist(
    (set, get) => ({
      theme: "dark",
      currency: "RUB",
      profileOrder: [],
      custom: [],
      inventory: [],
      moves: [],
      history: [],
      setTheme: (theme) => set({ theme }),
      setCurrency: (currency) => set({ currency }),
      setProfileOrder: (profileOrder) => set({ profileOrder }),
      addCustom: (name, dens) =>
        set({
          custom: [...get().custom, { id: `c-${uid()}`, name, dens, group: "Свои" }],
        }),
      applyStock: (pos, kind, note, when) => {
        const inventory = get().inventory;
        const key = stockKey(pos.profileId, pos.matId, pos.dims);
        const row = inventory.find((item) => item.key === key);
        if (kind === "out" && (!row || row.meters + 1e-6 < pos.meters)) {
          return "На складе меньше, чем списываешь";
        }
        set({
          inventory: shiftStock(inventory, pos, kind === "out" ? -1 : 1),
          moves: [
            {
              id: uid(),
              t: when,
              kind,
              profileId: pos.profileId,
              matId: pos.matId,
              dims: pos.dims,
              kpm: pos.kpm,
              meters: pos.meters,
              kg: pos.kg,
              price: pos.price,
              note,
            },
            ...get().moves,
          ].slice(0, 200),
        });
        return null;
      },
      updateMove: (id, next) => {
        const move = get().moves.find((item) => item.id === id);
        if (!move) return "Запись не найдена";
        const rolled = shiftStock(get().inventory, asPos(move), move.kind === "in" ? -1 : 1);
        const key = stockKey(next.profileId, next.matId, next.dims);
        const row = rolled.find((item) => item.key === key);
        if (next.kind === "out" && (!row || row.meters + 1e-6 < next.meters)) {
          return "На складе меньше, чем списываешь";
        }
        set({
          inventory: shiftStock(rolled, next, next.kind === "in" ? 1 : -1),
          moves: get().moves.map((item) =>
            item.id === id
              ? {
                  ...item,
                  t: next.t,
                  kind: next.kind,
                  profileId: next.profileId,
                  matId: next.matId,
                  dims: next.dims,
                  kpm: next.kpm,
                  meters: next.meters,
                  kg: next.kg,
                  price: next.price,
                  note: next.note,
                }
              : item,
          ),
        });
        return null;
      },
      deleteMove: (id) => {
        const move = get().moves.find((item) => item.id === id);
        if (!move) return;
        set({
          inventory: shiftStock(get().inventory, asPos(move), move.kind === "in" ? -1 : 1),
          moves: get().moves.filter((item) => item.id !== id),
        });
      },
      removePosition: (key) =>
        set({
          inventory: get().inventory.filter((item) => item.key !== key),
          moves: get().moves.filter((move) => stockKey(move.profileId, move.matId, move.dims ?? {}) !== key),
        }),
      setStockColor: (key, color) =>
        set({
          inventory: get().inventory.map((item) => (item.key === key ? { ...item, color } : item)),
        }),
      addHistory: (row) =>
        set({
          history: [{ ...row, id: uid(), t: Date.now() }, ...get().history].slice(0, 40),
        }),
      clearHistory: () => set({ history: [] }),
      replaceAll: (data) =>
        set({
          custom: data.custom ?? [],
          inventory: data.inventory ?? [],
          moves: data.moves ?? [],
          history: data.history ?? [],
        }),
    }),
    {
      name: "metalves-v1",
      skipHydration: true,
      partialize: (state) => ({
        theme: state.theme,
        currency: state.currency,
        profileOrder: state.profileOrder,
        custom: state.custom,
        inventory: state.inventory,
        moves: state.moves,
        history: state.history,
      }),
    },
  ),
);
