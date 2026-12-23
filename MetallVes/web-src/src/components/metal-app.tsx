import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import {
  Calculator,
  ChevronLeft,
  ChevronDown,
  GripVertical,
  History,
  Moon,
  Plus,
  Scissors,
  Settings,
  Sun,
  Trash2,
  Warehouse,
  X,
} from "lucide-react";
import {
  CURRENCIES,
  MATERIALS,
  PROFILES,
  currencyById,
  fromKg,
  fromMm,
  kgPerMeter,
  money,
  num,
  paintAreaM2,
  profileById,
  sectionMm2,
  stockKey,
  toKg,
  toMm,
  trimNum,
  type LenUnit,
  type MassUnit,
  type Material,
  type Profile,
  type DimUnit,
} from "@/lib/metal";
import { formatFxDate, fromRub, moneyFromRub, toRub, useFx } from "@/lib/fx";
import { useMetal, type Hist, type Move, type StockItem } from "@/lib/store";
import { gradesFor, matchGrade, type Grade } from "@/lib/grades";
import { SectionRuler } from "@/components/section-ruler";

type Tab = "home" | "stock" | "blank" | "more";
type DimMap = Record<string, string>;

function ProfileGlyph({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
      {id === "round" || id === "rebar" ? <circle cx="12" cy="12" r="7" fill="currentColor" /> : null}
      {id === "wire" ? (
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          d="M8 16.2c1.6 2.4 5.4 3 8 1.2 2.2-1.6 2.8-4.6 1.2-6.6-1.2-1.6-3.4-2-5-.9-1.2.8-1.6 2.2-.8 3.2.6.8 1.8.8 2.4 0"
        />
      ) : null}
      {id === "square" ? <rect x="5" y="5" width="14" height="14" fill="currentColor" /> : null}
      {id === "hex" ? (
        <polygon points="12,3.2 18.6,7 18.6,17 12,20.8 5.4,17 5.4,7" fill="currentColor" />
      ) : null}
      {id === "pipe" ? (
        <circle cx="12" cy="12" r="7.2" fill="none" stroke="currentColor" strokeWidth="3.2" />
      ) : null}
      {id === "rect" ? (
        <path fill="currentColor" fillRule="evenodd" d="M4 6 H20 V18 H4 Z M8 9.2 H16 V14.8 H8 Z" />
      ) : null}
      {id === "sheet" ? <rect x="3.5" y="10" width="17" height="4" fill="currentColor" /> : null}
      {id === "strip" ? <rect x="3" y="10.5" width="18" height="3" fill="currentColor" /> : null}
      {id === "angle" ? <path fill="currentColor" d="M4.5 4 H9.2 V14.8 H19.5 V19.5 H4.5 Z" /> : null}
      {id === "channel" ? <path fill="currentColor" d="M4.5 4 H19.5 V8 H9.2 V16 H19.5 V20 H4.5 Z" /> : null}
      {id === "ibeam" ? (
        <path fill="currentColor" d="M3.5 4 H20.5 V8 H14.3 V16 H20.5 V20 H3.5 V16 H9.7 V8 H3.5 Z" />
      ) : null}
      {id === "tee" ? <path fill="currentColor" d="M3.5 4 H20.5 V8.6 H14.2 V20 H9.8 V8.6 H3.5 Z" /> : null}
    </svg>
  );
}

const TONE: Record<Profile["tone"], string> = {
  a: "bg-gradient-to-br from-primary to-primary-2",
  b: "bg-gradient-to-br from-mint to-primary-2",
  c: "bg-gradient-to-br from-rose to-primary",
  d: "bg-gradient-to-br from-amber to-rose",
};

const PROFILE_COLOR: Record<string, string> = {
  round: "bg-gradient-to-br from-[#5a22ff] to-[#8d5cff]",
  square: "bg-gradient-to-br from-[#00a15a] to-[#12e08a]",
  hex: "bg-gradient-to-br from-[#e39b00] to-[#ffd000]",
  pipe: "bg-gradient-to-br from-[#0044ff] to-[#3d82ff]",
  rect: "bg-gradient-to-br from-[#009e94] to-[#00e0c6]",
  sheet: "bg-gradient-to-br from-[#ff1744] to-[#ff5d7c]",
  strip: "bg-gradient-to-br from-[#8a12e8] to-[#c14dff]",
  angle: "bg-gradient-to-br from-[#ff4d00] to-[#ff8a1f]",
  channel: "bg-gradient-to-br from-[#00a83a] to-[#2dff6a]",
  ibeam: "bg-gradient-to-br from-[#e0006c] to-[#ff4d9a]",
  tee: "bg-gradient-to-br from-[#0074d4] to-[#00b4ff]",
  rebar: "bg-gradient-to-br from-[#f26500] to-[#ffb000]",
  wire: "bg-gradient-to-br from-[#4c6e00] to-[#8fd400]",
};

function profileColor(id: string, tone?: Profile["tone"]) {
  return PROFILE_COLOR[id] ?? (tone ? TONE[tone] : TONE.a);
}

function IconBadge({ id, tone }: { id: string; tone: Profile["tone"] }) {
  return (
    <span className={`grid size-12 shrink-0 place-items-center rounded-2xl text-on-primary ${profileColor(id, tone)}`}>
      <ProfileGlyph id={id} />
    </span>
  );
}

function ConfirmDelete({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-fg/40"
      onClick={(e) => {
        e.stopPropagation();
        onNo();
      }}
    >
      <div
        className="mb-[calc(1rem+env(safe-area-inset-bottom,0px))] w-[calc(100%-1.5rem)] max-w-md rounded-3xl bg-surface p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="mb-3 text-center text-lg font-extrabold">Вы действительно хотите удалить?</p>
        <button
          type="button"
          className="h-12 w-full rounded-2xl bg-gradient-to-r from-rose to-primary font-extrabold text-on-primary"
          onClick={onYes}
        >
          Удалить
        </button>
        <button type="button" className="mt-2 h-12 w-full rounded-2xl border border-line font-extrabold" onClick={onNo}>
          Отмена
        </button>
      </div>
    </div>
  );
}

function Mini({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <label className={(wide ? "col-span-2 " : "") + "block rounded-2xl bg-bg p-2"}>
      <span className="mb-1 block px-1 text-[11px] font-extrabold uppercase tracking-wide text-primary-2">{label}</span>
      {children}
    </label>
  );
}

function Field({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1.5 inline-flex rounded-full bg-primary px-2.5 py-1 text-xs font-extrabold text-on-primary">
        {label}
      </span>
      {children}
      {hint ? (
        <p className="mt-1.5 text-xs font-semibold leading-snug text-muted">
          {hint.split("\n").map((line, index) => (
            <span key={index} className="block">
              {line}
            </span>
          ))}
        </p>
      ) : null}
    </label>
  );
}

const box =
  "h-12 w-full rounded-2xl border border-line bg-surface px-3.5 text-base font-bold text-fg outline-none";

export function MetalApp() {
  const theme = useMetal((s) => s.theme);
  const setTheme = useMetal((s) => s.setTheme);
  const currency = useMetal((s) => s.currency);
  const setCurrencyRaw = useMetal((s) => s.setCurrency);
  const fxRates = useFx((s) => s.rates);
  const refreshFx = useFx((s) => s.refresh);
  useEffect(() => {
    void refreshFx();
  }, [refreshFx]);
  const profileOrder = useMetal((s) => s.profileOrder);
  const setProfileOrder = useMetal((s) => s.setProfileOrder);
  const custom = useMetal((s) => s.custom);
  const inventory = useMetal((s) => s.inventory);
  const moves = useMetal((s) => s.moves);
  const history = useMetal((s) => s.history);
  const addCustom = useMetal((s) => s.addCustom);
  const applyStock = useMetal((s) => s.applyStock);
  const addHistory = useMetal((s) => s.addHistory);
  const replaceAll = useMetal((s) => s.replaceAll);

  const [tab, setTab] = useState<Tab>("home");
  const [profileId, setProfileId] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [matId, setMatId] = useState(MATERIALS[0].id);
  const [density, setDensity] = useState(String(MATERIALS[0].dens));
  const [dims, setDims] = useState<DimMap>({});
  const [gradeId, setGradeId] = useState("");
  const [len, setLen] = useState("");
  const [lenUnit, setLenUnit] = useState<LenUnit>("m");
  const [mass, setMass] = useState("");
  const [massUnit, setMassUnit] = useState<MassUnit>("kg");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("1");
  const [system, setSystem] = useState<"metric" | "imperial">("metric");
  const [mode, setMode] = useState<"len" | "mass">("len");
  const [moveOpen, setMoveOpen] = useState<"in" | "out" | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [settingsOn, setSettingsOn] = useState(false);
  const [blankSeed, setBlankSeed] = useState<Hist["blank"] & { t: number } | null>(null);
  const dimUnit: DimUnit = system === "imperial" ? "in" : "mm";

  useEffect(() => {
    void Promise.resolve(useMetal.persist.rehydrate());
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [tab, profileId]);

  useEffect(() => {
    function play(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest("button");
      const icon = button?.querySelector("svg");
      if (!icon) return;
      const name = button?.hasAttribute("data-spin") ? "icon-spin" : "icon-poke";
      icon.classList.remove("icon-poke", "icon-spin");
      void icon.getBoundingClientRect();
      icon.classList.add(name);
    }
    document.addEventListener("pointerdown", play);
    return () => document.removeEventListener("pointerdown", play);
  }, []);

  const materials = useMemo(() => [...MATERIALS, ...custom], [custom]);
  const material = materials.find((m) => m.id === matId) ?? materials[0];
  const profile = profileId ? profileById(profileId) : null;

  const totals = useMemo(() => {
    const kg = inventory.reduce((s, x) => s + x.kg, 0);
    const meters = inventory.reduce((s, x) => s + x.meters, 0);
    const rub = inventory.reduce((s, x) => s + x.kg * (x.price || 0), 0);
    return { kg, meters, rub, count: inventory.length };
  }, [inventory]);

  function ping(text: string) {
    setToast(text);
  }

  function openProfile(id: string) {
    const next = profileById(id);
    const fresh: DimMap = {};
    next.fields.forEach((f) => {
      fresh[f.key] = "";
    });
    setProfileId(id);
    setDims(fresh);
    setGradeId("");
    setLen("");
    setMass("");
    setPrice("");
    setQty("1");
  }

  function dimsToMm(source: DimMap, unit: DimUnit = dimUnit): Record<string, number> {
    const out: Record<string, number> = {};
    if (!profile) return out;
    profile.fields.forEach((f) => {
      out[f.key] = toMm(posNum(source[f.key] ?? ""), unit);
    });
    return out;
  }

  function dimMm(): Record<string, number> {
    return dimsToMm(dims);
  }

  function kpmOf(mm: Record<string, number>, dens: number, activeGradeId = gradeId): number {
    const hit = activeGradeId ? gradesFor(profile?.id ?? "").find((item) => item.id === activeGradeId) : undefined;
    if (hit?.kpm && dens > 0) return hit.kpm * (dens / 7850);
    return kgPerMeter(sectionMm2(profile?.id ?? "", mm), dens);
  }

  function linear(): number {
    return kpmOf(dimMm(), posNum(density));
  }

  function onLen(value: string) {
    setLen(value);
    const k = linear();
    const meters = toMm(posNum(value), lenUnit) / 1000;
    if (value && k > 0) setMass(trimNum(fromKg(meters * k, massUnit)));
    else if (!value) setMass("");
  }

  function onMass(value: string) {
    setMass(value);
    const k = linear();
    const kg = toKg(posNum(value), massUnit);
    if (profile?.id === "sheet") {
      if (value && k > 0) {
        const mmLen = (kg / k) * 1000;
        const next = { ...dims, l: trimNum(dimUnit === "in" ? mmLen / 25.4 : mmLen) };
        setDims(next);
        setGradeId("");
      }
      return;
    }
    if (value && k > 0) setLen(trimNum(fromMm((kg / k) * 1000, lenUnit)));
    else if (!value) setLen("");
  }

  function refreshFromDims(
    nextDims: DimMap,
    nextDensity = density,
    unit: DimUnit = dimUnit,
    activeGradeId = gradeId,
  ) {
    const mm = dimsToMm(nextDims, unit);
    const k = kpmOf(mm, posNum(nextDensity), activeGradeId);
    if (!(k > 0)) return;
    if (profile?.id === "sheet") {
      if (mode === "mass" && mass) {
        const kg = toKg(posNum(mass), massUnit);
        const mmLen = (kg / k) * 1000;
        setDims({ ...nextDims, l: trimNum(unit === "in" ? mmLen / 25.4 : mmLen) });
      } else if ((mm.l || 0) > 0) {
        setMass(trimNum(fromKg(((mm.l || 0) / 1000) * k, massUnit)));
      }
      return;
    }
    if (mode === "mass" && mass) {
      const kg = toKg(posNum(mass), massUnit);
      setLen(trimNum(fromMm((kg / k) * 1000, lenUnit)));
    } else if (len) {
      const meters = toMm(posNum(len), lenUnit) / 1000;
      setMass(trimNum(fromKg(meters * k, massUnit)));
    }
  }

  function applySystem(next: "metric" | "imperial") {
    if (next === system) return;
    const fromUnit: DimUnit = system === "imperial" ? "in" : "mm";
    const toUnit: DimUnit = next === "imperial" ? "in" : "mm";
    const nextDims: DimMap = {};
    Object.entries(dims).forEach(([key, value]) => {
      if (!value) {
        nextDims[key] = "";
        return;
      }
      const mm = toMm(posNum(value), fromUnit);
      nextDims[key] = trimNum(toUnit === "in" ? mm / 25.4 : mm);
    });
    setDims(nextDims);
    setSystem(next);
    refreshFromDims(nextDims, density, toUnit);
  }

  function pickLenUnit(next: LenUnit) {
    if (next === lenUnit) return;
    if (len) setLen(trimNum(fromMm(toMm(posNum(len), lenUnit), next)));
    setLenUnit(next);
  }

  function pickMassUnit(next: MassUnit) {
    if (next === massUnit) return;
    if (mass) setMass(trimNum(fromKg(toKg(posNum(mass), massUnit), next)));
    setMassUnit(next);
  }

  function applyGrade(id: string) {
    if (!profile) return;
    if (!id) {
      setGradeId("");
      return;
    }
    const grade = gradesFor(profile.id).find((item) => item.id === id);
    if (!grade) return;
    const next = { ...dims };
    Object.entries(grade.dims).forEach(([key, mm]) => {
      next[key] = trimNum(dimUnit === "in" ? mm / 25.4 : mm);
    });
    setDims(next);
    setGradeId(id);
    refreshFromDims(next, density, dimUnit, id);
  }

  function pickMat(m: Material) {
    setMatId(m.id);
    setDensity(String(m.dens));
    refreshFromDims(dims, String(m.dens));
  }

  const metersNow =
    profile?.id === "sheet" ? Math.max(0, dimMm().l || 0) / 1000 : toMm(posNum(len), lenUnit) / 1000;
  const kgNow = toKg(posNum(mass), massUnit);
  const qtyN = Math.max(readNum(qty) || 1, 0) || 1;
  const kpm = profile ? linear() : 0;
  const pieceKg = mode === "mass" ? kgNow : metersNow * kpm;
  const totalMeters = metersNow * qtyN;
  const totalKg = pieceKg * qtyN;
  const sum = totalKg * posNum(price);
  const areaNow = profile ? paintAreaM2(profile.id, dimMm(), metersNow) * qtyN : 0;

  function stockIn() {
    if (!profile || !(metersNow > 0) || !(kpm > 0)) {
      ping("Сначала размеры и длина");
      return;
    }
    const err = applyStock(
      {
        profileId: profile.id,
        matId: material.id,
        dims: dimMm(),
        kpm,
        meters: totalMeters,
        kg: totalKg,
        price: toRub(posNum(price), currency, fxRates),
      },
      "in",
      "из расчёта",
      Date.now(),
    );
    if (err) ping(err);
    else {
      ping("Положили на склад");
      setProfileId(null);
      setTab("stock");
    }
  }

  function saveCalc() {
    if (!profile) return;
    const mm = dimMm();
    const grade = gradeId ? gradesFor(profile.id).find((item) => item.id === gradeId) : undefined;
    addHistory({
      profile: profile.name,
      profileId: profile.id,
      mat: material.name,
      matId: material.id,
      gradeId: grade?.id ?? "",
      gradeName: grade?.name ?? "",
      dims: mm,
      system,
      mode,
      lenUnit,
      massUnit,
      density,
      mass: pieceKg,
      len: metersNow,
      kpm,
      price: toRub(posNum(price), currency, fxRates),
      qty: qtyN,
    });
    ping("Сохранили в историю");
  }

  function openSaved(row: Hist) {
    if (row.profileId === "blank" || row.profile === "Заготовка") {
      setProfileId(null);
      setBlankSeed({
        t: row.t,
        bar: row.blank?.bar ?? "",
        barUnit: row.blank?.barUnit ?? "mm",
        part: row.blank?.part ?? "",
        partUnit: row.blank?.partUnit ?? "mm",
        kerf: row.blank?.kerf ?? "3",
        scrap: row.blank?.scrap ?? "",
        need: row.blank?.need ?? (row.mass ? String(row.mass) : ""),
      });
      setTab("blank");
      return;
    }
    if (!row.profileId || !PROFILES.some((item) => item.id === row.profileId)) {
      ping("Эту старую запись нельзя открыть");
      return;
    }
    const nextProfile = profileById(row.profileId);
    const unit: DimUnit = row.system === "imperial" ? "in" : "mm";
    const nextDims: DimMap = {};
    nextProfile.fields.forEach((field) => {
      const mm = row.dims?.[field.key] ?? 0;
      nextDims[field.key] = mm ? trimNum(unit === "in" ? mm / 25.4 : mm) : "";
    });
    const mat = materials.find((item) => item.id === row.matId);
    setTab("home");
    setProfileId(row.profileId);
    setDims(nextDims);
    setGradeId(row.gradeId ?? "");
    setSystem(row.system ?? "metric");
    setMode(row.mode ?? "len");
    setLenUnit(row.lenUnit ?? "m");
    setMassUnit(row.massUnit ?? "kg");
    setLen(row.len ? trimNum(fromMm(row.len * 1000, row.lenUnit ?? "m")) : "");
    setMass(row.mass ? trimNum(fromKg(row.mass, row.massUnit ?? "kg")) : "");
    setPrice(row.price ? trimNum(fromRub(row.price, currency, fxRates)) : "");
    setQty(row.qty && row.qty !== 1 ? trimNum(row.qty) : "1");
    if (mat) {
      setMatId(mat.id);
      setDensity(row.density || String(mat.dens));
    }
  }

  // Keep browser/Android back button in sync with open overlays and profile detail view
  const navDepthRef = useRef(0);
  const popHandledRef = useRef(false);
  const skipNextPopRef = useRef(false);
  const navLayer = settingsOn
    ? "settings"
    : moveOpen
      ? "move"
      : editId
        ? "edit"
        : profileId
          ? `profile:${profileId}`
          : null;

  const backRef = useRef<() => boolean>(() => false);
  backRef.current = () => {
    if (settingsOn) {
      setSettingsOn(false);
      return true;
    }
    if (moveOpen) {
      setMoveOpen(null);
      return true;
    }
    if (editId) {
      setEditId(null);
      return true;
    }
    if (profileId) {
      setProfileId(null);
      return true;
    }
    return false;
  };

  useEffect(() => {
    const targetDepth = (profileId ? 1 : 0) + (settingsOn || moveOpen || editId ? 1 : 0);
    if (popHandledRef.current) {
      popHandledRef.current = false;
      navDepthRef.current = targetDepth;
      return;
    }
    while (navDepthRef.current < targetDepth) {
      window.history.pushState({ mv: true, layer: navLayer }, "");
      navDepthRef.current += 1;
    }
    if (navDepthRef.current > targetDepth) {
      const diff = navDepthRef.current - targetDepth;
      navDepthRef.current = targetDepth;
      if (window.history.state?.mv) {
        window.history.go(-diff);
      }
    }
  }, [navLayer, profileId, settingsOn, moveOpen, editId]);

  useEffect(() => {
    const onPop = () => {
      if (skipNextPopRef.current) {
        skipNextPopRef.current = false;
        return;
      }
      if (backRef.current()) {
        popHandledRef.current = true;
      }
    };
    window.addEventListener("popstate", onPop);
    (window as unknown as { __mvBack?: () => boolean }).__mvBack = () => {
      if (!backRef.current()) return false;
      if (navDepthRef.current > 0 && window.history.state?.mv) {
        popHandledRef.current = true;
        skipNextPopRef.current = true;
        navDepthRef.current -= 1;
        window.history.back();
      }
      return true;
    };
    return () => {
      window.removeEventListener("popstate", onPop);
      delete (window as unknown as { __mvBack?: () => boolean }).__mvBack;
    };
  }, []);

  const filtered = useMemo(() => {
    const known = new Map(PROFILES.map((item) => [item.id, item]));
    const picked = profileOrder.filter((id) => known.has(id));
    const rest = PROFILES.map((item) => item.id).filter((id) => !picked.includes(id));
    return [...picked, ...rest].map((id) => known.get(id)!);
  }, [profileOrder]);

  return (
    <div data-theme={theme} className="app-frame min-h-dvh bg-bg text-fg">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
        <header className="app-head safe-top flex items-center gap-3 px-4 pb-4">
          {profile ? (
            <button
              type="button"
              className="head-btn grid size-9 place-items-center rounded-full"
              onClick={() => setProfileId(null)}
              aria-label="Назад"
            >
              <ChevronLeft className="size-5" />
            </button>
          ) : (
            <span className="head-mark grid size-11 place-items-center rounded-2xl">
              <Calculator className="size-5" />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold leading-tight">{profile ? profile.name : "Калькулятор"}</h1>
            <p className="text-xs font-semibold opacity-80">{profile ? profile.sub : "веса металла"}</p>
          </div>
          <button
            type="button"
            data-spin="1"
            className="head-btn ml-auto grid size-11 place-items-center rounded-2xl"
            onClick={() => setSettingsOn(true)}
            aria-label="Настройки"
          >
            <Settings className="size-5" />
          </button>
        </header>

        <main className={`${profile ? "safe-end" : "safe-pad"} flex-1 px-4`}>
          {profile ? (
            <CalcScreen
              profile={profile}
              materials={materials}
              matId={material.id}
              density={density}
              dims={dims}
              len={len}
              mass={mass}
              price={price}
              qty={qty}
              onQty={setQty}
              system={system}
              mode={mode}
              kpm={kpm}
              metersNow={totalMeters}
              kgNow={totalKg}
              areaNow={areaNow}
              sum={sum}
              onMat={pickMat}
              onAdd={(name, dens) => {
                addCustom(name, dens);
                const added = useMetal.getState().custom.at(-1);
                if (added) pickMat(added);
                ping("Металл добавлен");
              }}
              onDensity={(v) => {
                setDensity(v);
                refreshFromDims(dims, v);
              }}
              gradeId={gradeId}
              grades={gradesFor(profile.id)}
              onGrade={applyGrade}
              onDim={(key, value) => {
                const next = { ...dims, [key]: value };
                setDims(next);
                setGradeId("");
                refreshFromDims(next, density, dimUnit, "");
              }}
              onLen={onLen}
              onMass={onMass}
              lenUnit={lenUnit}
              massUnit={massUnit}
              onLenUnit={pickLenUnit}
              onMassUnit={pickMassUnit}
              onPrice={setPrice}
              onMode={setMode}
              onStock={stockIn}
              onSave={saveCalc}
              onNote={ping}
            />
          ) : tab === "home" ? (
            <Home items={filtered} onOpen={openProfile} onReorder={setProfileOrder} />
          ) : tab === "stock" ? (
            <Stock
              totals={totals}
              inventory={inventory}
              moves={moves}
              materials={materials}
              onMove={setMoveOpen}
              onEdit={setEditId}
              onNote={ping}
            />
          ) : tab === "blank" ? (
            <Blank key={blankSeed?.t ?? "new"} seed={blankSeed} onNote={ping} />
          ) : (
            <HistoryList history={history} onOpen={openSaved} />
          )}
        </main>

        {!profile ? (
          <nav className="nav-blur app-nav fixed left-1/2 z-20 grid w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 grid-cols-4 rounded-3xl border border-line p-1.5">
            <NavButton on={tab === "home"} label="Расчёт" icon={Calculator} onClick={() => setTab("home")} />
            <NavButton on={tab === "stock"} label="Учёт" icon={Warehouse} onClick={() => setTab("stock")} />
            <NavButton on={tab === "blank"} label="Заготовка" icon={Scissors} onClick={() => setTab("blank")} />
            <NavButton on={tab === "more"} label="История" icon={History} onClick={() => setTab("more")} />
          </nav>
        ) : null}
      </div>

      {moveOpen ? (
        <MoveSheet
          kind={moveOpen}
          materials={materials}
          inventory={inventory}
          onClose={() => setMoveOpen(null)}
          onDone={(text) => {
            setMoveOpen(null);
            ping(text);
          }}
          onError={ping}
        />
      ) : null}
      {editId ? (
        <MoveSheet
          key={editId}
          kind={moves.find((item) => item.id === editId)?.kind ?? "in"}
          source={moves.find((item) => item.id === editId) ?? null}
          materials={materials}
          inventory={inventory}
          onClose={() => setEditId(null)}
          onDone={(text) => {
            setEditId(null);
            ping(text);
          }}
          onError={ping}
        />
      ) : null}

      {toast ? (
        <div className="fixed bottom-24 left-1/2 z-40 max-w-xs -translate-x-1/2 rounded-2xl bg-surface-2 px-4 py-3 text-center text-sm font-bold text-fg shadow-lg">
          {toast}
        </div>
      ) : null}

      {settingsOn ? (
        <SettingsSheet
          theme={theme}
          currency={currency}
          custom={custom}
          history={history}
          onTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
          system={system}
          onSystem={applySystem}
          onCurrency={(nextCur) => {
            if (price && nextCur !== currency) {
              const n = readNum(price);
              if (n > 0) {
                const converted = fromRub(toRub(n, currency, fxRates), nextCur, fxRates);
                setPrice(trimNum(converted));
              }
            }
            setCurrencyRaw(nextCur);
          }}
          onImport={(raw) => {
            replaceAll(raw);
            ping("Склад загружен");
          }}
          onFail={() => ping("Файл не открылся")}
          onClose={() => setSettingsOn(false)}
        />
      ) : null}
    </div>
  );
}

function NavButton({
  on,
  label,
  icon: Icon,
  onClick,
}: {
  on: boolean;
  label: string;
  icon: (props: { className?: string }) => ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-1 rounded-2xl py-2 text-xs font-extrabold ${
        on ? "bg-gradient-to-br from-primary to-primary-2 text-on-primary" : "text-muted"
      }`}
    >
      <Icon className="size-5" />
      {label}
    </button>
  );
}

const STOCK_COLORS = [
  { id: "violet", from: "#7c3aed", to: "#e879f9" },
  { id: "sky", from: "#0284c7", to: "#67e8f9" },
  { id: "mint", from: "#059669", to: "#6ee7b7" },
  { id: "rose", from: "#e11d48", to: "#fda4af" },
  { id: "amber", from: "#f59e0b", to: "#fde047" },
  { id: "indigo", from: "#4f46e5", to: "#a5b4fc" },
];

function stockColorStops(id?: string): { from: string; to: string } | null {
  return STOCK_COLORS.find((item) => item.id === id) ?? null;
}

function profileStops(id: string): { from: string; to: string } {
  const cls = PROFILE_COLOR[id] ?? "";
  const from = cls.match(/from-\[(#[0-9a-fA-F]{6})\]/)?.[1] ?? "#7c3aed";
  const to = cls.match(/to-\[(#[0-9a-fA-F]{6})\]/)?.[1] ?? "#e879f9";
  return { from, to };
}

const AURA_PALETTE = [
  "#8b5cf6",
  "#e879f9",
  "#38bdf8",
  "#fb923c",
  "#34d399",
  "#fbbf24",
  "#f43f5e",
  "#60a5fa",
];

function stockSlices(inventory: StockItem[]): { color: string; value: number }[] {
  const sumRub = inventory.reduce((sum, item) => sum + item.kg * (item.price || 0), 0);
  const kg = inventory.reduce((sum, item) => sum + item.kg, 0);
  const meters = inventory.reduce((sum, item) => sum + item.meters, 0);
  return inventory
    .map((item, idx) => {
      const custom = stockColorStops(item.color);
      const val = sumRub > 0 ? item.kg * (item.price || 0) : kg > 0 ? item.kg : meters > 0 ? item.meters : 1;
      return {
        color: custom ? custom.from : AURA_PALETTE[idx % AURA_PALETTE.length],
        value: val,
      };
    })
    .filter((slice) => slice.value > 0);
}

function StockPie({
  slices,
  label,
  totalText,
}: {
  slices: { color: string; value: number }[];
  label: string;
  totalText: string;
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const size = 180;
  const cx = 90;
  const cy = 90;
  const r = 68;
  const strokeWidth = 20;
  const c = 2 * Math.PI * r;
  const fontSize = totalText.length > 10 ? "text-base" : totalText.length > 8 ? "text-lg" : "text-xl";

  let segments: { color: string; dash: number; offset: number }[] = [];
  if (total > 0 && slices.length === 1) {
    segments = [{ color: slices[0].color, dash: c, offset: 0 }];
  } else if (total > 0 && slices.length > 1) {
    const gap = 5.5;
    const overhead = strokeWidth + gap;
    const minSlot = Math.min(overhead + 2, c / slices.length);
    const rawSlots = slices.map((s) => (s.value / total) * c);
    const clamped = rawSlots.map((slot) => Math.max(slot, minSlot));
    const clampedSum = clamped.reduce((a, b) => a + b, 0);
    const scale = clampedSum > 0 ? c / clampedSum : 1;
    let cursor = 0;
    segments = slices.map((slice, i) => {
      const slot = clamped[i] * scale;
      const dash = Math.max(0.5, slot - overhead);
      const offset = cursor + overhead / 2;
      cursor += slot;
      return { color: slice.color, dash, offset };
    });
  }

  return (
    <div className="relative mx-auto size-44 shrink-0">
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden="true">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(15,23,42,0.32)" strokeWidth={strokeWidth} />
        {segments.length === 1 ? (
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={segments[0].color}
            strokeWidth={strokeWidth}
          />
        ) : (
          segments.map((seg, idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${seg.dash} ${c}`}
              strokeDashoffset={-seg.offset}
            />
          ))
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
        <span className="text-[11px] font-bold lowercase tracking-wide text-white/70">{label}</span>
        <span className={`mt-0.5 font-extrabold leading-tight text-white ${fontSize}`}>{totalText}</span>
      </div>
    </div>
  );
}

function Banner({
  kicker,
  value,
  sub,
  slices,
}: {
  kicker: string;
  value: string;
  sub: string;
  slices: { color: string; value: number }[];
}) {
  return (
    <section className="flex flex-col items-center rounded-3xl border border-line bg-gradient-to-b from-[#17203a] via-[#131a30] to-[#0f1629] px-4 py-5 text-on-primary shadow-sm">
      <StockPie slices={slices} label={kicker} totalText={value} />
      <p className="mt-3 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-white/90">{sub}</p>
    </section>
  );
}

function Home({
  items,
  onOpen,
  onReorder,
}: {
  items: Profile[];
  onOpen: (id: string) => void;
  onReorder: (ids: string[]) => void;
}) {
  const dragRef = useRef<{ id: string; from: number; to: number; lift: number; y: number; h: number } | null>(null);
  const holdRef = useRef<{ timer: number; startX: number; startY: number } | null>(null);
  const [drag, setDrag] = useState<{ id: string; from: number; to: number; lift: number } | null>(null);

  function clearHold() {
    if (holdRef.current) {
      window.clearTimeout(holdRef.current.timer);
      holdRef.current = null;
    }
  }

  useEffect(() => {
    if (!drag) return;
    const stopScroll = (ev: TouchEvent) => {
      if (dragRef.current) ev.preventDefault();
    };
    window.addEventListener("touchmove", stopScroll, { passive: false });
    return () => window.removeEventListener("touchmove", stopScroll);
  }, [drag]);

  useEffect(() => () => clearHold(), []);

  function shift(index: number) {
    if (!drag) return 0;
    const h = dragRef.current?.h ?? 0;
    if (index === drag.from) return (drag.to - drag.from) * h + drag.lift;
    if (drag.to > drag.from && index > drag.from && index <= drag.to) return -h;
    if (drag.to < drag.from && index < drag.from && index >= drag.to) return h;
    return 0;
  }

  function down(e: ReactPointerEvent<HTMLButtonElement>, index: number) {
    clearHold();
    const el = e.currentTarget;
    const pointerId = e.pointerId;
    const startX = e.clientX;
    const startY = e.clientY;
    const row = el.closest("[data-row]") as HTMLElement | null;
    const h = (row?.getBoundingClientRect().height ?? 64) + 8;
    const itemId = items[index].id;
    const timer = window.setTimeout(() => {
      holdRef.current = null;
      dragRef.current = { id: itemId, from: index, to: index, lift: 0, y: startY, h };
      try {
        el.setPointerCapture(pointerId);
      } catch {
        // pointer already released
      }
      navigator.vibrate?.(15);
      setDrag({ id: itemId, from: index, to: index, lift: 0 });
    }, 380);
    holdRef.current = { timer, startX, startY };
  }

  function move(e: ReactPointerEvent<HTMLButtonElement>) {
    const current = dragRef.current;
    if (!current) {
      const hold = holdRef.current;
      if (hold && Math.hypot(e.clientX - hold.startX, e.clientY - hold.startY) > 8) {
        clearHold();
      }
      return;
    }
    e.preventDefault();
    const dy = e.clientY - current.y;
    const to = Math.max(0, Math.min(items.length - 1, current.from + Math.round(dy / current.h)));
    const next = { ...current, to, lift: dy - (to - current.from) * current.h };
    dragRef.current = next;
    setDrag({ id: next.id, from: next.from, to: next.to, lift: next.lift });
  }

  function up() {
    clearHold();
    const current = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!current || current.to === current.from) return;
    const next = items.slice();
    const [row] = next.splice(current.from, 1);
    next.splice(current.to, 0, row);
    onReorder(next.map((item) => item.id));
  }

  return (
    <div>
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient id="grip-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#c084fc" />
          </linearGradient>
        </defs>
      </svg>
      <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">Прокат</p>
      {items.length === 0 ? (
        <p className="py-8 text-center text-sm font-semibold text-muted">Ничего не нашли</p>
      ) : (
        items.map((p, index) => (
          <div
            key={p.id}
            data-row
            className={`mb-2 flex items-center gap-2 rounded-2xl border bg-surface p-3 ${
              drag?.id === p.id ? "border-primary shadow-lg" : "border-line"
            }`}
            style={{
              transform: `translateY(${shift(index)}px)${drag?.id === p.id ? " scale(1.015)" : ""}`,
              transition: drag?.id === p.id ? "none" : "transform 180ms ease",
              zIndex: drag?.id === p.id ? 5 : 1,
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => onOpen(p.id)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <IconBadge id={p.id} tone={p.tone} />
              <span className="min-w-0">
                <span className="block text-base font-extrabold">{p.name}</span>
                <span className="block text-xs font-semibold text-muted">{p.sub}</span>
              </span>
            </button>
            <button
              type="button"
              aria-label="Переместить (удерживайте)"
              className="grid size-11 shrink-0 select-none place-items-center"
              style={{ touchAction: drag?.id === p.id ? "none" : "pan-y" }}
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => down(e, index)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            >
              <GripVertical className="size-6" strokeWidth={2.4} stroke="url(#grip-grad)" />
            </button>
          </div>
        ))
      )}
    </div>
  );
}

function gradeLabel(profileId: string, item: Grade): string {
  const values = Object.values(item.dims).map((value) => num(value));
  if (profileId === "square") return `${values[0]}×${values[0]}`;
  if (profileId === "round" || profileId === "rebar" || profileId === "wire") return `Ø${values[0]}`;
  if (profileId === "pipe") return `Ø${values.join("×")}`;
  if (profileId === "hex" || profileId === "sheet" || profileId === "strip" || profileId === "rect" || profileId === "angle") {
    return values.join("×");
  }
  return item.name.replace(/^[□SØ]/, "");
}

function CalcScreen(props: {
  profile: Profile;
  materials: Material[];
  matId: string;
  density: string;
  dims: DimMap;
  len: string;
  mass: string;
  price: string;
  qty: string;
  onQty: (v: string) => void;
  system: "metric" | "imperial";
  mode: "len" | "mass";
  gradeId: string;
  grades: Grade[];
  kpm: number;
  metersNow: number;
  kgNow: number;
  areaNow: number;
  sum: number;
  onMat: (m: Material) => void;
  onAdd: (name: string, dens: number) => void;
  onDensity: (v: string) => void;
  onDim: (key: string, value: string) => void;
  onLen: (v: string) => void;
  onMass: (v: string) => void;
  lenUnit: LenUnit;
  massUnit: MassUnit;
  onLenUnit: (u: LenUnit) => void;
  onMassUnit: (u: MassUnit) => void;
  onPrice: (v: string) => void;
  onMode: (m: "len" | "mass") => void;
  onGrade: (id: string) => void;
  onStock: () => void;
  onSave: () => void;
  onNote: (text: string) => void;
}) {
  const { profile } = props;
  const pay = currencyById(useMetal((s) => s.currency)).symbol;
  const [listOn, setListOn] = useState(false);
  const [addOn, setAddOn] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftDens, setDraftDens] = useState("");
  const mat = props.materials.find((m) => m.id === props.matId);
  const dimLabel = props.system === "imperial" ? "дюйм" : "мм";
  const lenName = props.lenUnit === "mm" ? "мм" : "м";
  const massName = props.massUnit === "g" ? "г" : props.massUnit === "t" ? "т" : "кг";
  const densG = posNum(props.density) > 0 ? posNum(props.density) / 1000 : 0;

  async function shareCalc() {
    const text = [
      profile.name,
      mat?.name ?? "",
      ...profile.fields.map((field) => `${field.label}: ${props.dims[field.key] || "—"} ${dimLabel}`),
      props.kgNow ? `Масса: ${num(fromKg(props.kgNow, props.massUnit))} ${massName}` : "",
      props.metersNow ? `Длина: ${num(fromMm(props.metersNow * 1000, props.lenUnit))} ${lenName}` : "",
      props.qty && props.qty !== "1" ? `Количество: ${props.qty}` : "",
      profile.id === "sheet" || profile.id === "wire" ? "" : `Хлысты по 6 м: ${whips(props.metersNow)}`,
      props.price ? `Цена: ${props.price} ${pay}/кг` : "",
      props.sum ? `Сумма: ${money(props.sum, pay)}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: profile.name, text });
        return;
      }
      await navigator.clipboard.writeText(text);
      props.onNote("Текст скопирован");
    } catch {
      /* окно шаринга закрыли */
    }
  }

  return (
    <div>
      <section className={`relative mb-3 overflow-hidden rounded-3xl text-on-primary ${profileColor(profile.id, profile.tone)}`}>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-black/25" />
        <ProfileBlueprint id={profile.id} />
      </section>

      <section className="mb-3 rounded-3xl border border-line bg-surface p-3">
        <button
          type="button"
          className="h-12 w-full truncate rounded-2xl border border-line bg-bg px-3 text-left text-sm font-extrabold"
          onClick={() => setListOn(true)}
        >
          {mat?.name ?? "выбрать материал"}
        </button>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Seg on={props.mode === "len"} label="По длине" onClick={() => props.onMode("len")} />
          <Seg on={props.mode === "mass"} label="По массе" onClick={() => props.onMode("mass")} />
        </div>
      </section>

      {props.grades.length > 0 ? (
        <SectionRuler
          profileId={profile.id}
          grades={props.grades}
          value={props.gradeId}
          getLabel={(item) => gradeLabel(profile.id, item)}
          onChange={props.onGrade}
        />
      ) : null}

      <section className="mb-3 rounded-3xl border border-line bg-surface p-3">
        {profile.fields.map((f, i) => (
          <LineField
            key={f.key}
            letter={profile.id === "strip" ? (f.key === "w" ? "A" : "C") : "ABCDE"[i]}
            label={f.label}
            unit={dimLabel}
            hint={f.hint}
          >
            <input
              className="h-11 w-full bg-transparent text-right text-base font-extrabold outline-none"
              inputMode="decimal"
              placeholder="0"
              value={props.dims[f.key] ?? ""}
              onChange={(e) => props.onDim(f.key, e.target.value)}
            />
          </LineField>
        ))}
        {profile.id !== "sheet" && props.mode === "len" ? (
          <LineField
            label="Длина"
            hint="Вес посчитается сам."
            unit={
              <UnitPick
                value={props.lenUnit}
                options={[
                  ["mm", "мм"],
                  ["m", "м"],
                ]}
                onChange={(id) => props.onLenUnit(id as LenUnit)}
              />
            }
          >
            <input
              className="h-11 w-full bg-transparent text-right text-base font-extrabold outline-none"
              inputMode="decimal"
              placeholder="0"
              value={props.len}
              onChange={(e) => props.onLen(e.target.value)}
            />
          </LineField>
        ) : null}
        {props.mode === "mass" ? (
          <LineField
            label="Масса"
            hint={profile.id === "sheet" ? "Длина листа посчитается сама." : "Длина посчитается сама."}
            unit={
              <UnitPick
                value={props.massUnit}
                options={[
                  ["g", "г"],
                  ["kg", "кг"],
                  ["t", "т"],
                ]}
                onChange={(id) => props.onMassUnit(id as MassUnit)}
              />
            }
          >
            <input
              className="h-11 w-full bg-transparent text-right text-base font-extrabold outline-none"
              inputMode="decimal"
              placeholder="0"
              value={props.mass}
              onChange={(e) => props.onMass(e.target.value)}
            />
          </LineField>
        ) : null}
        <LineField label="Цена 1 кг" unit={pay} hint="Не обязательно. Считается в выбранной валюте.">
          <input
            className="h-11 w-full bg-transparent text-right text-base font-extrabold outline-none"
            inputMode="decimal"
            placeholder="0"
            value={props.price}
            onChange={(e) => props.onPrice(e.target.value)}
          />
        </LineField>
        <LineField label="Количество" unit="шт" hint="Сколько одинаковых штук. Вес, длина и сумма умножатся.">
          <input
            className="h-11 w-full bg-transparent text-right text-base font-extrabold outline-none"
            inputMode="decimal"
            placeholder="1"
            value={props.qty}
            onChange={(e) => props.onQty(e.target.value)}
          />
        </LineField>
      </section>

      <div className="mb-3 rounded-3xl bg-gradient-to-br from-[#1d4ed8] to-[#7dd3fc] p-4 text-white">
        <Row light k="Масса" v={props.kgNow ? `${num(fromKg(props.kgNow, props.massUnit))} ${massName}` : "—"} />
        <Row
          light
          k={props.mode === "len" ? "Длина" : "Длина из массы"}
          v={props.metersNow ? `${num(fromMm(props.metersNow * 1000, props.lenUnit))} ${lenName}` : "—"}
        />
        <Row light k="Количество" v={props.qty && props.qty !== "0" ? props.qty : "1"} />
        {profile.id === "sheet" || profile.id === "wire" ? null : (
          <Row light k="Хлысты по 6 м" v={whips(props.metersNow)} />
        )}
        <Row light k="Площадь окраски" v={props.areaNow ? `${num(props.areaNow)} м²` : "—"} />
        <Row light k="Линейная масса" v={props.kpm ? `${num(props.kpm)} кг/м` : "—"} />
        <Row light k="Сумма" v={props.sum ? money(props.sum, pay) : "—"} />
      </div>

      <button
        type="button"
        className="mb-2 h-12 w-full rounded-2xl bg-gradient-to-r from-primary to-primary-2 text-base font-extrabold text-on-primary"
        onClick={props.onStock}
      >
        Оприходовать на склад
      </button>
      <button
        type="button"
        className="h-12 w-full rounded-2xl border border-line bg-surface text-base font-extrabold"
        onClick={props.onSave}
      >
        Сохранить в историю
      </button>
      <button
        type="button"
        className="mt-2 h-12 w-full rounded-2xl border border-line bg-surface text-base font-extrabold"
        onClick={() => void shareCalc()}
      >
        Поделиться
      </button>

      {listOn ? (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-fg/40" onClick={() => setListOn(false)}>
          <div
            className="max-h-[86vh] w-full max-w-md overflow-auto rounded-t-3xl bg-surface"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
              <p className="text-base font-extrabold">Материал</p>
              <button type="button" className="grid size-11 place-items-center text-rose" onClick={() => setListOn(false)} aria-label="Закрыть">
                <X className="size-6" />
              </button>
            </div>
            {props.materials.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`block w-full border-b border-line px-4 py-4 text-center text-base font-bold ${
                  m.id === props.matId ? "text-primary" : "text-fg"
                }`}
                onClick={() => {
                  props.onMat(m);
                  setListOn(false);
                }}
              >
                {m.name}
              </button>
            ))}
            <div className="p-4">
              <button
                type="button"
                className="h-12 w-full rounded-2xl bg-gradient-to-r from-primary to-primary-2 font-extrabold text-on-primary"
                onClick={() => {
                  setListOn(false);
                  setAddOn(true);
                }}
              >
                Добавить материал
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {addOn ? (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-fg/40" onClick={() => setAddOn(false)}>
          <div
            className="w-full max-w-md rounded-t-3xl bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-3 text-lg font-extrabold">Добавить материал</p>
            <input
              className={`${box} mb-2`}
              placeholder="Название"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
            />
            <input
              className={`${box} mb-3`}
              inputMode="decimal"
              placeholder="Плотность, г/см³"
              value={draftDens}
              onChange={(e) => setDraftDens(e.target.value)}
            />
            <button
              type="button"
              className="h-12 w-full rounded-2xl bg-gradient-to-r from-primary to-primary-2 font-extrabold text-on-primary"
              onClick={() => {
                const d = posNum(draftDens);
                if (!draftName.trim() || !(d > 0)) return;
                props.onAdd(draftName.trim(), d * 1000);
                setDraftName("");
                setDraftDens("");
                setAddOn(false);
              }}
            >
              Добавить
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Seg({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-11 rounded-2xl text-sm font-extrabold ${
        on ? "bg-gradient-to-br from-primary to-primary-2 text-on-primary" : "border border-line bg-bg text-fg"
      }`}
    >
      {label}
    </button>
  );
}

function UnitPick({
  value,
  options,
  onChange,
}: {
  value: string;
  options: [string, string][];
  onChange: (id: string) => void;
}) {
  return (
    <span className="flex shrink-0 gap-1">
      {options.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={`h-7 rounded-lg px-2 text-[11px] font-extrabold ${
            value === id ? "bg-primary text-on-primary" : "bg-surface text-muted"
          }`}
        >
          {label}
        </button>
      ))}
    </span>
  );
}

function LineField({
  letter,
  label,
  unit,
  hint,
  children,
}: {
  letter?: string;
  label: string;
  unit: ReactNode;
  hint: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-2">
      <div className="flex items-center gap-2 rounded-2xl border border-line bg-bg px-3">
        {letter ? (
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-[11px] font-extrabold text-on-primary">
            {letter}
          </span>
        ) : null}
        <span className={`${letter ? "w-[4.8rem]" : "w-16"} shrink-0 text-sm font-bold leading-tight`}>{label}</span>
        <span className="min-w-0 flex-1">{children}</span>
        {typeof unit === "string" ? (
          <span className="w-14 shrink-0 text-right text-xs font-extrabold uppercase text-muted">{unit}</span>
        ) : (
          unit
        )}
      </div>
    </div>
  );
}

function ProfileBlueprint({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 360 280" className="relative h-64 w-full" aria-hidden="true">
      <defs>
        <linearGradient id="bp-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.78" />
          <stop offset="46%" stopColor="white" stopOpacity="0.28" />
          <stop offset="100%" stopColor="white" stopOpacity="0.08" />
        </linearGradient>
        <marker id="bp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M0 1.2 L8.5 5 L0 8.8 Z" fill="white" />
        </marker>
      </defs>
      {id === "round" || id === "rebar" || id === "wire" ? <RoundPrint /> : null}
      {id === "square" ? <SquarePrint /> : null}
      {id === "hex" ? <HexPrint /> : null}
      {id === "pipe" ? <PipePrint /> : null}
      {id === "rect" ? <RectPrint /> : null}
      {id === "sheet" ? <SheetPrint /> : null}
      {id === "strip" ? <PlatePrint /> : null}
      {id === "angle" ? <AnglePrint /> : null}
      {id === "channel" ? <ChannelPrint /> : null}
      {id === "ibeam" ? <BeamPrint /> : null}
      {id === "tee" ? <TeePrint /> : null}
    </svg>
  );
}

const CX = 180;
const CY = 118;

function DimH({ x1, x2, y, top, label }: { x1: number; x2: number; y: number; top: number; label: string }) {
  const mid = (x1 + x2) / 2;
  return (
    <g>
      <line x1={x1} y1={top} x2={x1} y2={y} stroke="white" strokeWidth="0.9" opacity="0.8" />
      <line x1={x2} y1={top} x2={x2} y2={y} stroke="white" strokeWidth="0.9" opacity="0.8" />
      <line x1={x1} y1={y} x2={mid - 16} y2={y} stroke="white" strokeWidth="1.25" markerStart="url(#bp-arrow)" />
      <line x1={mid + 16} y1={y} x2={x2} y2={y} stroke="white" strokeWidth="1.25" markerEnd="url(#bp-arrow)" />
      <DimTag x={mid} y={y} label={label} />
    </g>
  );
}

function DimV({ x, y1, y2, reach, label }: { x: number; y1: number; y2: number; reach: number; label: string }) {
  const mid = (y1 + y2) / 2;
  const lo = Math.min(x, reach);
  const hi = Math.max(x, reach);
  return (
    <g>
      <line x1={lo} y1={y1} x2={hi} y2={y1} stroke="white" strokeWidth="0.9" opacity="0.8" />
      <line x1={lo} y1={y2} x2={hi} y2={y2} stroke="white" strokeWidth="0.9" opacity="0.8" />
      <line x1={x} y1={y1} x2={x} y2={mid - 16} stroke="white" strokeWidth="1.25" markerStart="url(#bp-arrow)" />
      <line x1={x} y1={mid + 16} x2={x} y2={y2} stroke="white" strokeWidth="1.25" markerEnd="url(#bp-arrow)" />
      <DimTag x={x} y={mid} label={label} />
    </g>
  );
}

function WallH({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  const mid = (x1 + x2) / 2;
  return (
    <g>
      <line x1={x1} y1={y} x2={mid - 16} y2={y} stroke="white" strokeWidth="1.25" markerStart="url(#bp-arrow)" />
      <line x1={mid + 16} y1={y} x2={x2} y2={y} stroke="white" strokeWidth="1.25" markerEnd="url(#bp-arrow)" />
      <DimTag x={mid} y={y} label={label} />
    </g>
  );
}

function WallV({ x, y1, y2, label }: { x: number; y1: number; y2: number; label: string }) {
  const mid = (y1 + y2) / 2;
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={mid - 16} stroke="white" strokeWidth="1.25" markerStart="url(#bp-arrow)" />
      <line x1={x} y1={mid + 16} x2={x} y2={y2} stroke="white" strokeWidth="1.25" markerEnd="url(#bp-arrow)" />
      <DimTag x={x} y={mid} label={label} />
    </g>
  );
}

function roundPath(points: [number, number][], radius = 10): string {
  const n = points.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const curr = points[i];
    const next = points[(i + 1) % n];
    const v1x = curr[0] - prev[0];
    const v1y = curr[1] - prev[1];
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const r = Math.min(radius, l1 / 2.2, l2 / 2.2);
    const x1 = curr[0] - (v1x / l1) * r;
    const y1 = curr[1] - (v1y / l1) * r;
    const x2 = curr[0] + (v2x / l2) * r;
    const y2 = curr[1] + (v2y / l2) * r;
    d += i === 0 ? `M${x1} ${y1}` : `L${x1} ${y1}`;
    d += `Q${curr[0]} ${curr[1]} ${x2} ${y2}`;
  }
  return `${d}Z`;
}

const bodyFill = "url(#bp-body)";

function DimTag({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g>
      <rect x={x - 12} y={y - 12} width="24" height="24" rx="7" fill="rgba(8,12,24,0.72)" stroke="white" strokeWidth="1" />
      <text x={x} y={y + 5} textAnchor="middle" fill="white" fontSize="13" fontWeight="800">
        {label}
      </text>
    </g>
  );
}

function RoundPrint() {
  const r = 52;
  return (
    <g>
      <line x1={CX - r - 8} y1={CY} x2={CX + r + 8} y2={CY} stroke="white" strokeWidth="0.7" strokeDasharray="3 3" opacity="0.55" />
      <line x1={CX} y1={CY - r - 8} x2={CX} y2={CY + r + 8} stroke="white" strokeWidth="0.7" strokeDasharray="3 3" opacity="0.55" />
      <circle cx={CX} cy={CY} r={r} fill={bodyFill} stroke="white" strokeWidth="1.8" />
      <DimH x1={CX - r} x2={CX + r} y={CY + r + 30} top={CY} label="A" />
    </g>
  );
}

function SquarePrint() {
  const s = 104;
  const x = CX - s / 2;
  const y = CY - s / 2;
  return (
    <g>
      <rect x={x} y={y} width={s} height={s} rx="12" fill={bodyFill} stroke="white" strokeWidth="1.8" />
      <DimH x1={x} x2={x + s} y={y + s + 26} top={y + s} label="A" />
    </g>
  );
}

function HexPrint() {
  const r = 60;
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 90);
    return `${CX + r * Math.cos(a)},${CY + r * Math.sin(a)}`;
  }).join(" ");
  const flat = r * Math.cos(Math.PI / 6);
  return (
    <g>
      <path d={roundPath(pts.split(" ").map((pair) => pair.split(",").map(Number) as [number, number]), 8)} fill={bodyFill} stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
      <DimH x1={CX - flat} x2={CX + flat} y={CY + r + 26} top={CY + r} label="A" />
    </g>
  );
}

function PipePrint() {
  const outer = 76;
  const inner = 24;
  return (
    <g>
      <circle cx={CX} cy={CY} r={outer} fill={bodyFill} stroke="white" strokeWidth="1.8" />
      <circle cx={CX} cy={CY} r={inner} fill="rgba(5,8,20,0.55)" stroke="white" strokeWidth="1.7" />
      <WallH x1={CX - outer} x2={CX - inner} y={CY} label="B" />
      <DimH x1={CX - outer} x2={CX + outer} y={CY + outer + 26} top={CY + 18} label="A" />
    </g>
  );
}

function RectPrint() {
  const wall = 48;
  const w = 156;
  const h = 140;
  const x = CX - w / 2;
  const y = CY - h / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="14" fill={bodyFill} stroke="white" strokeWidth="1.8" />
      <rect
        x={x + wall}
        y={y + wall}
        width={w - wall * 2}
        height={h - wall * 2}
        rx="10"
        fill="rgba(5,8,20,0.45)"
        stroke="white"
        strokeWidth="1.5"
      />
      <WallH x1={x} x2={x + wall} y={CY} label="C" />
      <DimH x1={x} x2={x + w} y={y + h + 28} top={y + h} label="A" />
      <DimV x={x + w + 28} y1={y} y2={y + h} reach={x + w} label="B" />
    </g>
  );
}

function SideNotes({ x, y, items }: { x: number; y: number; items: [string, string][] }) {
  return (
    <g>
      {items.map(([letter, word], i) => (
        <g key={letter} transform={`translate(0 ${i * 38})`}>
          <rect x={x} y={y} width="28" height="28" rx="8" fill="rgba(8,12,24,0.72)" stroke="white" strokeWidth="1.2" />
          <text x={x + 14} y={y + 19} textAnchor="middle" fill="white" fontSize="14" fontWeight="800">
            {letter}
          </text>
          <text x={x + 38} y={y + 19} fill="white" fontSize="15" fontWeight="700">
            {word}
          </text>
        </g>
      ))}
    </g>
  );
}

function SheetPrint() {
  const w = 132;
  const h = 86;
  const x = 28;
  const y = CY - h / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="14" fill={bodyFill} stroke="white" strokeWidth="1.8" />
      <SideNotes
        x={x + w + 16}
        y={y}
        items={[
          ["A", "длина"],
          ["B", "ширина"],
          ["C", "толщина"],
        ]}
      />
    </g>
  );
}

function PlatePrint() {
  const w = 132;
  const h = 70;
  const x = 28;
  const y = CY - h / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="14" fill={bodyFill} stroke="white" strokeWidth="1.8" />
      <SideNotes
        x={x + w + 16}
        y={y + 8}
        items={[
          ["A", "ширина"],
          ["C", "толщина"],
        ]}
      />
    </g>
  );
}

function AnglePrint() {
  const t = 40;
  const w = 148;
  const h = 136;
  const x = CX - w / 2;
  const y = CY - h / 2;
  return (
    <g>
      <path
        d={roundPath(
          [
            [x, y],
            [x + t, y],
            [x + t, y + h - t],
            [x + w, y + h - t],
            [x + w, y + h],
            [x, y + h],
          ],
          10,
        )}
        fill={bodyFill}
        stroke="white"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <WallH x1={x} x2={x + t} y={y + (h - t) / 2} label="C" />
      <DimV x={x - 28} y1={y} y2={y + h} reach={x} label="A" />
      <DimH x1={x} x2={x + w} y={y + h + 28} top={y + h} label="B" />
    </g>
  );
}

function ChannelPrint() {
  const t = 40;
  const w = 132;
  const h = 148;
  const x = CX - w / 2;
  const y = CY - h / 2;
  return (
    <g>
      <path
        d={roundPath(
          [
            [x, y],
            [x + w, y],
            [x + w, y + t],
            [x + t, y + t],
            [x + t, y + h - t],
            [x + w, y + h - t],
            [x + w, y + h],
            [x, y + h],
          ],
          10,
        )}
        fill={bodyFill}
        stroke="white"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <WallH x1={x} x2={x + t} y={CY} label="C" />
      <WallV x={x + w - 22} y1={y} y2={y + t} label="D" />
      <DimV x={x - 28} y1={y} y2={y + h} reach={x} label="A" />
      <DimH x1={x} x2={x + w} y={y + h + 28} top={y + h} label="B" />
    </g>
  );
}

function BeamPrint() {
  const t = 40;
  const w = 156;
  const h = 148;
  const x = CX - w / 2;
  const y = CY - h / 2;
  const webL = CX - t / 2;
  const webR = CX + t / 2;
  return (
    <g>
      <path
        d={roundPath(
          [
            [x, y],
            [x + w, y],
            [x + w, y + t],
            [webR, y + t],
            [webR, y + h - t],
            [x + w, y + h - t],
            [x + w, y + h],
            [x, y + h],
            [x, y + h - t],
            [webL, y + h - t],
            [webL, y + t],
            [x, y + t],
          ],
          10,
        )}
        fill={bodyFill}
        stroke="white"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <WallH x1={webL} x2={webR} y={CY} label="C" />
      <WallV x={x + 24} y1={y} y2={y + t} label="D" />
      <DimV x={x + w + 28} y1={y} y2={y + h} reach={x + w} label="A" />
      <DimH x1={x} x2={x + w} y={y + h + 28} top={y + h} label="B" />
    </g>
  );
}

function TeePrint() {
  const t = 40;
  const w = 156;
  const h = 148;
  const x = CX - w / 2;
  const y = CY - h / 2;
  const stemL = CX - t / 2;
  const stemR = CX + t / 2;
  return (
    <g>
      <path
        d={roundPath(
          [
            [x, y],
            [x + w, y],
            [x + w, y + t],
            [stemR, y + t],
            [stemR, y + h],
            [stemL, y + h],
            [stemL, y + t],
            [x, y + t],
          ],
          10,
        )}
        fill={bodyFill}
        stroke="white"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <WallH x1={stemL} x2={stemR} y={y + t + (h - t) / 2} label="C" />
      <DimV x={x + w + 28} y1={y} y2={y + h} reach={x + w} label="A" />
      <DimH x1={x} x2={x + w} y={y + h + 28} top={y + h} label="B" />
    </g>
  );
}

function whips(meters: number): string {
  if (!(meters > 0)) return "—";
  const n = Math.round((meters / 6) * 10) / 10;
  const text = Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ",");
  return `${text} шт`;
}

function Row({ k, v, light }: { k: string; v: string; light?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between border-b py-2 last:border-0 ${light ? "border-white/25" : "border-line"}`}>
      <span className={`text-sm font-semibold ${light ? "text-white/80" : "text-muted"}`}>{k}</span>
      <span className="text-lg font-extrabold">{v}</span>
    </div>
  );
}

function encodeWin1251(text: string): Uint8Array {
  const out: number[] = [];
  for (const ch of text) {
    const c = ch.charCodeAt(0);
    if (c === 10 || c === 13 || c < 128) out.push(c);
    else if (c >= 0x410 && c <= 0x44f) out.push(c - 0x410 + 0xc0);
    else if (c === 0x401) out.push(0xa8);
    else if (c === 0x451) out.push(0xb8);
    else if (c === 0x2116) out.push(0xb9);
    else if (c === 0x00ab || c === 0x00bb) out.push(c);
    else if (c === 0x2013 || c === 0x2014) out.push(0x97);
    else if (c === 0x00a0) out.push(0xa0);
    else out.push(0x3f);
  }
  return new Uint8Array(out);
}

function payWord(symbol: string): string {
  if (symbol === "₽") return "руб";
  if (symbol === "€") return "евро";
  if (symbol === "₸") return "тг";
  if (symbol === "¥") return "юань";
  if (symbol === "֏") return "драм";
  if (symbol === "₼") return "ман";
  return symbol;
}

function exportLeftovers(
  inventory: StockItem[],
  materials: Material[],
  currency: string,
  fxRates: Record<string, number>,
) {
  if (inventory.length === 0) return;
  const pay = currencyById(currency).symbol;
  const word = payWord(pay);
  const date = new Date().toLocaleDateString("ru-RU");
  const lines = [date, "Остатки", ""];
  inventory.forEach((item) => {
    const shape = profileById(item.profileId);
    const size = shape.fields
      .map((field) => (item.dims[field.key] ? num(item.dims[field.key]) : ""))
      .filter(Boolean)
      .join("x");
    lines.push(`${shape.name}${size ? " " + size : ""} · ${matName(materials, item.matId)}`);
    lines.push(`${num(item.kg, 2)} кг`);
    lines.push(`${num(item.meters, 2)} м`);
    lines.push(`${num(fromRub(item.kg * (item.price || 0), currency, fxRates), 2)} ${word}`);
    lines.push("");
  });
  const kg = inventory.reduce((sum, item) => sum + item.kg, 0);
  const meters = inventory.reduce((sum, item) => sum + item.meters, 0);
  const rub = inventory.reduce((sum, item) => sum + item.kg * (item.price || 0), 0);
  lines.push("Итого");
  lines.push(`${num(kg, 2)} кг`);
  lines.push(`${num(meters, 2)} м`);
  lines.push(`${num(fromRub(rub, currency, fxRates), 2)} ${word}`);
  const text = lines.join("\r\n");
  downloadBytes(`ostatki-${date.replace(/\./g, "-")}.txt`, "text/plain;charset=windows-1251", encodeWin1251(text));
  void navigator.clipboard?.writeText(text);
}

function matName(materials: Material[], id: string): string {
  return materials.find((m) => m.id === id)?.name ?? id;
}

function sizeText(profileId: string, dims?: Record<string, number>): string {
  const parts = profileById(profileId)
    .fields.map((field) => dims?.[field.key] ?? 0)
    .filter((value) => value > 0)
    .map((value) => num(value));
  return parts.length ? parts.join("×") : "—";
}

function FactGrid({ cells }: { cells: { k: string; v: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {cells.map((cell) => (
        <span key={cell.k} className="min-w-0 rounded-xl bg-bg px-2 py-1.5">
          <span className="block text-[10px] font-extrabold uppercase tracking-wide text-muted">{cell.k}</span>
          <span className="block truncate text-sm font-extrabold">{cell.v}</span>
        </span>
      ))}
    </div>
  );
}

function SaveCard({
  title,
  badge,
  tone,
  paint,
  cells,
  onClick,
  fold,
}: {
  fold?: string;
  title: string;
  badge?: string;
  tone: string;
  paint?: string;
  cells: { k: string; v: string }[];
  onClick?: () => void;
}) {
  const [open, setOpen] = useState(false);
  if (fold !== undefined) {
    return (
      <div className="mb-2 overflow-hidden rounded-2xl border border-line bg-surface">
        <div
          className={`flex items-center text-on-primary ${paint ? "" : tone}`}
          style={paint ? { backgroundImage: paint } : undefined}
        >
          <button type="button" onClick={onClick} className="min-w-0 flex-1 px-3 py-3 text-left">
            <span className="text-base font-extrabold">{title}</span>
            <span className="ml-2 text-base font-bold opacity-90">{fold}</span>
          </button>
          <button
            type="button"
            aria-label="Подробнее"
            onClick={() => setOpen(!open)}
            className="grid size-12 shrink-0 place-items-center"
          >
            <span className="grid size-7 place-items-center rounded-lg bg-white/20 text-white">
              <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} strokeWidth={2.6} />
            </span>
          </button>
        </div>
        {open ? (
          <div className="p-3">
            <FactGrid cells={cells} />
            {onClick ? (
              <button
                type="button"
                onClick={onClick}
                className="mt-3 h-10 w-full rounded-xl bg-gradient-to-r from-primary to-primary-2 text-sm font-extrabold text-on-primary"
              >
                Редактировать
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  }
  const body = (
    <>
      <div
        className={`px-3 py-2.5 text-on-primary ${paint ? "" : tone}`}
        style={paint ? { backgroundImage: paint } : undefined}
      >
        <p className="text-base font-extrabold leading-tight">
          {title}
          {badge ? <span className="font-bold opacity-90"> · {badge}</span> : null}
        </p>
      </div>
      <div className="p-3">
        <FactGrid cells={cells} />
      </div>
    </>
  );
  const cls = "mb-2 block w-full overflow-hidden rounded-2xl border border-line bg-surface text-left";
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    );
  }
  return <article className={cls}>{body}</article>;
}

function Stock({
  totals,
  inventory,
  moves,
  materials,
  onMove,
  onEdit,
  onNote,
}: {
  totals: { kg: number; meters: number; rub: number; count: number };
  inventory: StockItem[];
  moves: Move[];
  materials: Material[];
  onMove: (k: "in" | "out") => void;
  onEdit: (id: string) => void;
  onNote: (text: string) => void;
}) {
  const [view, setView] = useState<"stock" | "in" | "out">("stock");
  const [sortKey, setSortKey] = useState<"name" | "kg" | "len" | "sum" | "date">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [sortOn, setSortOn] = useState(false);
  const [picked, setPicked] = useState<StockItem | null>(null);
  const currency = useMetal((s) => s.currency);
  const fxRates = useFx((s) => s.rates);

  function pickSort(key: "name" | "kg" | "len" | "sum" | "date", dir: "asc" | "desc") {
    setSortKey(key);
    setSortDir(dir);
    setSortOn(false);
  }

  const rows = (
    view === "stock"
      ? inventory.map((item) => ({
          id: item.key,
          name: `${profileById(item.profileId).name} ${matName(materials, item.matId)}`,
          kg: item.kg,
          len: item.meters,
          sum: item.kg * (item.price || 0),
          date: 0,
          item,
          move: null as Move | null,
        }))
      : moves
          .filter((move) => move.kind === view)
          .map((move) => ({
            id: move.id,
            name: `${profileById(move.profileId).name} ${matName(materials, move.matId)}`,
            kg: move.kg,
            len: move.meters,
            sum: move.kg * (move.price || 0),
            date: move.t,
            item: null as StockItem | null,
            move,
          }))
  ).sort((a, b) => {
      if (sortKey === "name") {
        const n = a.name.localeCompare(b.name, "ru");
        return sortDir === "asc" ? n : -n;
      }
      const left = a[sortKey];
      const right = b[sortKey];
      return sortDir === "asc" ? left - right : right - left;
    });
  return (
    <div>
      <Banner
        kicker="ОСТАТОК"
        value={moneyFromRub(totals.rub, currency, fxRates)}
        sub={`${num(totals.kg, 2)} кг · ${num(totals.meters, 2)} м`}
        slices={stockSlices(inventory)}
      />
      <div className="mb-3 mt-5 border-t border-line pt-4">
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ["stock", "Остатки"],
              ["in", "Приход"],
              ["out", "Расход"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`h-11 rounded-2xl text-sm font-extrabold ${
                view === id
                  ? "bg-gradient-to-r from-primary to-primary-2 text-on-primary"
                  : "border border-line bg-surface"
              }`}
              onClick={() => {
                setView(id);
                if (id === "stock" && sortKey === "date") pickSort("name", "asc");
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="mt-3 h-11 w-full rounded-2xl bg-gradient-to-r from-primary to-primary-2 text-center font-extrabold text-on-primary"
          onClick={() => setSortOn(true)}
        >
          Сортировка
        </button>
        <div className="mt-4 border-t border-line" />
      </div>
      {rows.length === 0 ? (
        <p className="mt-3 py-6 text-center text-sm font-semibold text-muted">
          {view === "stock" ? "Склад пустой." : "Таких записей нет."}
        </p>
      ) : (
        <div className="mt-3">
        {rows.map((row) => {
          const source = row.item ?? row.move;
          if (!source) return null;
          const shape = profileById(source.profileId);
          const cells = [
            { k: "Размер", v: sizeText(source.profileId, source.dims) },
            { k: "Материал", v: matName(materials, source.matId) },
            { k: "Вес", v: `${num(source.kg, 2)} кг` },
            { k: "Длина", v: `${num(source.meters, 2)} м` },
            { k: "Сумма", v: moneyFromRub(source.kg * (source.price || 0), currency, fxRates) },
          ];
          if (row.move) cells.push({ k: "Дата", v: new Date(row.move.t).toLocaleDateString("ru-RU") });
          if (row.move?.note) cells.push({ k: "Заметка", v: row.move.note });
          const chosen = row.item ? stockColorStops(row.item.color) : null;
          return (
            <SaveCard
              key={row.id}
              title={shape.name}
              badge={row.move ? (row.move.kind === "in" ? "Приход" : "Расход") : undefined}
              tone={profileColor(shape.id, shape.tone)}
              paint={chosen ? `linear-gradient(135deg, ${chosen.from}, ${chosen.to})` : undefined}
              fold={sizeText(source.profileId, source.dims)}
              cells={cells}
              onClick={row.move ? () => onEdit(row.move?.id ?? "") : () => row.item && setPicked(row.item)}
            />
          );
        })}
        </div>
      )}
      <button
        type="button"
        className="mt-3 h-12 w-full rounded-2xl bg-gradient-to-r from-mint to-primary-2 font-extrabold text-on-primary"
        onClick={() => onMove("in")}
      >
        + Приход
      </button>
      <button
        type="button"
        className="mt-2 h-12 w-full rounded-2xl bg-gradient-to-r from-primary to-primary-2 font-extrabold text-on-primary"
        onClick={() => exportLeftovers(inventory, materials, currency, fxRates)}
      >
        Экспортировать остатки
      </button>
      {sortOn ? (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-fg/40" onClick={() => setSortOn(false)}>
          <div
            className="w-full max-w-md rounded-t-3xl bg-bg-2 p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-3 text-center text-lg font-extrabold">Сортировка</h2>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["name", "asc", "Имя А–Я"],
                  ["name", "desc", "Имя Я–А"],
                  ["kg", "desc", "Вес больше"],
                  ["kg", "asc", "Вес меньше"],
                  ["len", "desc", "Длина больше"],
                  ["len", "asc", "Длина меньше"],
                  ["sum", "desc", "Сумма больше"],
                  ["sum", "asc", "Сумма меньше"],
                  ...(view === "stock"
                    ? []
                    : ([
                        ["date", "desc", "Сначала новые"],
                        ["date", "asc", "Сначала старые"],
                      ] as const)),
                ] as const
              ).map(([key, dir, label]) => (
                <button
                  key={label}
                  type="button"
                  className={`h-11 rounded-2xl text-sm font-extrabold ${
                    sortKey === key && sortDir === dir
                      ? "bg-gradient-to-r from-mint to-primary-2 text-on-primary"
                      : "border border-line bg-surface"
                  }`}
                  onClick={() => pickSort(key, dir)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      {picked ? (
        <StockAdjust
          item={inventory.find((row) => row.key === picked.key) ?? picked}
          materials={materials}
          onClose={() => setPicked(null)}
          onDone={(text) => {
            setPicked(null);
            onNote(text);
          }}
          onError={onNote}
        />
      ) : null}
    </div>
  );
}

function StockAdjust({
  item,
  materials,
  onClose,
  onDone,
  onError,
}: {
  item: StockItem;
  materials: Material[];
  onClose: () => void;
  onDone: (text: string) => void;
  onError: (text: string) => void;
}) {
  const applyStock = useMetal((s) => s.applyStock);
  const removePosition = useMetal((s) => s.removePosition);
  const setStockColor = useMetal((s) => s.setStockColor);
  const [colorOn, setColorOn] = useState(false);
  const [askDel, setAskDel] = useState(false);
  const log = useMetal((s) => s.moves).filter(
    (move) => stockKey(move.profileId, move.matId, move.dims ?? {}) === item.key,
  );
  const currency = useMetal((s) => s.currency);
  const fxRates = useFx((s) => s.rates);
  const pay = currencyById(currency).symbol;
  const shape = profileById(item.profileId);
  const mat = materials.find((row) => row.id === item.matId);
  const rate = item.kpm || kgPerMeter(sectionMm2(item.profileId, item.dims), mat?.dens ?? 7850);
  const [kind, setKind] = useState<"in" | "out">("out");
  const [date, setDate] = useState(() => localDateIso());
  const [meters, setMeters] = useState("");
  const [kg, setKg] = useState("");
  const [price, setPrice] = useState(item.price ? trimNum(fromRub(item.price, currency, fxRates)) : "");
  const [note, setNote] = useState("");

  function setMetersSync(value: string) {
    setMeters(value);
    if (rate > 0 && value) setKg(trimNum(posNum(value) * rate));
  }

  function setKgSync(value: string) {
    setKg(value);
    if (rate > 0 && value) setMeters(trimNum(posNum(value) / rate));
  }

  function commit() {
    const m = posNum(meters);
    const k = posNum(kg);
    if (m <= 0 && k <= 0) {
      onDone("Сохранили");
      return;
    }
    const metersFinal = m > 0 ? m : rate > 0 ? k / rate : 0;
    const kgFinal = rate > 0 ? metersFinal * rate : k;
    const err = applyStock(
      {
        profileId: item.profileId,
        matId: item.matId,
        dims: item.dims,
        kpm: rate,
        meters: metersFinal,
        kg: kgFinal,
        price: kind === "in" ? toRub(posNum(price), currency, fxRates) || item.price : item.price,
      },
      kind,
      note,
      new Date(date).getTime() || Date.now(),
    );
    if (err) onError(err);
    else onDone(kind === "in" ? "Приход записан" : "Расход записан");
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-fg/40" onClick={onClose}>
      <div
        className="max-h-[88vh] w-full max-w-md overflow-auto rounded-t-3xl bg-bg-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`px-4 py-3 text-on-primary ${stockColorStops(item.color) ? "" : profileColor(shape.id, shape.tone)}`}
          style={
            stockColorStops(item.color)
              ? {
                  backgroundImage: `linear-gradient(135deg, ${stockColorStops(item.color)?.from}, ${stockColorStops(item.color)?.to})`,
                }
              : undefined
          }
        >
          <p className="text-lg font-extrabold">{shape.name}</p>
          <p className="text-sm font-bold opacity-90">
            {sizeText(item.profileId, item.dims)} · {matName(materials, item.matId)}
          </p>
          <p className="text-xs font-semibold opacity-90">
            {num(item.kg, 2)} кг · {num(item.meters, 2)} м
          </p>
        </div>
        <div className="px-4 pt-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={`h-12 rounded-2xl bg-gradient-to-r from-mint to-primary-2 font-extrabold text-on-primary ${kind === "in" ? "ring-2 ring-white" : "opacity-70"}`}
              onClick={() => setKind("in")}
            >
              Приход
            </button>
            <button
              type="button"
              className={`h-12 rounded-2xl bg-gradient-to-r from-rose to-primary font-extrabold text-on-primary ${kind === "out" ? "ring-2 ring-white" : "opacity-70"}`}
              onClick={() => setKind("out")}
            >
              Расход
            </button>
          </div>
          <div className="mt-3">
            <Field label="Дата" hint="Какого числа пришло или списали.">
              <input className={box} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Метры" hint="Сколько прибавить или списать. Килограммы посчитаются сами.">
              <input className={box} inputMode="decimal" value={meters} onChange={(e) => setMetersSync(e.target.value)} />
            </Field>
            <Field label="Килограммы" hint="Можно вбить вес — метры встанут сами.">
              <input className={box} inputMode="decimal" value={kg} onChange={(e) => setKgSync(e.target.value)} />
            </Field>
            {kind === "in" ? (
              <Field label={`Цена, ${pay}/кг`} hint="Если цена та же, можно не трогать.">
                <input className={box} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
              </Field>
            ) : null}
            <Field label="Комментарий" hint="Не обязательно.">
              <input className={box} value={note} placeholder="не обязательно" onChange={(e) => setNote(e.target.value)} />
            </Field>
            <button
              type="button"
              className="h-12 w-full rounded-2xl bg-gradient-to-r from-primary to-primary-2 font-extrabold text-on-primary"
              onClick={commit}
            >
              Сохранить
            </button>
            <button
              type="button"
              className="mt-2 h-12 w-full rounded-2xl border border-line bg-surface font-extrabold"
              onClick={() => setColorOn(true)}
            >
              Присвоить цвет
            </button>
            <button
              type="button"
              className="mt-2 h-12 w-full rounded-2xl border border-line bg-surface font-extrabold"
              onClick={onClose}
            >
              Закрыть
            </button>
            <button
              type="button"
              className="mt-2 h-12 w-full rounded-2xl bg-gradient-to-r from-rose to-primary font-extrabold text-on-primary"
              onClick={() => setAskDel(true)}
            >
              Удалить
            </button>
            <p className="mb-2 mt-4 text-xs font-extrabold uppercase tracking-wide text-muted">История</p>
            {log.length === 0 ? (
              <p className="mb-3 text-sm font-semibold text-muted">По этой позиции ещё не было приходов и расходов.</p>
            ) : (
              log.map((move) => (
                <div key={move.id} className="mb-2 grid grid-cols-2 gap-2 rounded-2xl border border-line bg-surface p-3">
                  <span>
                    <span className="block text-[10px] font-extrabold uppercase tracking-wide text-muted">
                      {move.kind === "in" ? "Приход" : "Расход"}
                    </span>
                    <span className="block text-sm font-extrabold">{new Date(move.t).toLocaleDateString("ru-RU")}</span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-extrabold">{num(move.kg, 2)} кг</span>
                    <span className="block text-sm font-extrabold">{num(move.meters, 2)} м</span>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      {askDel ? (
        <ConfirmDelete
          onNo={() => setAskDel(false)}
          onYes={() => {
            removePosition(item.key);
            onDone("Позиция удалена");
          }}
        />
      ) : null}
      {colorOn ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-fg/40" onClick={(e) => { e.stopPropagation(); setColorOn(false); }}>
          <div
            className="w-full max-w-md rounded-t-3xl bg-bg-2 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] pt-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-lg font-extrabold">Присвоить цвет</p>
            <p className="mt-1 text-sm font-semibold text-muted">Выбери цвет</p>
            <div className="mt-4 grid grid-cols-3 gap-4">
              {STOCK_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  className="grid place-items-center"
                  aria-label="Выбери цвет"
                  onClick={() => {
                    setStockColor(item.key, color.id);
                    setColorOn(false);
                  }}
                >
                  <span
                    className={`size-16 rounded-full ${item.color === color.id ? "ring-4 ring-fg ring-offset-2 ring-offset-bg-2" : ""}`}
                    style={{ backgroundImage: `linear-gradient(135deg, ${color.from}, ${color.to})` }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function UnitSelect({ value, onChange }: { value: LenUnit; onChange: (unit: LenUnit) => void }) {
  return (
    <div className="relative">
      <select
        className="h-12 w-full appearance-none rounded-2xl bg-gradient-to-br from-primary to-primary-2 pr-10 pl-3 text-base font-extrabold text-on-primary outline-none"
        value={value}
        onChange={(e) => onChange(e.target.value as LenUnit)}
      >
        <option value="mm">мм</option>
        <option value="m">м</option>
      </select>
      <span className="pointer-events-none absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-lg bg-white/20 text-white">
        <ChevronDown className="size-4" strokeWidth={2.6} />
      </span>
    </div>
  );
}

function readNum(value: string): number {
  const n = Number(value.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

function posNum(value: string): number {
  return Math.max(0, readNum(value));
}

function localDateIso(ms = Date.now()): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function downloadBytes(filename: string, mime: string, bytes: Uint8Array) {
  const bridge = (window as unknown as { AndroidExport?: { saveFile?: (n: string, m: string, b64: string) => void } }).AndroidExport;
  if (bridge?.saveFile) {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    bridge.saveFile(filename, mime, btoa(bin));
    return;
  }
  const blob = new Blob([bytes as unknown as BlobPart], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function Blank({ onNote, seed }: { onNote: (text: string) => void; seed?: Hist["blank"] & { t: number } | null }) {
  const addHistory = useMetal((s) => s.addHistory);
  const [bar, setBar] = useState(seed?.bar ?? "");
  const [barUnit, setBarUnit] = useState<LenUnit>(seed?.barUnit ?? "mm");
  const [part, setPart] = useState(seed?.part ?? "");
  const [partUnit, setPartUnit] = useState<LenUnit>(seed?.partUnit ?? "mm");
  const [kerf, setKerf] = useState(seed?.kerf ?? "3");
  const [scrap, setScrap] = useState(seed?.scrap ?? "");
  const [need, setNeed] = useState(seed?.need ?? "");
  const [driver, setDriver] = useState<"bar" | "need">(() =>
    seed?.need && readNum(seed.need) > 0 ? "need" : "bar",
  );

  function syncFrom(
    nextDriver: "bar" | "need",
    vBar: string,
    vBarUnit: LenUnit,
    vPart: string,
    vPartUnit: LenUnit,
    vKerf: string,
    vScrap: string,
    vNeed: string,
  ) {
    const pMm = toMm(readNum(vPart), vPartUnit);
    const kMm = readNum(vKerf);
    const sMm = readNum(vScrap);
    const step = pMm + kMm;
    if (nextDriver === "bar") {
      const bMm = toMm(readNum(vBar), vBarUnit);
      if (bMm > 0 && pMm > 0 && step > 0) {
        const count = Math.floor(Math.max(0, bMm - sMm) / step);
        setNeed(count > 0 ? String(count) : "0");
      } else if (bMm <= 0) {
        setNeed("");
      }
    } else {
      const n = readNum(vNeed);
      if (n > 0 && pMm > 0 && step > 0) {
        setBar(trimNum(fromMm(n * step + sMm, vBarUnit)));
      }
    }
  }

  function onBarChange(v: string) {
    setBar(v);
    if (readNum(v) > 0) {
      setDriver("bar");
      syncFrom("bar", v, barUnit, part, partUnit, kerf, scrap, need);
    } else {
      if (driver === "bar") setNeed("");
    }
  }

  function onBarUnitChange(u: LenUnit) {
    setBarUnit(u);
    syncFrom(driver, bar, u, part, partUnit, kerf, scrap, need);
  }

  function onPartChange(v: string) {
    setPart(v);
    const active = driver === "bar" && readNum(bar) > 0 ? "bar" : readNum(need) > 0 ? "need" : driver;
    syncFrom(active, bar, barUnit, v, partUnit, kerf, scrap, need);
  }

  function onPartUnitChange(u: LenUnit) {
    setPartUnit(u);
    const active = driver === "bar" && readNum(bar) > 0 ? "bar" : readNum(need) > 0 ? "need" : driver;
    syncFrom(active, bar, barUnit, part, u, kerf, scrap, need);
  }

  function onNeedChange(v: string) {
    setNeed(v);
    setDriver("need");
    syncFrom("need", bar, barUnit, part, partUnit, kerf, scrap, v);
  }

  function onKerfChange(v: string) {
    setKerf(v);
    const active = driver === "bar" && readNum(bar) > 0 ? "bar" : readNum(need) > 0 ? "need" : driver;
    syncFrom(active, bar, barUnit, part, partUnit, v, scrap, need);
  }

  function onScrapChange(v: string) {
    setScrap(v);
    const active = driver === "bar" && readNum(bar) > 0 ? "bar" : readNum(need) > 0 ? "need" : driver;
    syncFrom(active, bar, barUnit, part, partUnit, kerf, v, need);
  }

  const barMm = toMm(readNum(bar), barUnit);
  const partMm = toMm(readNum(part), partUnit);
  const kerfMm = readNum(kerf);
  const scrapMm = readNum(scrap);
  const piece = partMm + kerfMm;
  const usable = Math.max(0, barMm - scrapMm);
  const fit = usable > 0 && piece > 0 ? Math.floor(usable / piece) : 0;
  const rem = usable > 0 && piece > 0 ? usable - fit * piece : 0;
  const needN = readNum(need);
  const totalMm = driver === "bar" && barMm > 0 ? barMm : needN > 0 && partMm > 0 ? needN * piece + scrapMm : 0;
  const bars = needN > 0 && fit > 0 ? Math.ceil(needN / fit) : 0;
  const unitName = (u: LenUnit) => (u === "m" ? "м" : u === "ft" ? "фт" : u === "in" ? "дюйм" : "мм");

  function summary() {
    const count = needN > 0 ? needN : fit;
    return [
      "Заготовка",
      `Хлыст ${bar || "—"} ${unitName(barUnit)}`,
      `Деталь ${part || "—"} ${unitName(partUnit)}`,
      count > 0 && partMm > 0 ? `Заготовок: ${num(count, 0)} шт` : "",
      `Рез ${kerf || "0"} мм`,
      scrapMm > 0 ? `Неликвидные отходы ${num(scrapMm, 1)} мм` : "",
      partMm > 0 ? `Из одного хлыста: ${fit} шт, остаток ${num(rem, 1)} мм` : "",
      needN > 0 && partMm > 0 ? `Нужно ${num(totalMm / 1000)} м` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  function saveBlank() {
    addHistory({
      profile: "Заготовка",
      profileId: "blank",
      mat: `хлыст ${bar} ${unitName(barUnit)}, деталь ${part || "—"} ${unitName(partUnit)}, рез ${kerf} мм`,
      mass: needN,
      len: totalMm / 1000,
      kpm: fit,
      price: bars,
      blank: { bar, barUnit, part, partUnit, kerf, scrap, need },
    });
    onNote("Заготовку сохранили");
  }

  async function shareBlank() {
    const text = summary();
    try {
      if (navigator.share) {
        await navigator.share({ title: "Заготовка", text });
        return;
      }
      await navigator.clipboard.writeText(text);
      onNote("Текст скопирован");
    } catch {
      /* окно шаринга закрыли */
    }
  }

  return (
    <div>
      <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">Калькулятор заготовки</p>
      <div className="mb-3 grid grid-cols-2 gap-2 rounded-3xl border border-line bg-surface p-3">
      <Mini wide label="Длина хлыста">
        <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2">
          <input className={box} inputMode="decimal" value={bar} onChange={(e) => onBarChange(e.target.value)} />
          <UnitSelect value={barUnit} onChange={onBarUnitChange} />
        </div>
      </Mini>
      <Mini wide label="Длина детали">
        <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2">
          <input
            className={box}
            inputMode="decimal"
            placeholder="например 185"
            value={part}
            onChange={(e) => onPartChange(e.target.value)}
          />
          <UnitSelect value={partUnit} onChange={onPartUnitChange} />
        </div>
      </Mini>
      <Mini label="Деталей, шт">
        <input className={box} inputMode="decimal" placeholder="0" value={need} onChange={(e) => onNeedChange(e.target.value)} />
      </Mini>
      <Mini label="Рез, мм">
        <input className={box} inputMode="decimal" value={kerf} onChange={(e) => onKerfChange(e.target.value)} />
      </Mini>
      <p className="col-span-2 -mt-1 px-1 text-xs font-semibold leading-snug text-muted">Лентопил 1,5–2,5 мм.<br />Диск 3–4 мм.<br />Лучше чуть завысить.</p>
      <Mini wide label="Неликвидный отрезок, мм">
        <input className={box} inputMode="decimal" placeholder="0" value={scrap} onChange={(e) => onScrapChange(e.target.value)} />
      </Mini>
      </div>
      <div className="mb-3 rounded-3xl bg-gradient-to-br from-[#1d4ed8] to-[#7dd3fc] p-4 text-white">
        <Row
          light
          k="Заготовок, шт"
          v={needN > 0 && partMm > 0 ? `${num(needN, 0)} шт` : fit > 0 ? `${fit} шт` : "—"}
        />
        <Row
          light
          k="Длина хлыста"
          v={needN > 0 && partMm > 0 ? `${trimNum(fromMm(totalMm, barUnit))} ${unitName(barUnit)}` : "—"}
        />
        <Row
          light
          k="Нужно метров"
          v={needN > 0 && partMm > 0 ? `${num(totalMm / 1000)} м` : needN > 0 ? "укажи длину детали" : "укажи количество"}
        />
        <Row light k="Неликвидные отходы" v={scrapMm > 0 ? `${num(scrapMm, 1)} мм` : "—"} />
        <Row
          light
          k="Отход на резы"
          v={needN > 0 && partMm > 0 ? `${num(needN * kerfMm, 1)} мм` : fit ? `${num(fit * kerfMm, 1)} мм` : "—"}
        />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          className="h-12 rounded-2xl bg-gradient-to-r from-primary to-primary-2 font-extrabold text-on-primary"
          onClick={saveBlank}
        >
          Сохранить
        </button>
        <button type="button" className="h-12 rounded-2xl border border-line bg-surface font-extrabold" onClick={() => void shareBlank()}>
          Поделиться
        </button>
      </div>
    </div>
  );
}

function HistoryList({ history, onOpen }: { history: Hist[]; onOpen: (row: Hist) => void }) {
  const currency = useMetal((s) => s.currency);
  const fxRates = useFx((s) => s.rates);
  const clearHistory = useMetal((s) => s.clearHistory);
  const [ask, setAsk] = useState(false);

  function cells(row: Hist): { k: string; v: string }[] {
    if (row.profileId === "blank" || row.profile === "Заготовка") {
      const unit = (u?: string) => (u === "m" ? "м" : u === "ft" ? "фт" : u === "in" ? "дюйм" : "мм");
      return [
        { k: "Хлыст", v: row.blank ? `${row.blank.bar} ${unit(row.blank.barUnit)}` : "—" },
        { k: "Деталь", v: row.blank?.part ? `${row.blank.part} ${unit(row.blank.partUnit)}` : "—" },
        { k: "Ширина реза", v: row.blank ? `${row.blank.kerf} мм` : "—" },
        { k: "Деталей", v: row.blank?.need || (row.mass ? String(row.mass) : "—") },
        { k: "Нужно", v: row.len ? `${num(row.len)} м` : "—" },
        { k: "Из одного хлыста", v: row.kpm ? `${row.kpm} шт` : "—" },
      ];
    }
    const size = row.gradeName || (row.profileId ? sizeText(row.profileId, row.dims) : "—");
    const pieces = row.qty && row.qty > 0 ? row.qty : 1;
    const list: { k: string; v: string }[] = [
      { k: row.gradeName ? "Марка" : "Размер", v: size },
      { k: "Материал", v: row.mat || "—" },
      { k: "Количество", v: trimNum(pieces) },
      { k: "Длина", v: row.len ? `${num(row.len * pieces)} м` : "—" },
      { k: "Вес", v: row.mass ? `${num(row.mass * pieces)} кг` : "—" },
      { k: "Сумма", v: row.price ? moneyFromRub(row.mass * pieces * row.price, currency, fxRates) : "—" },
    ];
    return list;
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between rounded-2xl bg-gradient-to-r from-primary to-primary-2 px-4 py-3 text-on-primary">
        <p className="font-extrabold">Сохранённые расчёты</p>
        <button type="button" className="grid size-9 place-items-center rounded-xl bg-white/15" aria-label="Очистить историю" onClick={() => setAsk(true)}>
          <Trash2 className="size-5" />
        </button>
      </div>
      {history.length === 0 ? (
        <p className="py-8 text-center text-sm font-semibold text-muted">
          Пока пусто. В расчёте или заготовке нажми «Сохранить».
        </p>
      ) : (
        history.map((row) => {
          const shape = row.profileId && row.profileId !== "blank" ? profileById(row.profileId) : null;
          return (
            <SaveCard
              key={row.id}
              title={row.profile}
              badge={new Date(row.t).toLocaleDateString("ru-RU")}
              tone={shape ? profileColor(shape.id, shape.tone) : TONE.a}
              cells={cells(row)}
              onClick={() => onOpen(row)}
            />
          );
        })
      )}
      {ask ? (
        <ConfirmDelete
          onNo={() => setAsk(false)}
          onYes={() => {
            clearHistory();
            setAsk(false);
          }}
        />
      ) : null}
    </div>
  );
}

function SettingsSheet({
  theme,
  system,
  currency,
  custom,
  history,
  onTheme,
  onSystem,
  onCurrency,
  onImport,
  onFail,
  onClose,
}: {
  theme: "dark" | "light";
  system: "metric" | "imperial";
  currency: string;
  custom: Material[];
  history: { id: string; profile: string; mat: string; mass: number; len: number; kpm: number; price: number }[];
  onTheme: () => void;
  onSystem: (next: "metric" | "imperial") => void;
  onCurrency: (id: string) => void;
  onImport: (data: {
    custom?: Material[];
    inventory?: StockItem[];
    moves?: Move[];
    history?: {
      id: string;
      t: number;
      profile: string;
      mat: string;
      mass: number;
      len: number;
      kpm: number;
      price: number;
    }[];
  }) => void;
  onFail: () => void;
  onClose: () => void;
}) {
  const inventory = useMetal((s) => s.inventory);
  const moves = useMetal((s) => s.moves);
  const [legal, setLegal] = useState(false);
  const pay = currencyById(currency);
  const fxRates = useFx((s) => s.rates);
  const fxDate = useFx((s) => s.date);

  function exportFile() {
    const bytes = new TextEncoder().encode(JSON.stringify({ custom, inventory, moves, history }, null, 2));
    downloadBytes("metallves-sklad.json", "application/json", bytes);
  }

  return (
    <div className="fixed inset-0 z-30 overflow-auto bg-bg text-fg">
      <div className="mx-auto min-h-dvh w-full max-w-md px-4 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] pt-[calc(1rem+env(safe-area-inset-top,0px))]">
        <header className="mb-4 flex items-center gap-3">
          <button
            type="button"
            className="grid size-9 place-items-center rounded-full text-muted"
            onClick={onClose}
            aria-label="Закрыть настройки"
          >
            <ChevronLeft className="size-5" />
          </button>
          <h2 className="text-lg font-extrabold">Настройки</h2>
        </header>

        <button
          type="button"
          onClick={onTheme}
          className="mb-3 flex h-14 w-full items-center justify-between rounded-2xl border border-line bg-surface px-4"
        >
          <span>
            <span className="block font-extrabold">Тема</span>
            <span className="text-xs font-semibold text-muted">{theme === "dark" ? "Тёмная" : "Светлая"}</span>
          </span>
          {theme === "dark" ? <Moon /> : <Sun />}
        </button>

        <div className="mb-3 rounded-2xl border border-line bg-surface p-4">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">Система</p>
          <div className="grid grid-cols-2 gap-2">
            <Seg on={system === "metric"} label="Метрическая" onClick={() => onSystem("metric")} />
            <Seg on={system === "imperial"} label="Имперская" onClick={() => onSystem("imperial")} />
          </div>
          <p className="mt-2 text-xs font-semibold text-muted">
            Метрическая — миллиметры. Имперская — дюймы. Длина в метрах и футах не меняется.
          </p>
        </div>

        <label className="mb-3 block rounded-2xl border border-line bg-surface p-4">
          <span className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-muted">Валюта</span>
          <select className={box} value={currency} onChange={(e) => onCurrency(e.target.value)}>
            {CURRENCIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.symbol}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs font-semibold text-muted">
            Цены и суммы пересчитываются в {pay.name.toLowerCase()} ({pay.symbol}) по актуальному курсу на {formatFxDate(fxDate)}
            {currency !== "RUB" && fxRates[currency]
              ? ` (1 ${pay.symbol} ≈ ${num(1 / fxRates[currency], 2)} ₽)`
              : ""}.
          </p>
        </label>

        <div className="mb-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="h-20 rounded-2xl bg-gradient-to-br from-primary-2 to-primary px-3 text-left text-sm font-extrabold text-on-primary"
            onClick={exportFile}
          >
            Экспорт
            <span className="mt-1 block text-xs font-semibold opacity-90">склад в файл</span>
          </button>
          <label className="flex h-20 cursor-pointer flex-col justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-2 px-3 text-sm font-extrabold text-on-primary">
            Импорт
            <span className="mt-1 text-xs font-semibold opacity-90">восстановить</span>
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                file
                  .text()
                  .then((text) => {
                    const parsed = JSON.parse(text) as Record<string, unknown>;
                    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("bad");
                    for (const k of ["custom", "inventory", "moves", "history"]) {
                      if (parsed[k] !== undefined && !Array.isArray(parsed[k])) throw new Error("bad");
                    }
                    onImport(parsed as Parameters<typeof onImport>[0]);
                  })
                  .catch(() => onFail());
              }}
            />
          </label>
        </div>

        <button
          type="button"
          className="flex h-14 w-full items-center rounded-2xl border border-line bg-surface px-4 text-left font-extrabold"
          onClick={() => setLegal(true)}
        >
          Отказ от ответственности
        </button>
      </div>
      {legal ? <LegalNote onClose={() => setLegal(false)} /> : null}
    </div>
  );
}

function LegalNote({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-fg/45 px-4" onClick={onClose}>
      <div
        className="flex max-h-[82vh] w-full max-w-sm flex-col rounded-[28px] bg-surface p-5 text-fg shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-3 text-xl font-extrabold">Отказ от ответственности</h3>
        <div className="overflow-auto pr-1 text-sm font-semibold leading-relaxed">
          <p>
            Калькулятор веса металла показывает массу и стоимость по тем размерам и плотности, которые вводите вы. Это подсказка для
            цеха, а не заключение для заказа, проекта или оплаты.
          </p>
          <p className="mt-3">
            Программа не обещает, что цифра совпадёт с весами, накладной или таблицей сортамента. Допуск проката,
            покрытие, фактическая марка и округление могут сдвинуть массу. Перед покупкой, резкой и отгрузкой сверьте
            расчёт сами или с тем, кто отвечает за работу.
          </p>
          <p className="mt-3">Приложение не даёт строительных, юридических и денежных советов. Продолжая им пользоваться, вы соглашаетесь:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>цифры из расчёта применяете на свой риск;</li>
            <li>решения по металлу, деньгам и безопасности остаются на вас;</li>
            <li>разработчик не отвечает за потери, если на цифру положились без проверки.</li>
          </ul>
          <p className="mt-3">Если такие условия не подходят, не используйте приложение.</p>
        </div>
        <button
          type="button"
          className="mt-4 h-12 shrink-0 rounded-2xl bg-gradient-to-r from-rose to-primary font-extrabold text-on-primary"
          onClick={onClose}
        >
          Закрыть
        </button>
      </div>
    </div>
  );
}

function MoveSheet({
  kind,
  source,
  materials,
  inventory,
  onClose,
  onDone,
  onError,
}: {
  kind: "in" | "out";
  source?: Move | null;
  materials: Material[];
  inventory: StockItem[];
  onClose: () => void;
  onDone: (text: string) => void;
  onError: (text: string) => void;
}) {
  const applyStock = useMetal((s) => s.applyStock);
  const updateMove = useMetal((s) => s.updateMove);
  const deleteMove = useMetal((s) => s.deleteMove);
  const currency = useMetal((s) => s.currency);
  const fxRates = useFx((s) => s.rates);
  const pay = currencyById(currency).symbol;
  const editing = Boolean(source);
  const [date, setDate] = useState(() => localDateIso(source?.t ?? Date.now()));
  const [profileId, setProfileId] = useState(source?.profileId ?? PROFILES[0].id);
  const [matId, setMatId] = useState(source?.matId ?? materials[0]?.id ?? MATERIALS[0].id);
  const [kindNow, setKindNow] = useState<"in" | "out">(source?.kind ?? kind);
  const [askDel, setAskDel] = useState(false);
  const [exist, setExist] = useState(() => {
    if (!source?.dims) return "";
    const key = stockKey(source.profileId, source.matId, source.dims);
    return inventory.some((item) => item.key === key) ? key : "";
  });
  const [dims, setDims] = useState<DimMap>(() => {
    const next: DimMap = {};
    Object.entries(source?.dims ?? {}).forEach(([k, v]) => {
      next[k] = trimNum(v);
    });
    return next;
  });
  const [meters, setMeters] = useState(source ? trimNum(source.meters) : "");
  const [kg, setKg] = useState(source ? trimNum(source.kg) : "");
  const [price, setPrice] = useState(source?.price ? trimNum(fromRub(source.price, currency, fxRates)) : "");
  const [note, setNote] = useState(source?.note ?? "");
  const profile = profileById(profileId);

  function mmMap(source: DimMap, p = profile): Record<string, number> {
    const out: Record<string, number> = {};
    p.fields.forEach((f) => {
      out[f.key] = posNum(source[f.key] ?? "");
    });
    return out;
  }

  function kpmOf(source: DimMap, pid: string, mid: string): number {
    const mat = materials.find((m) => m.id === mid);
    return kgPerMeter(sectionMm2(pid, mmMap(source, profileById(pid))), mat?.dens ?? 7850);
  }

  function setMetersSync(value: string, source = dims, pid = profileId, mid = matId) {
    setMeters(value);
    const k = kpmOf(source, pid, mid);
    if (k > 0 && value) setKg(trimNum(posNum(value) * k));
  }

  function setKgSync(value: string, source = dims, pid = profileId, mid = matId) {
    setKg(value);
    const k = kpmOf(source, pid, mid);
    if (k > 0 && value) setMeters(trimNum(posNum(value) / k));
  }

  function commit() {
    const m = posNum(meters);
    const k = posNum(kg);
    if (m <= 0 && k <= 0) {
      onError("Вбей метры или килограммы");
      return;
    }
    const rate = kpmOf(dims, profileId, matId);
    const metersFinal = m > 0 ? m : rate > 0 ? k / rate : 0;
    const kgFinal = rate > 0 ? metersFinal * rate : k;
    const pos = {
      profileId,
      matId,
      dims: mmMap(dims),
      kpm: rate,
      meters: metersFinal,
      kg: kgFinal,
      price: toRub(posNum(price), currency, fxRates),
    };
    const when = new Date(date).getTime() || Date.now();
    if (source) {
      const err = updateMove(source.id, { ...pos, kind: kindNow, note, t: when });
      if (err) onError(err);
      else onDone("Сохранено");
      return;
    }
    const err = applyStock(pos, kind, note, when);
    if (err) onError(err);
    else onDone(kind === "in" ? "Приход записан" : "Расход записан");
  }

  async function shareCard() {
    const text = [
      `${kindNow === "in" ? "Приход" : "Расход"} · ${profile.name}`,
      matName(materials, matId),
      date,
      `${meters || "—"} м · ${kg || "—"} кг`,
      price ? `${price} ${pay}/кг` : "",
      note,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: "МеталлВес", text });
        return;
      }
      await navigator.clipboard.writeText(text);
      onError("Текст скопирован");
    } catch {
      /* закрыли окно шаринга */
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-fg/40" onClick={onClose}>
      <div
        className="max-h-[88vh] w-full max-w-md overflow-auto rounded-t-3xl bg-bg-2 px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-xl font-extrabold">
          {editing ? "Карточка" : kind === "in" ? "Приход металла" : "Расход металла"}
        </h2>
        {editing ? (
          <Field label="Тип" hint="Приход добавляет на склад, расход списывает.">
            <select className={box} value={kindNow} onChange={(e) => setKindNow(e.target.value as "in" | "out")}>
              <option value="in">Приход</option>
              <option value="out">Расход</option>
            </select>
          </Field>
        ) : null}
        <Field label="Дата" hint="Какого числа пришло или списали.">
          <input className={box} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        {editing ? (
          <Field label="Уже пришло" hint="Выбери позицию со склада. Прокат и марка подставятся сами.">
            <select
              className={box}
              value={exist}
              onChange={(e) => {
                const key = e.target.value;
                setExist(key);
                const row = inventory.find((x) => x.key === key);
                if (!row) return;
                setProfileId(row.profileId);
                setMatId(row.matId);
                const next: DimMap = {};
                Object.entries(row.dims).forEach(([k, v]) => {
                  next[k] = trimNum(v);
                });
                setDims(next);
                setPrice(row.price ? trimNum(fromRub(row.price, currency, fxRates)) : "");
              }}
            >
              <option value="">выбери позицию</option>
              {inventory.map((item) => (
                <option key={item.key} value={item.key}>
                  {profileById(item.profileId).name} · {matName(materials, item.matId)} · {num(item.meters, 2)} м
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <>
        <Field label="Профиль" hint="Круг, труба, лист и остальной прокат.">
          <select
            className={box}
            value={profileId}
            onChange={(e) => {
              setProfileId(e.target.value);
              setDims({});
              setExist("");
            }}
          >
            {PROFILES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Металл" hint="От марки берётся плотность, а из неё килограммы.">
          <select className={box} value={matId} onChange={(e) => setMatId(e.target.value)}>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Уже на складе" hint="Выбери позицию — размеры подставятся, метры и кг пересчитаются.">
          <select
            className={box}
            value={exist}
            onChange={(e) => {
              const key = e.target.value;
              setExist(key);
              const row = inventory.find((x) => x.key === key);
              if (!row) return;
              setProfileId(row.profileId);
              setMatId(row.matId);
              const next: DimMap = {};
              Object.entries(row.dims).forEach(([k, v]) => {
                next[k] = trimNum(v);
              });
              setDims(next);
              setPrice(row.price ? trimNum(fromRub(row.price, currency, fxRates)) : "");
            }}
          >
            <option value="">новая / вручную</option>
            {inventory.map((item) => (
              <option key={item.key} value={item.key}>
                {profileById(item.profileId).name} · {matName(materials, item.matId)} · {num(item.meters, 2)} м
              </option>
            ))}
          </select>
        </Field>
        {profile.fields.map((f) => (
          <Field key={f.key} label={`${f.label}, мм`} hint={f.hint}>
            <input
              className={box}
              inputMode="decimal"
              value={dims[f.key] ?? ""}
              onChange={(e) => {
                const next = { ...dims, [f.key]: e.target.value };
                setDims(next);
                if (meters) setMetersSync(meters, next);
                else if (kg) setKgSync(kg, next);
              }}
            />
          </Field>
        ))}
          </>
        )}
        <Field label="Метры" hint="Погонные метры. Если вбить кг — метры появятся сами.">
          <input className={box} inputMode="decimal" value={meters} onChange={(e) => setMetersSync(e.target.value)} />
        </Field>
        <Field label="Килограммы" hint="Если вбить кг при известных размерах — метры встанут сами.">
          <input className={box} inputMode="decimal" value={kg} onChange={(e) => setKgSync(e.target.value)} />
        </Field>
        <Field label={`Цена, ${pay}/кг`} hint="На приходе запоминается. Остаток считается от этой цены.">
          <input className={box} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field label="Комментарий" hint="Накладная, станок или номер заказа.">
          <input className={box} value={note} placeholder="не обязательно" onChange={(e) => setNote(e.target.value)} />
        </Field>
        {editing ? (
          <div className="grid grid-cols-2 gap-2 pb-4">
            <button
              type="button"
              className="h-12 rounded-2xl bg-gradient-to-r from-mint to-primary-2 font-extrabold text-on-primary"
              onClick={commit}
            >
              Сохранить
            </button>
            <button type="button" className="h-12 rounded-2xl border border-line bg-surface font-extrabold" onClick={onClose}>
              Не сохранять
            </button>
            <button
              type="button"
              className="h-12 rounded-2xl bg-gradient-to-r from-rose to-primary font-extrabold text-on-primary"
              onClick={() => setAskDel(true)}
            >
              Удалить
            </button>
            <button type="button" className="h-12 rounded-2xl border border-line bg-surface font-extrabold" onClick={() => void shareCard()}>
              Поделиться
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-2 gap-2 pb-4">
          <button type="button" className="h-12 rounded-2xl border border-line bg-surface font-extrabold" onClick={onClose}>
            Закрыть
          </button>
          <button
            type="button"
            className={`h-12 rounded-2xl font-extrabold text-on-primary ${
              kind === "in" ? "bg-gradient-to-r from-mint to-primary-2" : "bg-gradient-to-r from-rose to-primary"
            }`}
            onClick={commit}
          >
            {kind === "in" ? "Оприходовать" : "Списать"}
          </button>
        </div>
        )}
      </div>
      {askDel ? (
        <ConfirmDelete
          onNo={() => setAskDel(false)}
          onYes={() => {
            if (!source) return;
            deleteMove(source.id);
            onDone("Удалено");
          }}
        />
      ) : null}
    </div>
  );
}
