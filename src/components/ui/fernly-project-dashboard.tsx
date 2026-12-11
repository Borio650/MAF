/**
 * Fernly UI Primitives & Project Dashboard Component
 * Adapted cleanly for TypeScript + Tailwind CSS v4 + motion/react
 */
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type Variants,
} from "motion/react";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Settings,
  SquareCheckBig,
  Sun,
  Users,
} from "lucide-react";

/* ------------------------------------------------------------------ motion */

export const FY_EASE = [0.22, 1, 0.36, 1] as const;

export const fyCardVariants: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.985 },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.44,
      delay: Math.min(i * 0.05, 0.3),
      ease: FY_EASE,
    },
  }),
};

/* ------------------------------------------------------------ RiseTitle */

export function RiseTitle({
  text,
  className = "",
  as = "h1",
}: {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  const reduced = useReducedMotion();
  const words = useMemo(() => text.split(" "), [text]);

  const content = words.map((word, idx) => (
    <span
      key={`${word}-${idx}`}
      className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0"
    >
      <motion.span
        className="inline-block"
        initial={reduced ? false : { y: "105%", opacity: 0 }}
        animate={{ y: "0%", opacity: 1 }}
        transition={{
          duration: 0.48,
          delay: Math.min(idx * 0.045, 0.28),
          ease: FY_EASE,
        }}
      >
        {word}
      </motion.span>
    </span>
  ));

  if (as === "h2") return <h2 className={className}>{content}</h2>;
  if (as === "h3") return <h3 className={className}>{content}</h3>;
  return <h1 className={className}>{content}</h1>;
}

/* ------------------------------------------------------------- Magnetic */

export function Magnetic({
  children,
  className = "",
  onClick,
  title,
  disabled = false,
  type = "button",
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  title?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 320, damping: 22, mass: 0.4 });
  const sy = useSpring(my, { stiffness: 320, damping: 22, mass: 0.4 });

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (reduced || disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    mx.set(Math.max(-6, Math.min(6, dx * 0.14)));
    my.set(Math.max(-4, Math.min(4, dy * 0.14)));
  };

  const handlePointerLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={reduced ? undefined : { x: sx, y: sy }}
      whileTap={reduced || disabled ? undefined : { scale: 0.965 }}
      className={className}
    >
      {children}
    </motion.button>
  );
}

/* -------------------------------------------------------------- CountUp */

export function CountUp({
  value,
  suffix = "",
  prefix = "",
  formatLocale = "fr-FR",
}: {
  value: number;
  suffix?: string;
  prefix?: string;
  formatLocale?: string;
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(value);
  const prevRef = useRef<number>(value);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }
    const startVal = prevRef.current === value ? 0 : prevRef.current;
    const controls = animate(startVal, value, {
      duration: 0.68,
      ease: FY_EASE,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
      onComplete: () => {
        prevRef.current = value;
        setDisplay(value);
      },
    });
    return () => controls.stop();
  }, [value, reduced]);

  return (
    <span className="tabular-nums">
      {prefix}
      {new Intl.NumberFormat(formatLocale).format(display)}
      {suffix}
    </span>
  );
}

/* --------------------------------------------------------- SegmentedControl */

export interface SegOption<T extends string> {
  id: T;
  label: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className = "",
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-blue-50/80 dark:bg-slate-800/80 border border-blue-100 dark:border-blue-900/50 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? "text-white"
                : "text-blue-900/80 dark:text-slate-300 hover:text-blue-950 dark:hover:text-white"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-full bg-blue-700 dark:bg-blue-600 shadow-xs"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------- FernlyBarsChart */

export interface BarDatum {
  id: string;
  label: string;
  value: number;
  detail?: string;
}

export function FernlyBarsChart({
  data,
  unit = "",
  highlightLatest = true,
  emptyTitle = "Aucune donnée disponible",
  emptySubtitle = "Les barres s'animeront dès que des données seront saisies.",
}: {
  data: BarDatum[];
  unit?: string;
  highlightLatest?: boolean;
  emptyTitle?: string;
  emptySubtitle?: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const maxVal = useMemo(() => Math.max(...data.map((d) => d.value), 1), [data]);

  useEffect(() => {
    if (data.length > 0) {
      setActiveIdx(data.length - 1);
    } else {
      setActiveIdx(null);
    }
  }, [data.length]);

  if (data.length === 0) {
    return (
      <div className="h-52 flex flex-col items-center justify-center text-center p-5 rounded-2xl fy-hatch border border-blue-100 dark:border-blue-900/40">
        <span className="text-xs font-bold text-blue-950 dark:text-white">{emptyTitle}</span>
        <span className="text-[11px] text-blue-600 dark:text-slate-400 mt-1">{emptySubtitle}</span>
      </div>
    );
  }

  return (
    <div className="pt-8 pb-2">
      <div className="grid gap-2.5 items-end h-52" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
        {data.map((item, idx) => {
          const isZero = item.value <= 0;
          const pct = isZero ? 14 : Math.max(18, Math.round((item.value / maxVal) * 100));
          const isSelected = activeIdx === idx;
          const isPrimary = isSelected || (highlightLatest && activeIdx === null && idx === data.length - 1);

          return (
            <div
              key={item.id}
              className="relative flex flex-col items-center justify-end h-full group cursor-pointer"
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
            >
              {/* Floating Tooltip Pill */}
              <AnimatePresence>
                {isSelected && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.94 }}
                    transition={{ duration: 0.18, ease: FY_EASE }}
                    className="absolute -top-8 z-20 px-2.5 py-1 rounded-full bg-blue-950 dark:bg-blue-600 text-white text-[11px] font-bold shadow-md whitespace-nowrap pointer-events-none"
                  >
                    {new Intl.NumberFormat("fr-FR").format(item.value)}
                    {unit ? ` ${unit}` : ""}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Bar */}
              <div className="w-full flex items-end justify-center h-40">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${pct}%` }}
                  transition={{ type: "spring", stiffness: 260, damping: 24, delay: idx * 0.04 }}
                  className={`w-full max-w-[44px] rounded-2xl transition-colors duration-200 ${
                    isZero
                      ? "fy-hatch border border-dashed border-blue-300/70 dark:border-blue-800/70"
                      : isPrimary
                        ? "bg-gradient-to-b from-blue-600 to-blue-800 shadow-md shadow-blue-700/20"
                        : "bg-blue-200/80 dark:bg-blue-900/60 group-hover:bg-blue-400/90 dark:group-hover:bg-blue-700/80"
                  }`}
                  title={item.detail || `${item.label}: ${item.value}${unit ? ` ${unit}` : ""}`}
                />
              </div>

              {/* Axis Label */}
              <span
                className={`mt-2.5 text-[11px] font-semibold tracking-tight whitespace-nowrap truncate max-w-full ${
                  isSelected
                    ? "text-blue-900 dark:text-white font-bold"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ FernlyGauge */

export interface GaugeSlice {
  label: string;
  value: number;
  color: string;
}

export function FernlyGauge({
  slices,
  centerLabel = "Total",
  totalOverride,
}: {
  slices: GaugeSlice[];
  centerLabel?: string;
  totalOverride?: number;
}) {
  const uid = useId();
  const total = useMemo(
    () => totalOverride ?? slices.reduce((acc, s) => acc + s.value, 0),
    [slices, totalOverride]
  );
  const sum = useMemo(() => slices.reduce((acc, s) => acc + s.value, 0), [slices]);

  // Semi-circle SVG geometry
  const radius = 84;
  const cx = 110;
  const cy = 104;
  const arcLen = Math.PI * radius; // ~263.89

  let offsetAcc = 0;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[240px] flex justify-center">
        <svg viewBox="0 0 220 124" className="w-full h-auto overflow-visible" aria-hidden="true">
          {/* Background track */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke="currentColor"
            className="text-blue-100 dark:text-slate-800"
            strokeWidth="22"
            strokeLinecap="round"
          />

          {/* Decorative inner tick arc */}
          <path
            d={`M ${cx - (radius - 20)} ${cy} A ${radius - 20} ${radius - 20} 0 0 1 ${cx + (radius - 20)} ${cy}`}
            fill="none"
            stroke="currentColor"
            className="text-blue-200/80 dark:text-slate-700"
            strokeWidth="1.5"
            strokeDasharray="2 7"
          />

          {/* Segments */}
          {sum > 0 &&
            slices.map((slice, idx) => {
              if (slice.value <= 0) return null;
              const segLen = (slice.value / sum) * arcLen;
              const gap = slices.filter((s) => s.value > 0).length > 1 ? 4 : 0;
              const visibleLen = Math.max(2, segLen - gap);
              const dashOffset = -offsetAcc;
              offsetAcc += segLen;

              return (
                <motion.path
                  key={`${uid}-${slice.label}-${idx}`}
                  d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth="22"
                  strokeLinecap="butt"
                  strokeDasharray={`${visibleLen} ${arcLen * 2}`}
                  initial={{ strokeDashoffset: arcLen }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.8, delay: idx * 0.08, ease: FY_EASE }}
                />
              );
            })}
        </svg>

        {/* Center KPI */}
        <div className="absolute bottom-2 inset-x-0 flex flex-col items-center text-center pointer-events-none">
          <span className="text-3xl font-extrabold text-blue-950 dark:text-white tracking-tight">
            <CountUp value={total} />
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-300 mt-0.5">
            {centerLabel}
          </span>
        </div>
      </div>

      {/* Clean Legend */}
      <div className="w-full grid grid-cols-2 gap-2.5 mt-4">
        {slices.map((slice) => {
          const pct = sum > 0 ? Math.round((slice.value / sum) * 100) : 0;
          return (
            <div
              key={slice.label}
              className="flex items-center justify-between px-3 py-2 rounded-xl bg-blue-50/70 dark:bg-slate-800/70 border border-blue-100/80 dark:border-blue-900/40"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="text-xs font-semibold text-blue-950 dark:text-slate-200 truncate">
                  {slice.label}
                </span>
              </div>
              <span className="text-xs font-bold text-blue-700 dark:text-blue-300 tabular-nums ml-2">
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ----------------------------------------------------- Standalone FernlyDashboard */

type Theme = "light" | "dark";
type View = "dashboard" | "tasks" | "calendar" | "settings";

export interface FernlyDashboardProps {
  accent?: string;
  workspaceName?: string;
  userName?: string;
  theme?: Theme;
  className?: string;
}

export function FernlyDashboard({
  accent = "#1d4ed8",
  workspaceName = "Maison de Grace",
  userName = "Responsable Cellule",
  theme: initialTheme = "light",
  className = "",
}: FernlyDashboardProps) {
  const [view, setView] = useState<View>("dashboard");
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [query, setQuery] = useState("");
  const [activeNavPill, setActiveNavPill] = useState<View>("dashboard");

  useEffect(() => {
    setTheme(initialTheme);
  }, [initialTheme]);

  const demoBars: BarDatum[] = [
    { id: "s1", label: "S1", value: 38 },
    { id: "s2", label: "S2", value: 44 },
    { id: "s3", label: "S3", value: 41 },
    { id: "s4", label: "S4", value: 56 },
    { id: "s5", label: "S5", value: 62 },
  ];

  const demoSlices: GaugeSlice[] = [
    { label: "Femmes", value: 28, color: "#1e3a8a" },
    { label: "Hommes", value: 18, color: "#1d4ed8" },
    { label: "Ados", value: 9, color: "#3b82f6" },
    { label: "Enfants", value: 7, color: "#93c5fd" },
  ];

  const isDark = theme === "dark";

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={{ "--fy-a": accent } as CSSProperties}
        className={`rounded-[26px] p-3 transition-colors ${
          isDark ? "dark bg-[#081022] text-slate-100" : "bg-[#eef3fa] text-slate-900"
        } ${className}`}
      >
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Sidebar */}
          <aside className="lg:w-[240px] shrink-0 rounded-[26px] bg-white dark:bg-[#0f1a33] border border-slate-200/80 dark:border-blue-900/50 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-5">
              <div className="flex items-center gap-2.5 px-1">
                <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold shadow-sm">
                  {workspaceName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold truncate">{workspaceName}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Espace Cellule</div>
                </div>
              </div>

              <nav className="space-y-1">
                {(
                  [
                    { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
                    { id: "tasks", label: "Réunions", icon: SquareCheckBig },
                    { id: "calendar", label: "Cultes", icon: CalendarDays },
                    { id: "settings", label: "Paramètres", icon: Settings },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = activeNavPill === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setView(item.id);
                        setActiveNavPill(item.id);
                      }}
                      className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                        active
                          ? "bg-blue-50 dark:bg-blue-900/40 text-blue-800 dark:text-white"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="fernly-demo-rail"
                          className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-700"
                        />
                      )}
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="rounded-2xl fy-swirl p-4 text-white space-y-2.5">
              <div className="text-xs font-semibold text-blue-100">Objectif Mensuel</div>
              <div className="text-lg font-extrabold">62 Participants</div>
              <Magnetic
                onClick={() => setView("tasks")}
                className="w-full py-2 rounded-full bg-white text-blue-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Voir le détail</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Magnetic>
            </div>
          </aside>

          {/* Main column */}
          <div className="flex-1 flex flex-col gap-3 min-w-0">
            <header className="rounded-[26px] bg-white dark:bg-[#0f1a33] border border-slate-200/80 dark:border-blue-900/50 px-4 py-3 flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher..."
                  className="w-full pl-9 pr-3 py-2 rounded-full bg-slate-100/80 dark:bg-slate-800/80 text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
                  className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                  aria-label="Changer le thème"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
                <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="hidden sm:flex items-center gap-2 pl-2">
                  <div className="w-8 h-8 rounded-full bg-blue-700 text-white text-xs font-bold flex items-center justify-center">
                    {userName.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs font-bold">{userName}</span>
                </div>
              </div>
            </header>

            <div className="rounded-[26px] bg-white dark:bg-[#0f1a33] border border-slate-200/80 dark:border-blue-900/50 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <RiseTitle
                    text={view === "dashboard" ? workspaceName : `Vue ${view}`}
                    className="text-2xl font-extrabold tracking-tight"
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Tableau de synthèse interactif
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Magnetic className="px-4 py-2 rounded-full fy-primary text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nouvelle saisie</span>
                  </Magnetic>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-[20px] fy-hero p-5 text-white flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-blue-100">Total Participants</span>
                    <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold mt-3">
                    <CountUp value={62} />
                  </div>
                </div>
                <div className="rounded-[20px] bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-blue-900/40 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Nouveaux</span>
                    <Users className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-3xl font-extrabold mt-3">
                    <CountUp value={14} />
                  </div>
                </div>
                <div className="rounded-[20px] bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-blue-900/40 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Conversions</span>
                    <Check className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-3xl font-extrabold mt-3">
                    <CountUp value={5} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 rounded-[20px] bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-blue-900/40 p-5">
                  <h3 className="text-sm font-bold mb-2">Croissance Hebdomadaire</h3>
                  <FernlyBarsChart data={demoBars} unit="pers." />
                </div>
                <div className="lg:col-span-5 rounded-[20px] bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-blue-900/40 p-5">
                  <h3 className="text-sm font-bold mb-2">Répartition</h3>
                  <FernlyGauge slices={demoSlices} centerLabel="Membres" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

export default FernlyDashboard;
