import React, { useMemo, useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { MASTER_PLAN_COUNTS, PROJECT_INFO } from '../data/kvktData';
import { MasterPlot, MemberHand } from '../types/kvkt';

interface MasterPlanViewProps {
  plots: MasterPlot[];
  onUpdatePlotStatus: (plotId: string, status: MasterPlot['siteStatus']) => void;
  onJumpToHandViewer: (hand: MemberHand) => void;
  isDark?: boolean;
}

type CircleOverlayMode = 'L' | 'R' | 'BOTH' | 'STATUS';
type FilterType = 'ALL' | 'Type-A' | 'Type-B' | 'Type-C' | 'Type-D-L' | 'Type-D-R';

const SITE_STATUSES: MasterPlot['siteStatus'][] = [
  'Not Started',
  'Foundation',
  'Column Erected',
  '1F Beam/Slab',
  'Completed',
];

// CAD palette matched verbatim to Kun Vela & Kun Tara Master Plan (Rev B / Rev C page 2)
const CAD_FILLS: Record<MasterPlot['type'], { light: string; dark: string; strokeLight: string; strokeDark: string; textLight: string; textDark: string }> = {
  'Type-A': {
    light: '#2D2BF0',
    dark: '#2542D4',
    strokeLight: '#17157A',
    strokeDark: '#6366F1',
    textLight: '#FFFFFF',
    textDark: '#FFFFFF',
  },
  'Type-B': {
    light: '#F6D162',
    dark: '#C99E2C',
    strokeLight: '#5C4408',
    strokeDark: '#FDE68A',
    textLight: '#1F1603',
    textDark: '#0F0B02',
  },
  'Type-C': {
    light: '#74EB70',
    dark: '#39A844',
    strokeLight: '#1B4D18',
    strokeDark: '#86EFAC',
    textLight: '#0F2B0D',
    textDark: '#061A08',
  },
  'Type-D': {
    light: '#D972BF',
    dark: '#A94695',
    strokeLight: '#4A1840',
    strokeDark: '#F0ABFC',
    textLight: '#23081D',
    textDark: '#FDF4FF',
  },
};

const STATUS_FILLS: Record<MasterPlot['siteStatus'], string> = {
  'Not Started': '#CBD5E1',
  Foundation: '#F59E0B',
  'Column Erected': '#0EA5E9',
  '1F Beam/Slab': '#6366F1',
  Completed: '#059669',
};

interface PlotShape {
  id: string;
  points: string; // SVG polygon points
  cx: number;
  cy: number;
  r: number; // Circle marker radius
  fontSize?: number;
}

function quad(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number): PlotShape['points'] {
  return `${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)} ${x4.toFixed(1)},${y4.toFixed(1)}`;
}

// Helper to divide a trapezoid strip into N plots horizontally, optionally with custom weight proportions
function stripRow(
  ids: string[],
  xTopL: number,
  xTopR: number,
  yTop: number,
  xBotL: number,
  xBotR: number,
  yBot: number,
  weights?: number[],
  circleR = 11.5,
  fontSize = 8.0,
): PlotShape[] {
  const n = ids.length;
  const wArr = weights && weights.length === n ? weights : ids.map(() => 1);
  const sumW = wArr.reduce((a, b) => a + b, 0);
  let acc = 0;
  return ids.map((id, i) => {
    const t0 = acc / sumW;
    acc += wArr[i];
    const t1 = acc / sumW;
    const x1 = xTopL + (xTopR - xTopL) * t0;
    const x2 = xTopL + (xTopR - xTopL) * t1;
    const x3 = xBotL + (xBotR - xBotL) * t1;
    const x4 = xBotL + (xBotR - xBotL) * t0;
    return {
      id,
      points: quad(x1, yTop, x2, yTop, x3, yBot, x4, yBot),
      cx: (x1 + x2 + x3 + x4) / 4,
      cy: (yTop + yBot) / 2,
      r: circleR,
      fontSize,
    };
  });
}

// Exact CAD geometry for all 110 plots inside viewBox="0 0 1000 720"
function buildMasterPlanShapes(): PlotShape[] {
  const shapes: PlotShape[] = [];

  // --- Row 0: Type-A Waterfront (10 plots: KV-1 angled corner + KV-2..KV-11) ---
  shapes.push({
    id: 'KV-1',
    points: '234,154 256,82 296,134 256,178',
    cx: 262,
    cy: 138,
    r: 12,
    fontSize: 8.6,
  });

  const typeAIds = ['KV-2', 'KV-3', 'KV-5', 'KV-6', 'KV-7', 'KV-8', 'KV-9', 'KV-10', 'KV-11'];
  // Curved northern waterfront profile across KV-2..KV-11
  const topXs = [256, 304, 351, 398, 444, 492, 539, 586, 633, 694];
  const topYs = [82, 71, 69, 71, 56, 54, 62, 69, 72, 82];
  const botXs = [296, 336, 378, 422, 466, 511, 556, 601, 646, 696];
  const botYs = [134, 129, 127, 127, 127, 127, 127, 127, 127, 127];
  typeAIds.forEach((id, i) => {
    const x1 = topXs[i];
    const y1 = topYs[i];
    const x2 = topXs[i + 1];
    const y2 = topYs[i + 1];
    const x3 = botXs[i + 1];
    const y3 = botYs[i + 1];
    const x4 = botXs[i];
    const y4 = botYs[i];
    shapes.push({
      id,
      points: quad(x1, y1, x2, y2, x3, y3, x4, y4),
      cx: (x1 + x2 + x3 + x4) / 4,
      cy: (y1 + y2 + y3 + y4) / 2 + 2,
      r: 12,
      fontSize: 8.6,
    });
  });

  // --- Row 1: KV North Type-B (11 plots: KV-24..KV-12) ---
  shapes.push(
    ...stripRow(
      ['KV-24', 'KV-23', 'KV-21', 'KV-20', 'KV-19', 'KV-18', 'KV-17', 'KV-16', 'KV-15', 'KV-14', 'KV-12'],
      316,
      732,
      148,
      284,
      748,
      184,
      [1.22, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1],
      12,
      8.5,
    ),
  );

  // --- Row 2: KV Mid Type-B (12 plots: KV-25..KV-37) ---
  shapes.push(
    ...stripRow(
      ['KV-25', 'KV-26', 'KV-27', 'KV-28', 'KV-29', 'KV-30', 'KV-32', 'KV-33', 'KV-34', 'KV-35', 'KV-36', 'KV-37'],
      284,
      748,
      184,
      287,
      760,
      221,
      undefined,
      12,
      8.4,
    ),
  );

  // --- Row 3: Boulevard South Type-B (11 plots: KV-50..KV-38) ---
  shapes.push(
    ...stripRow(
      ['KV-50', 'KV-48', 'KV-47', 'KV-46', 'KV-45', 'KV-44', 'KV-43', 'KV-42', 'KV-41', 'KV-39', 'KV-38'],
      303,
      746,
      241,
      308,
      736,
      279,
      undefined,
      12,
      8.4,
    ),
  );

  // Central Vertical N-S Road (36'-0" wide) splits every KT row between x=540..558
  const roadL = 540;
  const roadR = 558;

  // --- Row 4: KT Row 1 (KT-51..59 left | road | KT-60..65 right) ---
  shapes.push(
    ...stripRow(
      ['KT-51', 'KT-52', 'KT-53', 'KT-54', 'KT-55', 'KT-56', 'KT-57', 'KT-59'],
      309,
      roadL,
      280,
      315,
      roadL,
      313,
      [1.15, 1, 1, 1, 1, 1, 1, 1],
      11.5,
      7.4,
    ),
  );
  shapes.push(
    ...stripRow(
      ['KT-60', 'KT-61', 'KT-62', 'KT-63', 'KT-64', 'KT-65'],
      roadR,
      734,
      280,
      roadR,
      723,
      313,
      undefined,
      11.5,
      7.4,
    ),
  );

  // --- Row 5: KT Row 2 (KT-79..72 left | road | KT-71..66 right) ---
  shapes.push(
    ...stripRow(
      ['KT-79', 'KT-78', 'KT-77', 'KT-75', 'KT-74', 'KT-73', 'KT-72'],
      320,
      roadL,
      328,
      326,
      roadL,
      359,
      undefined,
      11.2,
      7.6,
    ),
  );
  shapes.push(
    ...stripRow(
      ['KT-71', 'KT-70', 'KT-69', 'KT-68', 'KT-66'],
      roadR,
      718,
      328,
      roadR,
      707,
      359,
      [1, 1, 1, 1, 1.15],
      11.2,
      7.6,
    ),
  );

  // --- Row 6: KT Row 3 (KT-80..87 left | road | KT-88..92 right) ---
  shapes.push(
    ...stripRow(
      ['KT-80', 'KT-81', 'KT-82', 'KT-83', 'KT-84', 'KT-86', 'KT-87'],
      326,
      roadL,
      359,
      332,
      roadL,
      392,
      undefined,
      11.2,
      7.6,
    ),
  );
  shapes.push(
    ...stripRow(
      ['KT-88', 'KT-89', 'KT-90', 'KT-91', 'KT-92'],
      roadR,
      707,
      359,
      roadR,
      697,
      392,
      [1, 1, 1, 1, 1.12],
      11.2,
      7.6,
    ),
  );

  // --- Row 7: KT Row 4 (KT-104..98 left | road | KT-97..93 right) ---
  shapes.push(
    ...stripRow(
      ['KT-104', 'KT-102', 'KT-101', 'KT-100', 'KT-99', 'KT-98'],
      339,
      roadL,
      411,
      347,
      roadL,
      446,
      [1.42, 1, 1, 1, 1, 1],
      11.2,
      7.3,
    ),
  );
  shapes.push(
    ...stripRow(
      ['KT-97', 'KT-96', 'KT-95', 'KT-93'],
      roadR,
      690,
      411,
      roadR,
      679,
      446,
      [1, 1, 1, 1.12],
      11.2,
      7.3,
    ),
  );

  // --- Row 8: KT Row 5 (KT-105..110 left | road | KT-111..115 right) ---
  shapes.push(
    ...stripRow(
      ['KT-105', 'KT-106', 'KT-107', 'KT-108', 'KT-109', 'KT-110'],
      347,
      roadL,
      446,
      366,
      roadL,
      482,
      [1.3, 1, 1, 1, 1, 1],
      10.8,
      7.1,
    ),
  );
  shapes.push(
    ...stripRow(
      ['KT-111', 'KT-113', 'KT-114', 'KT-115'],
      roadR,
      679,
      446,
      roadR,
      667,
      482,
      [1, 1, 1, 1.05],
      10.8,
      7.1,
    ),
  );

  // --- Row 9: KT Row 6 (KT-124..119 left | road | KT-118..116 right) ---
  shapes.push(
    ...stripRow(
      ['KT-124', 'KT-123', 'KT-122', 'KT-120', 'KT-119'],
      384,
      roadL,
      495,
      408,
      roadL,
      526,
      undefined,
      10.8,
      7.0,
    ),
  );
  shapes.push(
    ...stripRow(
      ['KT-118', 'KT-117', 'KT-116'],
      roadR,
      659,
      495,
      roadR,
      648,
      526,
      undefined,
      10.8,
      7.0,
    ),
  );

  return shapes;
}

const MASTER_PLAN_SHAPES = buildMasterPlanShapes();

// Horizontal ripple dashes inside the northern lake matching the CAD sheet
const WATER_RIPPLES: { x1: number; x2: number; y: number }[] = [
  { x1: 185, x2: 245, y: 28 },
  { x1: 258, x2: 332, y: 24 },
  { x1: 198, x2: 268, y: 40 },
  { x1: 280, x2: 356, y: 38 },
  { x1: 392, x2: 465, y: 32 },
  { x1: 482, x2: 538, y: 36 },
  { x1: 188, x2: 252, y: 55 },
  { x1: 274, x2: 336, y: 53 },
  { x1: 416, x2: 498, y: 44 },
  { x1: 562, x2: 632, y: 48 },
  { x1: 642, x2: 706, y: 42 },
  { x1: 178, x2: 236, y: 74 },
  { x1: 172, x2: 224, y: 94 },
  { x1: 168, x2: 215, y: 114 },
  { x1: 164, x2: 205, y: 132 },
  { x1: 182, x2: 220, y: 148 },
  { x1: 584, x2: 658, y: 58 },
];

export const MasterPlanView: React.FC<MasterPlanViewProps> = ({
  plots,
  onUpdatePlotStatus,
  onJumpToHandViewer,
  isDark = false,
}) => {
  const [filterType, setFilterType] = useState<FilterType>('ALL');
  const [circleMode, setCircleMode] = useState<CircleOverlayMode>('L');
  const [selectedPlotId, setSelectedPlotId] = useState<string>('KT-66');
  const [hoveredPlotId, setHoveredPlotId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const plotMap = useMemo(() => {
    const map = new Map<string, MasterPlot>();
    plots.forEach((p) => map.set(p.id, p));
    return map;
  }, [plots]);

  const selectedPlot = plotMap.get(selectedPlotId) || plots[0];
  const hoveredPlot = hoveredPlotId ? plotMap.get(hoveredPlotId) : undefined;

  const typeDStats = useMemo(() => {
    const dPlots = plots.filter((p) => p.type === 'Type-D');
    const byStatus: Record<MasterPlot['siteStatus'], number> = {
      'Not Started': 0,
      Foundation: 0,
      'Column Erected': 0,
      '1F Beam/Slab': 0,
      Completed: 0,
    };
    dPlots.forEach((p) => {
      byStatus[p.siteStatus] += 1;
    });
    return byStatus;
  }, [plots]);

  const isHighlighted = (p: MasterPlot) => {
    const matchesSearch = !search.trim() || p.id.toLowerCase().includes(search.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (filterType === 'ALL') return true;
    if (filterType === 'Type-D-L') return p.type === 'Type-D' && p.hand === 'L';
    if (filterType === 'Type-D-R') return p.type === 'Type-D' && p.hand === 'R';
    return p.type === filterType;
  };

  const shouldDrawCircle = (p: MasterPlot) => {
    if (p.type !== 'Type-D') return false;
    if (circleMode === 'L') return p.hand === 'L';
    if (circleMode === 'R') return p.hand === 'R';
    if (circleMode === 'BOTH') return true;
    return false;
  };

  const sheetBg = isDark ? '#0E1623' : '#FFFFFF';
  const sheetBorder = isDark ? '#243247' : '#CBD5E1';
  const roadColor = isDark ? '#2A3649' : '#FFFFFF';
  const roadEdge = isDark ? '#475569' : '#64748B';
  const innerRoadGrey = isDark ? '#334155' : '#94A3B8';
  const boulevardBrown = isDark ? '#784F1E' : '#A97128';
  const blueRingRoad = isDark ? '#2A2F7A' : '#3232A8';
  const labelInk = isDark ? '#E2E8F0' : '#0F172A';
  const subLabelInk = isDark ? '#94A3B8' : '#334155';

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Kun Vela &amp; Kun Tara — Master Plan ({PROJECT_INFO.totalPlots} Plots)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Scaled to official Rev C (Type-D L) &amp; Rev B (Type-D R) Master Plan sheet · Site Area {PROJECT_INFO.siteAreaAcres} acres
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find plot (e.g. KT-66)"
            className="w-40 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
          />

          <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
            {([
              { id: 'L', label: 'L Circled (Rev C)' },
              { id: 'R', label: 'R Circled (Rev B)' },
              { id: 'BOTH', label: 'Both L/R' },
              { id: 'STATUS', label: 'Site Status' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setCircleMode(m.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  circleMode === m.id
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-0.5 p-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
            {([
              { id: 'ALL', label: `All` },
              { id: 'Type-A', label: `A` },
              { id: 'Type-B', label: `B` },
              { id: 'Type-C', label: `C` },
              { id: 'Type-D-L', label: `D-L` },
              { id: 'Type-D-R', label: `D-R` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  filterType === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Type-D Site Progress Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-px rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
        {SITE_STATUSES.map((st) => (
          <div key={st} className="bg-white dark:bg-slate-900 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: STATUS_FILLS[st] }} />
              {st}
            </div>
            <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {typeDStats[st]} <span className="text-xs font-sans font-normal text-slate-500">/ 42</span>
            </div>
          </div>
        ))}
      </div>

      {/* CAD Master Plan Sheet + Plot Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div
          className="xl:col-span-9 rounded-lg border overflow-hidden relative"
          style={{ backgroundColor: sheetBg, borderColor: sheetBorder }}
        >
          {/* Floating hover readout inside drawing corner */}
          {hoveredPlot && (
            <div className="pointer-events-none absolute top-3 left-3 z-10 rounded border border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-2.5 py-1.5 text-[11px] shadow-sm">
              <span className="font-mono font-bold text-slate-900 dark:text-white">{hoveredPlot.id}</span>
              <span className="mx-1.5 text-slate-400">·</span>
              <span className="text-slate-600 dark:text-slate-300">
                {hoveredPlot.type}
                {hoveredPlot.hand ? ` (${hoveredPlot.hand})` : ''}
              </span>
              <span className="mx-1.5 text-slate-400">·</span>
              <span className="font-medium text-amber-700 dark:text-amber-300">{hoveredPlot.siteStatus}</span>
            </div>
          )}

          <svg
            viewBox="0 0 1000 720"
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Kun Vela and Kun Tara Master Plan — 110 Plots"
          >
            <defs>
              {/* Diagonal hatch pattern for Commercial Area matching CAD sheet */}
              <pattern
                id="commercialHatch"
                width="7"
                height="7"
                patternTransform="rotate(42)"
                patternUnits="userSpaceOnUse"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="7"
                  stroke={isDark ? '#38BDF8' : '#0EA5E9'}
                  strokeWidth="1.3"
                  strokeOpacity={isDark ? '0.45' : '0.65'}
                />
              </pattern>
            </defs>

            {/* Clean sheet background */}
            <rect x="0" y="0" width="1000" height="720" fill={sheetBg} />

            {/* ================= NORTHERN WATERFRONT / LAKE ================= */}
            <path
              d="M 155,14 L 724,14 C 724,48 688,78 656,79 C 600,79 560,55 496,53 C 425,51 392,73 330,72 C 285,71 262,76 254,84 C 242,102 224,158 205,164 C 176,172 152,148 164,116 C 178,78 212,66 155,14 Z"
              fill={isDark ? '#12263A' : '#EBF7FE'}
              stroke={isDark ? '#38BDF8' : '#475569'}
              strokeWidth="1.1"
            />
            {WATER_RIPPLES.map((r, i) => (
              <line
                key={i}
                x1={r.x1}
                y1={r.y}
                x2={r.x2}
                y2={r.y}
                stroke={isDark ? '#38BDF8' : '#0284C7'}
                strokeWidth="0.9"
                strokeDasharray="6 4"
                strokeOpacity={isDark ? '0.42' : '0.55'}
              />
            ))}

            {/* Northeast small jetty / pier dock & landscape trees */}
            <g opacity="0.8">
              <line x1="696" y1="68" x2="736" y2="54" stroke={roadEdge} strokeWidth="2.2" />
              <rect
                x="728"
                y="45"
                width="14"
                height="12"
                transform="rotate(-20 735 51)"
                fill={isDark ? '#334155' : '#E2E8F0'}
                stroke={roadEdge}
                strokeWidth="1"
              />
              <circle cx="712" cy="86" r="10" fill={isDark ? '#1E5631' : '#95E192'} stroke={isDark ? '#4ADE80' : '#166534'} strokeWidth="0.9" opacity="0.7" />
              <circle cx="722" cy="95" r="7" fill={isDark ? '#1E5631' : '#95E192'} stroke={isDark ? '#4ADE80' : '#166534'} strokeWidth="0.9" opacity="0.7" />
            </g>

            {/* ================= OUTER CURVED PERIMETER ROAD ================= */}
            {/* West curving approach road -> South Roundabout -> East highway */}
            <path
              d="M 110,174 L 182,174 C 242,174 268,214 282,272 L 320,450 C 338,530 374,568 456,604 L 568,654"
              fill="none"
              stroke={roadEdge}
              strokeWidth="28"
              strokeLinecap="round"
            />
            <path
              d="M 110,174 L 182,174 C 242,174 268,214 282,272 L 320,450 C 338,530 374,568 456,604 L 568,654"
              fill="none"
              stroke={roadColor}
              strokeWidth="24"
              strokeLinecap="round"
            />
            {/* East curving perimeter road */}
            <path
              d="M 622,654 C 655,612 688,546 720,454 L 778,284 C 804,218 824,186 910,126 L 948,100"
              fill="none"
              stroke={roadEdge}
              strokeWidth="28"
              strokeLinecap="round"
            />
            <path
              d="M 622,654 C 655,612 688,546 720,454 L 778,284 C 804,218 824,186 910,126 L 948,100"
              fill="none"
              stroke={roadColor}
              strokeWidth="24"
              strokeLinecap="round"
            />
            {/* Subtle lane centerlines on outer roads */}
            <path
              d="M 110,174 L 182,174 C 242,174 268,214 282,272 L 320,450 C 338,530 374,568 456,604 L 568,654"
              fill="none"
              stroke={roadEdge}
              strokeWidth="0.9"
              strokeDasharray="10 8"
              opacity="0.65"
            />
            <path
              d="M 622,654 C 655,612 688,546 720,454 L 778,284 C 804,218 824,186 910,126 L 948,100"
              fill="none"
              stroke={roadEdge}
              strokeWidth="0.9"
              strokeDasharray="10 8"
              opacity="0.65"
            />

            {/* Southwest spur road */}
            <path
              d="M 484,616 L 444,650"
              fill="none"
              stroke={roadEdge}
              strokeWidth="12"
            />
            <path
              d="M 484,616 L 444,650"
              fill="none"
              stroke={roadColor}
              strokeWidth="9.5"
            />

            {/* South Entrance Roundabout */}
            <path d="M 588,686 L 580,716" fill="none" stroke={roadEdge} strokeWidth="26" />
            <path d="M 588,686 L 580,716" fill="none" stroke={roadColor} strokeWidth="22" />
            <circle cx="598" cy="666" r="24" fill={roadColor} stroke={roadEdge} strokeWidth="1.6" />
            <circle cx="598" cy="666" r="10.5" fill={isDark ? '#1E293B' : '#F1F5F9'} stroke={roadEdge} strokeWidth="1.4" />

            {/* ================= GREEN BUFFER STRIPS ================= */}
            {/* NW shoreline green pocket */}
            <polygon points="222,160 250,156 266,174 234,174" fill={isDark ? '#166534' : '#32CD32'} opacity="0.85" />
            {/* NE green strip behind KV-11 */}
            <polygon points="694,95 728,125 696,127" fill={isDark ? '#166534' : '#32CD32'} opacity="0.82" />
            {/* West & East green shoulders */}
            <polygon points="266,184 284,184 286,221 278,221" fill={isDark ? '#166534' : '#4ADE80'} opacity="0.85" />
            <polygon points="287,241 303,241 308,279 298,279" fill={isDark ? '#166534' : '#4ADE80'} opacity="0.85" />
            <polygon points="746,241 756,241 744,279 736,279" fill={isDark ? '#166534' : '#4ADE80'} opacity="0.85" />

            {/* Red/terracotta gate & infra strips along KT shoulders */}
            <polygon points="287,221 298,221 303,241 291,241" fill="#DC2626" opacity="0.85" />
            <polygon points="750,221 762,221 756,241 746,241" fill="#DC2626" opacity="0.85" />
            <polygon points="330,411 339,411 347,446 336,446" fill="#DC2626" opacity="0.8" />
            <polygon points="690,411 702,411 690,446 679,446" fill="#DC2626" opacity="0.8" />

            {/* Outer green drainage border framing KT subdivision */}
            <path
              d="M 297,279 L 309,279 L 366,482 C 378,510 398,526 420,528 L 386,528 C 362,516 346,496 338,468 Z"
              fill={isDark ? '#14532D' : '#16A34A'}
              opacity="0.85"
            />
            <path
              d="M 736,279 L 746,279 L 680,484 C 668,512 652,528 634,530 L 648,526 L 690,446 Z"
              fill={isDark ? '#14532D' : '#16A34A'}
              opacity="0.85"
            />

            {/* ================= SITE INTERNAL ROAD NETWORK ================= */}
            {/* Blue 40'-0" road framing Type-A and upper Type-B rows */}
            <path
              d="M 256,178 L 296,127 L 744,127 L 784,186 L 762,221 L 748,184 L 732,148 L 316,148 L 284,184 L 266,184 Z"
              fill={blueRingRoad}
              stroke={isDark ? '#818CF8' : '#1E1B4B'}
              strokeWidth="0.9"
            />
            <text
              x="496"
              y="140"
              textAnchor="middle"
              fontSize="7"
              fontFamily="JetBrains Mono, monospace"
              fill="#CBD5E1"
              opacity="0.9"
            >
              40&apos;-0&quot;
            </text>

            {/* Main Brown East–West Boulevard (between KV-25..37 and KV-50..38) */}
            <polygon points="287,221 762,221 756,241 291,241" fill={boulevardBrown} stroke="#5C3B10" strokeWidth="0.9" />
            <line x1="291" y1="231" x2="758" y2="231" stroke="#FDE68A" strokeWidth="0.8" strokeDasharray="8 6" opacity="0.55" />

            {/* Lower Brown East–West Road (between KT-80..92 and KT-104..93) */}
            <polygon points="332,392 697,392 690,411 339,411" fill={boulevardBrown} stroke="#5C3B10" strokeWidth="0.9" />
            <line x1="337" y1="401.5" x2="692" y2="401.5" stroke="#FDE68A" strokeWidth="0.8" strokeDasharray="8 6" opacity="0.55" />

            {/* Grey-Slate Horizontal Roads (below Row 4 and below Row 8) */}
            <polygon points="315,313 723,313 718,328 320,328" fill={innerRoadGrey} stroke={roadEdge} strokeWidth="0.7" />
            <polygon points="366,482 667,482 659,495 384,495" fill={innerRoadGrey} stroke={roadEdge} strokeWidth="0.7" />

            {/* Grey-Slate Central Vertical Road (36'-0" wide) running N–S through KT */}
            <rect x="540" y="279" width="18" height="252" fill={innerRoadGrey} stroke={roadEdge} strokeWidth="0.7" />
            <text
              x="549"
              y="398"
              textAnchor="middle"
              fontSize="6.5"
              fontFamily="JetBrains Mono, monospace"
              fill={isDark ? '#E2E8F0' : '#0F172A'}
              transform="rotate(-90 549 398)"
              opacity="0.8"
            >
              36&apos;-0&quot;
            </text>

            {/* ================= COMMERCIAL AREA (1.3 acres · 7%) ================= */}
            <path
              d="M 412,534 L 648,534 C 632,576 614,614 584,638 C 520,618 448,582 412,534 Z"
              fill={isDark ? '#0B2434' : '#F0F9FF'}
              stroke={isDark ? '#38BDF8' : '#0284C7'}
              strokeWidth="1.2"
            />
            <path
              d="M 412,534 L 648,534 C 632,576 614,614 584,638 C 520,618 448,582 412,534 Z"
              fill="url(#commercialHatch)"
            />
            <text
              x="558"
              y="568"
              textAnchor="middle"
              fontSize="11"
              fontStyle="italic"
              fontWeight="600"
              fill={isDark ? '#BAE6FD' : '#0F172A'}
              letterSpacing="0.06em"
            >
              COMMERCIAL AREA
            </text>

            {/* ================= ALL 110 INTERACTIVE PLOTS ================= */}
            {MASTER_PLAN_SHAPES.map((shape) => {
              const p = plotMap.get(shape.id);
              if (!p) return null;
              const active = isHighlighted(p);
              const isSel = p.id === selectedPlotId;
              const isHov = p.id === hoveredPlotId;
              const palette = CAD_FILLS[p.type];
              const drawCircle = shouldDrawCircle(p);

              const fillColor =
                circleMode === 'STATUS' && p.type === 'Type-D'
                  ? STATUS_FILLS[p.siteStatus]
                  : isDark
                  ? palette.dark
                  : palette.light;
              const strokeColor = isSel
                ? '#F59E0B'
                : isDark
                ? palette.strokeDark
                : palette.strokeLight;
              const textColor =
                circleMode === 'STATUS' && p.type === 'Type-D'
                  ? p.siteStatus === 'Not Started'
                    ? '#1E293B'
                    : '#FFFFFF'
                  : isDark
                  ? palette.textDark
                  : palette.textLight;

              return (
                <g
                  key={shape.id}
                  onClick={() => setSelectedPlotId(shape.id)}
                  onMouseEnter={() => setHoveredPlotId(shape.id)}
                  onMouseLeave={() => setHoveredPlotId((cur) => (cur === shape.id ? null : cur))}
                  className="cursor-pointer transition-opacity duration-150"
                  style={{ opacity: active ? 1 : 0.16 }}
                >
                  <polygon
                    points={shape.points}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={isSel ? 2.6 : isHov ? 1.9 : 0.9}
                  />

                  {/* CAD circle marker on Type-D plots matching Rev C (L) / Rev B (R) */}
                  {drawCircle && (
                    <circle
                      cx={shape.cx}
                      cy={shape.cy}
                      r={shape.r}
                      fill={isDark ? 'rgba(0,0,0,0.28)' : 'rgba(80,20,70,0.18)'}
                      stroke={isDark ? '#FFFFFF' : '#111827'}
                      strokeWidth="1.45"
                    />
                  )}

                  {/* Small emerald dot if plot is active/completed on site */}
                  {circleMode !== 'STATUS' && p.type === 'Type-D' && p.siteStatus !== 'Not Started' && (
                    <circle
                      cx={shape.cx + shape.r - 1}
                      cy={shape.cy - shape.r + 2}
                      r={2.8}
                      fill={STATUS_FILLS[p.siteStatus]}
                      stroke="#FFFFFF"
                      strokeWidth="0.7"
                    />
                  )}

                  {/* Subtle amber indicator on KT-66 (special PC6 6-pile cap) */}
                  {p.id === 'KT-66' && (
                    <circle
                      cx={shape.cx + 12}
                      cy={shape.cy + 10}
                      r={3}
                      fill="#F59E0B"
                      stroke="#0F172A"
                      strokeWidth="0.7"
                    />
                  )}

                  <text
                    x={shape.cx}
                    y={shape.cy + 2.6}
                    textAnchor="middle"
                    fontSize={shape.fontSize || 7.5}
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight={isSel ? '700' : '600'}
                    fill={textColor}
                    pointerEvents="none"
                  >
                    {p.id}
                  </text>
                </g>
              );
            })}

            {/* ================= COMPASS ROSE (Top Right, matching CAD tilt) ================= */}
            <g transform="translate(838, 86) rotate(-10)">
              <circle cx="0" cy="0" r="21" fill="none" stroke={labelInk} strokeWidth="1.1" />
              <circle cx="0" cy="0" r="16" fill="none" stroke={labelInk} strokeWidth="0.6" opacity="0.65" />
              <polygon points="0,-30 -7,2 0,-3" fill={labelInk} />
              <polygon points="0,-30 7,2 0,-3" fill="none" stroke={labelInk} strokeWidth="1.1" />
              <polygon points="0,24 -5,0 0,3" fill="none" stroke={labelInk} strokeWidth="0.9" />
              <polygon points="0,24 5,0 0,3" fill={labelInk} opacity="0.55" />
              <line x1="-25" y1="0" x2="25" y2="0" stroke={labelInk} strokeWidth="0.9" />
              <text
                x="0"
                y="-34"
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fill={labelInk}
              >
                N
              </text>
            </g>

            {/* ================= SHEET LEGENDS (Bottom-Left) ================= */}
            <g transform="translate(56, 560)">
              <text x="0" y="0" fontSize="14" fontWeight="700" fill={labelInk}>
                Legends
              </text>
              <line x1="0" y1="6" x2="54" y2="6" stroke={labelInk} strokeWidth="1" />

              {[
                { label: `Type-A = ${MASTER_PLAN_COUNTS['Type-A']} plots`, color: isDark ? CAD_FILLS['Type-A'].dark : CAD_FILLS['Type-A'].light },
                { label: `Type-B = ${MASTER_PLAN_COUNTS['Type-B']} plots (80' × 80')`, color: isDark ? CAD_FILLS['Type-B'].dark : CAD_FILLS['Type-B'].light },
                { label: `Type-C = ${MASTER_PLAN_COUNTS['Type-C']} plots (80' × 60')`, color: isDark ? CAD_FILLS['Type-C'].dark : CAD_FILLS['Type-C'].light },
                { label: `Type-D = ${MASTER_PLAN_COUNTS['Type-D']} plots (60' × 60')`, color: isDark ? CAD_FILLS['Type-D'].dark : CAD_FILLS['Type-D'].light },
              ].map((item, idx) => (
                <g key={item.label} transform={`translate(0, ${26 + idx * 24})`}>
                  <circle cx="6" cy="-4" r="6" fill={item.color} stroke={labelInk} strokeWidth="0.9" />
                  <text x="20" y="0" fontSize="11.5" fontFamily="Plus Jakarta Sans, sans-serif" fill={subLabelInk}>
                    {item.label}
                  </text>
                </g>
              ))}

              <line x1="18" y1="108" x2="148" y2="108" stroke="#DC2626" strokeWidth="1.2" />
              <text x="20" y="124" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill={labelInk}>
                Total = {PROJECT_INFO.totalPlots} plots
              </text>

              <g transform="translate(0, 144)">
                <circle cx="6" cy="-4" r="6" fill="rgba(217,114,191,0.35)" stroke={labelInk} strokeWidth="1.3" />
                <text x="20" y="0" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif" fill={subLabelInk}>
                  Circled = {circleMode === 'L' ? 'Type-D (L) · 22 plots' : circleMode === 'R' ? 'Type-D (R) · 20 plots' : circleMode === 'BOTH' ? 'All Type-D · 42 plots' : 'Site Status Fill'}
                </text>
              </g>
            </g>

            {/* ================= AREA BREAKDOWN TABLE (Bottom-Right) ================= */}
            <g transform="translate(768, 594)" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fill={subLabelInk}>
              {[
                ['SITE AREA', '= 20.7 acres', ''],
                ['PLOTS AREA', '= 14.8 acres', '(71 %)'],
                ['ROAD & DRAIN', '=  4.0 acres', '(19 %)'],
                ['GREEN, GATE', '=  0.6 acres', '( 3 %)'],
                ['& INFRA AREA', '', ''],
                ['COMMERCIAL AREA', '=  1.3 acres', '( 7 %)'],
              ].map(([k, v, pct], i) => (
                <g key={k} transform={`translate(0, ${i * 17})`}>
                  <text x="0" y="0" fill={labelInk} fontWeight={i === 0 ? '700' : '500'}>
                    {k}
                  </text>
                  <text x="108" y="0">
                    {v}
                  </text>
                  <text x="192" y="0" fill={labelInk}>
                    {pct}
                  </text>
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* Plot Detail Inspector */}
        {selectedPlot && (
          <div className="xl:col-span-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-amber-600" />
                  Selected Plot
                </div>
                <h3 className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-0.5">
                  {selectedPlot.id}
                </h3>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full border border-slate-900/30"
                    style={{ backgroundColor: CAD_FILLS[selectedPlot.type].light }}
                  />
                  {selectedPlot.type}
                  {selectedPlot.hand ? ` (${selectedPlot.hand})` : ''} · {selectedPlot.areaLabel}
                </div>
              </div>
            </div>

            {selectedPlot.specialNote && (
              <div className="rounded-md border border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                {selectedPlot.specialNote}
              </div>
            )}

            <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                On-Site Construction Status
              </label>
              <div className="space-y-1">
                {SITE_STATUSES.map((st) => {
                  const active = selectedPlot.siteStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdatePlotStatus(selectedPlot.id, st)}
                      className={`w-full flex items-center gap-2 text-left px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: STATUS_FILLS[st] }}
                      />
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedPlot.type === 'Type-D' && selectedPlot.hand && (
              <button
                type="button"
                onClick={() => onJumpToHandViewer(selectedPlot.hand!)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 px-3 py-2 text-xs font-semibold text-white dark:text-slate-950 transition-colors"
              >
                Inspect Type-D ({selectedPlot.hand}) in 3D &amp; Plan
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex justify-between tabular-nums">
                <span>Type-D (L) plots</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">22 (Rev C)</span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span>Type-D (R) plots</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">20 (Rev B)</span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span>Type-B / Type-C / Type-A</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">35 / 23 / 10</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
