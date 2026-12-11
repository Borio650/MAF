import React from 'react';
import { TrendingUp, TrendingDown, Minus, Info } from 'lucide-react';

/* ----------------------------------------------------------- MiniSparkCard */

interface MiniSparkCardProps {
  title: string;
  mainValue: string;
  subtitle: string;
  series: number[];
  labels?: string[];
  accentColor?: string;
}

export const MiniSparkCard: React.FC<MiniSparkCardProps> = ({
  title,
  mainValue,
  subtitle,
  series,
  accentColor = '#1D4ED8',
}) => {
  const width = 148;
  const height = 42;
  const padX = 6;
  const padY = 6;

  // Compute variation between last two points
  const hasTrend = series.length >= 2;
  const last = series.length > 0 ? series[series.length - 1] : 0;
  const prev = series.length >= 2 ? series[series.length - 2] : 0;
  const diff = last - prev;
  const pctDiff =
    hasTrend && prev > 0
      ? Math.round((diff / prev) * 100)
      : hasTrend && diff > 0
        ? 100
        : 0;

  const maxVal = series.length > 0 ? Math.max(...series, 1) : 1;
  const minVal = series.length > 0 ? Math.min(...series, 0) : 0;
  const span = maxVal - minVal || 1;

  const coords = series.map((v, i) => {
    const x =
      series.length === 1
        ? width / 2
        : padX + (i * (width - 2 * padX)) / (series.length - 1);
    const y = height - padY - ((v - minVal) / span) * (height - 2 * padY);
    return { x, y, v };
  });

  const linePts = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPts =
    coords.length > 1
      ? `${coords[0].x},${height - padY} ${linePts} ${coords[coords.length - 1].x},${height - padY}`
      : '';

  return (
    <div className="p-3.5 rounded-2xl bg-white border border-blue-200/80 shadow-2xs flex flex-col justify-between gap-2">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 leading-tight">
          {title}
        </span>

        {hasTrend && (
          <span
            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
              diff > 0
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : diff < 0
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
            }`}
          >
            {diff > 0 ? (
              <TrendingUp className="w-2.5 h-2.5" />
            ) : diff < 0 ? (
              <TrendingDown className="w-2.5 h-2.5" />
            ) : (
              <Minus className="w-2.5 h-2.5" />
            )}
            <span>
              {diff > 0 ? `+${pctDiff}%` : diff < 0 ? `${pctDiff}%` : 'Stable'}
            </span>
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xl sm:text-2xl font-black text-blue-950 tabular-nums leading-none">
            {mainValue}
          </div>
          <div className="text-[10px] text-blue-600/80 font-medium mt-1 truncate">
            {subtitle}
          </div>
        </div>

        {/* Mini Sparkline Diagram */}
        <div className="w-28 h-10 shrink-0">
          {coords.length === 0 ? (
            <div className="w-full h-full rounded-lg bg-blue-50/60 border border-dashed border-blue-200 flex items-center justify-center text-[9px] text-blue-400">
              —
            </div>
          ) : (
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
              {areaPts && (
                <polygon points={areaPts} fill={accentColor} fillOpacity="0.12" />
              )}
              {coords.length > 1 && (
                <polyline
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={linePts}
                />
              )}
              {coords.map((c, idx) => {
                const prevVal = idx > 0 ? coords[idx - 1].v : c.v;
                const isDrop = idx > 0 && c.v < prevVal;
                const isRise = idx > 0 && c.v > prevVal;
                return (
                  <circle
                    key={idx}
                    cx={c.x}
                    cy={c.y}
                    r={idx === coords.length - 1 ? 3.2 : 2.3}
                    fill={isDrop ? '#D97706' : isRise ? '#059669' : accentColor}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                );
              })}
            </svg>
          )}
        </div>
      </div>
    </div>
  );
};

/* ----------------------------------------------------- TrendEvolutionChart */

export interface TrendPoint {
  label: string;
  value: number;
  secondary?: number;
}

interface TrendEvolutionChartProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  badgeText?: string;
  data: TrendPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  valueFormatter?: (v: number) => string;
  analysis: React.ReactNode;
  showBarsBehind?: boolean;
}

export const TrendEvolutionChart: React.FC<TrendEvolutionChartProps> = ({
  title,
  subtitle,
  icon,
  badgeText,
  data,
  primaryLabel,
  secondaryLabel,
  valueFormatter = (v) => String(v),
  analysis,
  showBarsBehind = true,
}) => {
  const width = 560;
  const height = 210;
  const padX = 48;
  const padTop = 30;
  const padBottom = 32;

  const allValues = data.flatMap((d) =>
    d.secondary !== undefined ? [d.value, d.secondary] : [d.value]
  );
  const maxVal = Math.max(...allValues, 5);
  const range = maxVal || 1;
  const plotH = height - padTop - padBottom;

  const getX = (idx: number) => {
    if (data.length <= 1) return width / 2;
    return padX + (idx * (width - 2 * padX)) / (data.length - 1);
  };

  const getY = (v: number) => height - padBottom - (v / range) * plotH;

  const primaryPoints = data.map((d, i) => `${getX(i)},${getY(d.value)}`).join(' ');
  const secondaryPoints =
    data[0]?.secondary !== undefined
      ? data.map((d, i) => `${getX(i)},${getY(d.secondary || 0)}`).join(' ')
      : null;

  const ticks = [0, Math.round(maxVal / 2), maxVal];
  const barWidth = data.length > 8 ? 16 : 26;

  return (
    <div className="p-4 sm:p-5 bg-white border border-blue-200 rounded-2xl space-y-3.5 print:break-inside-avoid">
      {/* Chart Header */}
      <div className="flex items-start justify-between gap-2 border-b border-blue-100 pb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-extrabold text-blue-950 leading-snug">
              {title}
            </h4>
            <p className="text-[11px] text-blue-600 truncate">{subtitle}</p>
          </div>
        </div>

        {badgeText && (
          <span className="px-2.5 py-1 rounded-xl bg-blue-50 border border-blue-200 text-[10px] font-bold text-blue-900 whitespace-nowrap shrink-0">
            {badgeText}
          </span>
        )}
      </div>

      {/* SVG Diagram */}
      {data.length === 0 ? (
        <div className="h-44 flex flex-col items-center justify-center bg-blue-50/40 rounded-xl border border-dashed border-blue-200 text-blue-700 text-xs text-center px-4">
          <Info className="w-5 h-5 text-blue-400 mb-1" />
          <span>Aucune donnée saisie pour tracer cette courbe.</span>
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto max-h-56 block font-sans select-none"
          >
            {/* Grid Lines */}
            {ticks.map((t, i) => {
              const y = getY(t);
              return (
                <g key={i}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke="#DBEAFE"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <text
                    x={padX - 8}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="9.5"
                    fill="#1E3A8A"
                    fontWeight="600"
                  >
                    {valueFormatter(t)}
                  </text>
                </g>
              );
            })}

            {/* Optional Subtle Volume Bars Behind Curve */}
            {showBarsBehind &&
              data.map((d, i) => {
                const x = getX(i) - barWidth / 2;
                const y = getY(d.value);
                const h = Math.max(2, height - padBottom - y);
                return (
                  <rect
                    key={`bar-${i}`}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={h}
                    rx="5"
                    fill="#EFF6FF"
                    stroke="#BFDBFE"
                    strokeWidth="1"
                  />
                );
              })}

            {/* Area Fill */}
            {data.length > 1 && (
              <polygon
                points={`${getX(0)},${height - padBottom} ${primaryPoints} ${getX(data.length - 1)},${height - padBottom}`}
                fill="#2563EB"
                fillOpacity="0.10"
              />
            )}

            {/* Secondary Dashed Curve */}
            {secondaryPoints && (
              <>
                <polyline
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                  points={secondaryPoints}
                />
                {data.map((d, i) => (
                  <circle
                    key={`sec-${i}`}
                    cx={getX(i)}
                    cy={getY(d.secondary || 0)}
                    r="3.2"
                    fill="#FFFFFF"
                    stroke="#0EA5E9"
                    strokeWidth="2"
                  />
                ))}
              </>
            )}

            {/* Segment-by-Segment Rise/Drop Line */}
            {data.length > 1 &&
              data.map((d, i) => {
                if (i === 0) return null;
                const prev = data[i - 1];
                const isDrop = d.value < prev.value;
                const isRise = d.value > prev.value;
                return (
                  <line
                    key={`seg-${i}`}
                    x1={getX(i - 1)}
                    y1={getY(prev.value)}
                    x2={getX(i)}
                    y2={getY(d.value)}
                    stroke={isDrop ? '#D97706' : isRise ? '#1D4ED8' : '#3B82F6'}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                );
              })}

            {/* Data Dots + Value & Rise/Drop Indicators */}
            {data.map((d, i) => {
              const cx = getX(i);
              const cy = getY(d.value);
              const prev = i > 0 ? data[i - 1].value : d.value;
              const isRise = i > 0 && d.value > prev;
              const isDrop = i > 0 && d.value < prev;
              const strokeColor = isDrop ? '#D97706' : isRise ? '#059669' : '#1D4ED8';

              return (
                <g key={`pt-${i}`}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="4.5"
                    fill="#FFFFFF"
                    stroke={strokeColor}
                    strokeWidth="2.4"
                  />
                  <text
                    x={cx}
                    y={cy - 9}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill={isDrop ? '#B45309' : isRise ? '#047857' : '#172554'}
                    fontWeight="bold"
                  >
                    {valueFormatter(d.value)}
                    {isRise ? ' ▲' : isDrop ? ' ▼' : ''}
                  </text>
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#1E3A8A"
                    fontWeight="600"
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Compact Legend */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mt-1.5 text-[10px] font-semibold text-blue-900">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-700 inline-block" />
              {primaryLabel}
            </span>
            {secondaryLabel && (
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" />
                {secondaryLabel}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-emerald-700">
              ▲ Montée
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700">
              ▼ Descente
            </span>
          </div>
        </div>
      )}

      {/* Concise Analysis Box */}
      <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-[11px] text-blue-950/90 leading-relaxed">
        {analysis}
      </div>
    </div>
  );
};

/* --------------------------------------------------- DemographicDonutDiagram */

export const DemographicDonutDiagram: React.FC<{
  women: number;
  men: number;
  teenagers: number;
  children: number;
}> = ({ women, men, teenagers, children }) => {
  const total = women + men + teenagers + children;
  const items = [
    { label: 'Femmes', value: women, color: '#1E3A8A' },
    { label: 'Hommes', value: men, color: '#2563EB' },
    { label: 'Adolescents', value: teenagers, color: '#60A5FA' },
    { label: 'Enfants', value: children, color: '#BAE6FD' },
  ];

  const radius = 44;
  const cx = 60;
  const cy = 60;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <div className="p-4 sm:p-5 bg-white border border-blue-200 rounded-2xl flex flex-col justify-between gap-3 print:break-inside-avoid">
      <div>
        <h4 className="text-xs sm:text-sm font-extrabold text-blue-950">
          Diagramme Démographique
        </h4>
        <p className="text-[11px] text-blue-600">
          Répartition des présences Maison de Grâce
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="relative w-28 h-28 shrink-0">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#EFF6FF"
              strokeWidth="16"
            />
            {total > 0 &&
              items.map((item) => {
                if (item.value <= 0) return null;
                const seg = (item.value / total) * circumference;
                const dashOffset = -offsetAcc;
                offsetAcc += seg;
                return (
                  <circle
                    key={item.label}
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke={item.color}
                    strokeWidth="16"
                    strokeDasharray={`${Math.max(1, seg - 2)} ${circumference}`}
                    strokeDashoffset={dashOffset}
                  />
                );
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-lg font-black text-blue-950 tabular-nums leading-none">
              {total}
            </span>
            <span className="text-[9px] font-bold uppercase text-blue-600 mt-0.5">
              Total
            </span>
          </div>
        </div>

        <div className="flex-1 w-full grid grid-cols-2 gap-2 text-[11px]">
          {items.map((item) => {
            const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
            return (
              <div
                key={item.label}
                className="p-2 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between gap-1.5"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-semibold text-blue-950 truncate">{item.label}</span>
                </div>
                <span className="font-bold text-blue-800 tabular-nums shrink-0">
                  {item.value} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
