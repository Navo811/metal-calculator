[... earlier output omitted: 2066 lines, 69874 characters dropped from the start ...]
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
  const pay = currencyById(useMetal((s) => s.currency)).symbol;
  const shape = profileById(item.profileId);
  const mat = materials.find((row) => row.id === item.matId);
  const rate = item.kpm || kgPerMeter(sectionMm2(item.profileId, item.dims), mat?.dens ?? 7850);
  const [kind, setKind] = useState<"in" | "out">("out");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [meters, setMeters] = useState("");
  const [kg, setKg] = useState("");
  const [price, setPrice] = useState(item.price ? String(item.price) : "");
  const [note, setNote] = useState("");

  function setMetersSync(value: string) {
    setMeters(value);
    if (rate > 0 && value) setKg(trimNum(Number(value) * rate));
  }

  function setKgSync(value: string) {
    setKg(value);
    if (rate > 0 && value) setMeters(trimNum(Number(value) / rate));
  }

  function commit() {
    const m = Number(meters) || 0;
    const k = Number(kg) || 0;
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
        price: kind === "in" ? Number(price) || item.price : item.price,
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

function Blank({ onNote, seed }: { onNote: (text: string) => void; seed?: Hist["blank"] & { t: number } | null }) {
  const addHistory = useMetal((s) => s.addHistory);
  const [bar, setBar] = useState(seed?.bar ?? "");
  const [barUnit, setBarUnit] = useState<LenUnit>(seed?.barUnit ?? "mm");
  const [part, setPart] = useState(seed?.part ?? "");
  const [partUnit, setPartUnit] = useState<LenUnit>(seed?.partUnit ?? "mm");
  const [kerf, setKerf] = useState(seed?.kerf ?? "3");
  const [scrap, setScrap] = useState("");
  const [need, setNeed] = useState(seed?.need ?? "");

  const barMm = toMm(readNum(bar), barUnit);
  const partMm = toMm(readNum(part), partUnit);
  const kerfMm = readNum(kerf);
  const scrapMm = readNum(scrap);
  const piece = partMm + kerfMm;
  const usable = Math.max(0, barMm - scrapMm);
  const fit = usable > 0 && piece > 0 ? Math.floor(usable / piece) : 0;
  const rem = usable > 0 && piece > 0 ? usable - fit * piece : 0;
  const needN = readNum(need);
  const totalMm = needN > 0 && partMm > 0 ? needN * piece + scrapMm : 0;
  const bars = needN > 0 && fit > 0 ? Math.ceil(needN / fit) : 0;
  const unitName = (u: LenUnit) => (u === "m" ? "м" : u === "ft" ? "фт" : u === "in" ? "дюйм" : "мм");

  useEffect(() => {
    if (needN <= 0 || partMm <= 0) return;
    setBar(trimNum(fromMm(totalMm, barUnit)));
  }, [need, part, partUnit, kerf, barUnit, needN, partMm, totalMm]);

  function summary() {
    return [
      "Заготовка",
      `Хлыст ${bar || "—"} ${unitName(barUnit)}`,
      `Деталь ${part || "—"} ${unitName(partUnit)}`,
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
      blank: { bar, barUnit, part, partUnit, kerf, need },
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
          <input className={box} inputMode="decimal" value={bar} onChange={(e) => setBar(e.target.value)} />
          <UnitSelect value={barUnit} onChange={setBarUnit} />
        </div>
      </Mini>
      <Mini wide label="Длина детали">
        <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2">
          <input
            className={box}
            inputMode="decimal"
            placeholder="например 185"
            value={part}
            onChange={(e) => setPart(e.target.value)}
          />
          <UnitSelect value={partUnit} onChange={setPartUnit} />
        </div>
      </Mini>
      <Mini label="Деталей, шт">
        <input className={box} inputMode="decimal" placeholder="0" value={need} onChange={(e) => setNeed(e.target.value)} />
      </Mini>
      <Mini label="Рез, мм">
        <input className={box} inputMode="decimal" value={kerf} onChange={(e) => setKerf(e.target.value)} />
      </Mini>
      <p className="col-span-2 -mt-1 px-1 text-xs font-semibold leading-snug text-muted">Лентопил 1,5–2,5 мм.<br />Диск 3–4 мм.<br />Лучше чуть завысить.</p>
      <Mini wide label="Неликвидный отрезок, мм">
        <input className={box} inputMode="decimal" placeholder="0" value={scrap} onChange={(e) => setScrap(e.target.value)} />
      </Mini>
      </div>
      <div className="mb-3 rounded-3xl bg-gradient-to-br from-[#1d4ed8] to-[#7dd3fc] p-4 text-white">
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
  const pay = currencyById(useMetal((s) => s.currency)).symbol;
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
      { k: "Сумма", v: row.price ? money(row.mass * pieces * row.price, pay) : "—" },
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

  function exportFile() {
    const blob = new Blob([JSON.stringify({ custom, inventory, moves, history }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "metallves-sklad.json";
    a.click();
    URL.revokeObjectURL(a.href);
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
            Цена и сумма показываются в {pay.name.toLowerCase()} ({pay.symbol}). Курс не пересчитывается.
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
                  .then((text) => onImport(JSON.parse(text) as Parameters<typeof onImport>[0]))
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
  const pay = currencyById(useMetal((s) => s.currency)).symbol;
  const editing = Boolean(source);
  const [date, setDate] = useState(() => new Date(source?.t ?? Date.now()).toISOString().slice(0, 10));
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
  const [price, setPrice] = useState(source?.price ? String(source.price) : "");
  const [note, setNote] = useState(source?.note ?? "");
  const profile = profileById(profileId);

  function mmMap(source: DimMap, p = profile): Record<string, number> {
    const out: Record<string, number> = {};
    p.fields.forEach((f) => {
      out[f.key] = Number(source[f.key]) || 0;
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
    if (k > 0 && value) setKg(trimNum(Number(value) * k));
  }

  function setKgSync(value: string, source = dims, pid = profileId, mid = matId) {
    setKg(value);
    const k = kpmOf(source, pid, mid);
    if (k > 0 && value) setMeters(trimNum(Number(value) / k));
  }

  function commit() {
    const m = Number(meters) || 0;
    const k = Number(kg) || 0;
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
      price: Number(price) || 0,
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
                setPrice(row.price ? String(row.price) : "");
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
              setPrice(row.price ? String(row.price) : "");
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
