import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Grade } from "@/lib/grades";

export type SectionRulerProps = {
  profileId: string;
  grades: Grade[];
  value: string;
  getLabel: (item: Grade) => string;
  onChange: (id: string) => void;
};

type Item = {
  id: string;
  label: string;
  sub: string;
};

const STEP = 16;
const MAJOR_EVERY = 5;

let audioCtx: AudioContext | null = null;
function playTick() {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(6);
    }
  } catch {
    /* ignore */
  }
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") {
      void audioCtx.resume().catch(() => {});
    }
    if (audioCtx.state !== "running") return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1150, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.014);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.018);
  } catch {
    /* autoplay blocked or unsupported */
  }
}

function subLabel(profileId: string, item: Grade): string {
  if (profileId === "channel" || profileId === "ibeam") {
    return `${item.group} · ${item.dims.h}×${item.dims.b} мм`;
  }
  if (profileId === "sheet" || profileId === "strip") {
    return "толщина, мм";
  }
  if (profileId === "round" || profileId === "rebar" || profileId === "wire") {
    return "диаметр, мм";
  }
  if (profileId === "tee") {
    return `${item.dims.h}×${item.dims.b}×${item.dims.t} мм`;
  }
  if (profileId === "square") {
    return "сторона, мм";
  }
  if (profileId === "hex") {
    return "под ключ, мм";
  }
  return `${item.group.toLowerCase()}, мм`;
}

function valueFontClass(label: string): string {
  const len = label.length;
  if (len <= 4) return "text-[56px]";
  if (len <= 6) return "text-[46px]";
  if (len <= 8) return "text-[38px]";
  return "text-[32px]";
}

export function SectionRuler({ profileId, grades, value, getLabel, onChange }: SectionRulerProps) {
  const uid = useId().replace(/:/g, "");
  const hBlurId = `ruler-h-${uid}`;
  const vBlurId = `ruler-v-${uid}`;

  const items = useMemo<Item[]>(() => {
    return [
      { id: "", label: "—", sub: "не выбрано" },
      ...grades.map((g) => ({
        id: g.id,
        label: getLabel(g),
        sub: subLabel(profileId, g),
      })),
    ];
  }, [grades, getLabel, profileId]);

  const maxIdx = items.length - 1;
  const valueIdx = useMemo(() => {
    const idx = items.findIndex((it) => it.id === value);
    return idx >= 0 ? idx : 0;
  }, [items, value]);

  const [activeIdx, setActiveIdx] = useState(valueIdx);
  const [roll, setRoll] = useState<{ prev: string; curr: string; dir: 1 | -1; seq: number }>({
    prev: items[valueIdx]?.label ?? "—",
    curr: items[valueIdx]?.label ?? "—",
    dir: 1,
    seq: 0,
  });

  const trackRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const valueWrapRef = useRef<HTMLDivElement>(null);
  const hBlurNodeRef = useRef<SVGFEGaussianBlurElement>(null);
  const vBlurNodeRef = useRef<SVGFEGaussianBlurElement>(null);

  const posRef = useRef(valueIdx * STEP);
  const velRef = useRef(0);
  const idxRef = useRef(valueIdx);
  const targetIdxRef = useRef(valueIdx);
  const rafRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const capturedRef = useRef(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTRef = useRef(0);
  const movedRef = useRef(false);
  const internalValueRef = useRef(value);
  const profileRef = useRef(profileId);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  function applyVisual(pos: number, speedPxMs: number) {
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${-pos}px, 0, 0)`;
      const hBlur = speedPxMs > 0.25 ? Math.min(3.2, (speedPxMs - 0.25) * 1.9) : 0;
      if (hBlur > 0.08 && hBlurNodeRef.current) {
        hBlurNodeRef.current.setAttribute("stdDeviation", `${hBlur.toFixed(2)} 0`);
        trackRef.current.style.filter = `url(#${hBlurId})`;
      } else {
        trackRef.current.style.filter = "none";
      }
    }
    if (valueWrapRef.current) {
      const vBlur = speedPxMs > 0.35 ? Math.min(3.5, (speedPxMs - 0.35) * 2.2) : 0;
      if (vBlur > 0.08 && vBlurNodeRef.current) {
        vBlurNodeRef.current.setAttribute("stdDeviation", `0 ${vBlur.toFixed(2)}`);
        valueWrapRef.current.style.filter = `url(#${vBlurId})`;
      } else {
        valueWrapRef.current.style.filter = "none";
      }
    }
  }

  function commitIdx(nextIdx: number, withSound: boolean) {
    const clamped = Math.max(0, Math.min(itemsRef.current.length - 1, nextIdx));
    if (clamped === idxRef.current) return;
    const prevIdx = idxRef.current;
    const dir: 1 | -1 = clamped > prevIdx ? 1 : -1;
    const prevLabel = itemsRef.current[prevIdx]?.label ?? "—";
    const currLabel = itemsRef.current[clamped]?.label ?? "—";
    idxRef.current = clamped;
    targetIdxRef.current = clamped;
    setActiveIdx(clamped);
    setRoll((r) => ({ prev: prevLabel, curr: currLabel, dir, seq: r.seq + 1 }));
    if (withSound) playTick();
    const nextId = itemsRef.current[clamped]?.id ?? "";
    internalValueRef.current = nextId;
    onChangeRef.current(nextId);
  }

  function stopAnim() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  function animateTo(targetIdx: number) {
    stopAnim();
    const clamped = Math.max(0, Math.min(itemsRef.current.length - 1, targetIdx));
    targetIdxRef.current = clamped;
    const targetPos = clamped * STEP;
    let lastT = performance.now();

    const step = (now: number) => {
      const dt = Math.min(32, Math.max(1, now - lastT));
      lastT = now;
      const diff = targetPos - posRef.current;
      if (Math.abs(diff) < 0.35) {
        posRef.current = targetPos;
        applyVisual(targetPos, 0);
        commitIdx(clamped, false);
        rafRef.current = null;
        return;
      }
      const delta = diff * Math.min(1, 0.24 * (dt / 16.67));
      posRef.current += delta;
      applyVisual(posRef.current, Math.abs(delta) / dt);
      const nearest = Math.round(posRef.current / STEP);
      if (nearest !== idxRef.current) commitIdx(nearest, true);
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }

  function startInertia() {
    stopAnim();
    let lastT = performance.now();
    const maxPos = (itemsRef.current.length - 1) * STEP;

    const step = (now: number) => {
      const dt = Math.min(32, Math.max(1, now - lastT));
      lastT = now;

      let v = velRef.current;
      let p = posRef.current + v * dt;

      if (p < 0) {
        p *= 0.65;
        v *= 0.55;
      } else if (p > maxPos) {
        p = maxPos + (p - maxPos) * 0.65;
        v *= 0.55;
      }

      v *= Math.pow(0.91, dt / 16.67);
      posRef.current = p;
      velRef.current = v;

      applyVisual(p, Math.abs(v));
      const nearest = Math.max(0, Math.min(itemsRef.current.length - 1, Math.round(p / STEP)));
      if (nearest !== idxRef.current) commitIdx(nearest, true);

      if (Math.abs(v) < 0.07) {
        velRef.current = 0;
        animateTo(nearest);
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }

  useEffect(() => {
    const profileChanged = profileRef.current !== profileId;
    profileRef.current = profileId;

    if (profileChanged) {
      stopAnim();
      posRef.current = valueIdx * STEP;
      idxRef.current = valueIdx;
      targetIdxRef.current = valueIdx;
      internalValueRef.current = value;
      setActiveIdx(valueIdx);
      const lbl = items[valueIdx]?.label ?? "—";
      setRoll((r) => ({ prev: lbl, curr: lbl, dir: 1, seq: r.seq }));
      applyVisual(posRef.current, 0);
      return;
    }

    if (value !== internalValueRef.current) {
      internalValueRef.current = value;
      if (!draggingRef.current) {
        animateTo(valueIdx);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, value, valueIdx]);

  useEffect(() => {
    applyVisual(posRef.current, 0);
    return () => stopAnim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    stopAnim();
    draggingRef.current = true;
    capturedRef.current = false;
    movedRef.current = false;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    lastXRef.current = e.clientX;
    lastTRef.current = performance.now();
    velRef.current = 0;
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const dxTotal = e.clientX - startXRef.current;
    const dyTotal = e.clientY - startYRef.current;

    if (!capturedRef.current) {
      if (Math.abs(dyTotal) > 8 && Math.abs(dyTotal) > Math.abs(dxTotal)) {
        draggingRef.current = false;
        return;
      }
      if (Math.abs(dxTotal) > 4) {
        capturedRef.current = true;
        movedRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      } else {
        return;
      }
    }

    const now = performance.now();
    const dt = Math.max(1, now - lastTRef.current);
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    lastTRef.current = now;

    const maxPos = maxIdx * STEP;
    let nextPos = posRef.current - dx;
    if (nextPos < 0) nextPos = posRef.current - dx * 0.35;
    if (nextPos > maxPos) nextPos = posRef.current - dx * 0.35;
    posRef.current = nextPos;

    const instV = -dx / dt;
    velRef.current = velRef.current * 0.45 + instV * 0.55;
    applyVisual(nextPos, Math.abs(velRef.current));

    const nearest = Math.max(0, Math.min(maxIdx, Math.round(nextPos / STEP)));
    if (nearest !== idxRef.current) commitIdx(nearest, true);
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (capturedRef.current) {
      capturedRef.current = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }

    if (!movedRef.current && viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect();
      const offsetFromCenter = e.clientX - (rect.left + rect.width / 2);
      const tappedIdx = Math.max(0, Math.min(maxIdx, Math.round((posRef.current + offsetFromCenter) / STEP)));
      if (tappedIdx !== idxRef.current) {
        animateTo(tappedIdx);
        return;
      }
    }

    if (Math.abs(velRef.current) > 0.14) {
      startInertia();
    } else {
      const nearest = Math.max(0, Math.min(maxIdx, Math.round(posRef.current / STEP)));
      animateTo(nearest);
    }
  }

  function onWheel(e: React.WheelEvent<HTMLDivElement>) {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 1) return;
    e.preventDefault();
    const stepDir = delta > 0 ? 1 : -1;
    animateTo(Math.max(0, Math.min(maxIdx, targetIdxRef.current + stepDir)));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      animateTo(Math.min(maxIdx, targetIdxRef.current + 1));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      animateTo(Math.max(0, targetIdxRef.current - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      animateTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      animateTo(maxIdx);
    }
  }

  const activeItem = items[activeIdx] ?? items[0];

  return (
    <section
      className="mb-3 select-none overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0c0d10] px-4 pt-5 pb-4 text-white shadow-[0_14px_34px_rgba(0,0,0,0.45)]"
      aria-label="Сечение"
    >
      <svg className="pointer-events-none absolute size-0 overflow-hidden" aria-hidden="true">
        <defs>
          <filter id={hBlurId} x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur ref={hBlurNodeRef} in="SourceGraphic" stdDeviation="0 0" />
          </filter>
          <filter id={vBlurId} x="-15%" y="-25%" width="130%" height="150%">
            <feGaussianBlur ref={vBlurNodeRef} in="SourceGraphic" stdDeviation="0 0" />
          </filter>
        </defs>
      </svg>

      <div className="relative flex items-center justify-center">
        <p className="text-center text-[15px] font-semibold tracking-[-0.01em] text-white/90">Сечение</p>
        {activeIdx > 0 ? (
          <button
            type="button"
            onClick={() => animateTo(0)}
            className="absolute right-0 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white/45 transition hover:text-white/80"
            aria-label="Сбросить сечение"
          >
            сброс
          </button>
        ) : null}
      </div>

      <div
        ref={valueWrapRef}
        className="relative mt-2.5 flex h-[66px] items-center justify-center overflow-hidden"
        aria-live="polite"
      >
        {roll.seq > 0 ? (
          <span
            key={`prev-${roll.seq}`}
            className={`pointer-events-none absolute font-extrabold leading-none tracking-[-0.03em] text-white ${valueFontClass(roll.prev)} ${roll.dir === 1 ? "ruler-out-up" : "ruler-out-down"}`}
          >
            {roll.prev}
          </span>
        ) : null}
        <span
          key={`curr-${roll.seq}`}
          className={`font-extrabold leading-none tracking-[-0.03em] text-white ${valueFontClass(roll.curr)} ${roll.seq > 0 ? (roll.dir === 1 ? "ruler-in-up" : "ruler-in-down") : ""}`}
        >
          {roll.curr}
        </span>
      </div>

      <p className="mt-0.5 truncate text-center text-[13px] font-medium text-[#7e8594]">
        {activeItem?.sub ?? "не выбрано"}
      </p>

      <div
        ref={viewportRef}
        role="slider"
        tabIndex={0}
        aria-label="Выбор сечения"
        aria-valuemin={0}
        aria-valuemax={maxIdx}
        aria-valuenow={activeIdx}
        aria-valuetext={activeItem?.label ?? "не выбрано"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
        className="relative mt-4 h-[78px] cursor-grab touch-pan-y outline-none active:cursor-grabbing"
      >
        {/* Fixed bright blue center indicator */}
        <div className="pointer-events-none absolute top-0 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
          <span className="size-[9px] rounded-full bg-[#2a93ff] shadow-[0_0_10px_rgba(42,147,255,0.85)]" />
          <span className="-mt-[1px] h-[44px] w-[2px] rounded-full bg-[#2a93ff] shadow-[0_0_8px_rgba(42,147,255,0.6)]" />
        </div>

        {/* Scrolling ruler track with edge fade */}
        <div
          className="h-full w-full overflow-hidden pt-[11px]"
          style={{
            WebkitMaskImage: "linear-gradient(to right, transparent 0%, #000 18%, #000 82%, transparent 100%)",
            maskImage: "linear-gradient(to right, transparent 0%, #000 18%, #000 82%, transparent 100%)",
          }}
        >
          <div ref={trackRef} className="relative left-1/2 h-full will-change-transform">
            {items.map((item, i) => {
              const isMajor = i === 0 || i % MAJOR_EVERY === 0;
              const isActive = i === activeIdx;
              return (
                <div
                  key={item.id || "none"}
                  style={{ left: `${i * STEP}px` }}
                  className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
                >
                  <span
                    className={
                      isMajor
                        ? "block h-[34px] w-[1.5px] rounded-full bg-white/85"
                        : "block h-[15px] w-[1px] rounded-full bg-white/25"
                    }
                  />
                  {isMajor ? (
                    <span
                      className={`mt-2 whitespace-nowrap text-[11px] font-medium tabular-nums transition-colors ${isActive ? "text-white/95" : "text-[#6f7685]"}`}
                    >
                      {item.label}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
