import React, { useState } from 'react';
import {
  getGeometryForHand,
  getMemberStatusColor,
} from '../data/kvktData';
import {
  GeometryBox,
  MemberHand,
  ProductionMember,
} from '../types/kvkt';

type PlanLevel = 'COLUMN' | 'BEAM_1F' | 'SLAB_1F' | 'BEAM_RF' | 'SLAB_RF';

interface Plan2DViewerProps {
  members: ProductionMember[];
  selectedMemberId: string | null;
  onSelectMember: (memberId: string | null) => void;
  handView: 'L' | 'R' | 'BOTH';
  colorMode: 'status' | 'category';
  isDark: boolean;
}

const PLAN_TABS: { id: PlanLevel; label: string; drawingRef: string }[] = [
  { id: 'COLUMN', label: 'Column Plan', drawingRef: 'ST-206 / ST-207' },
  { id: 'BEAM_1F', label: '1F Beam & Stair', drawingRef: 'ST-212' },
  { id: 'SLAB_1F', label: '1F Slab Plan', drawingRef: 'ST-214' },
  { id: 'BEAM_RF', label: 'RF Beam Plan', drawingRef: 'ST-213' },
  { id: 'SLAB_RF', label: 'RF Slab Plan', drawingRef: 'ST-215' },
];

export const Plan2DViewer: React.FC<Plan2DViewerProps> = ({
  members,
  selectedMemberId,
  onSelectMember,
  handView,
  colorMode,
  isDark,
}) => {
  const [planLevel, setPlanLevel] = useState<PlanLevel>('BEAM_1F');
  const memberMap = new Map(members.map((m) => [m.id, m]));

  const filterForLevel = (boxes: GeometryBox[]): GeometryBox[] => {
    switch (planLevel) {
      case 'COLUMN':
        return boxes.filter((b) => b.category === 'Column');
      case 'BEAM_1F':
        return boxes.filter(
          (b) => b.category === '1F Beam' || b.category === 'PC Stair' || b.category === 'Bathtray' || b.category === 'Column',
        );
      case 'SLAB_1F':
        return boxes.filter((b) => b.category === 'PC Slab(1F)' || b.category === 'Bathtray' || b.category === 'Column');
      case 'BEAM_RF':
        return boxes.filter((b) => b.category === 'RF Beam' || b.category === 'Column');
      case 'SLAB_RF':
        return boxes.filter((b) => b.category === 'PC Slab(RF)' || b.category === 'Column');
    }
  };

  const renderSinglePlan = (hand: MemberHand) => {
    const boxes = filterForLevel(getGeometryForHand(hand));
    // Grid coordinates matching exact shop drawing rev B (R) / rev C (L)
    const gridX =
      hand === 'R'
        ? [
            { label: 'A', x: 0 },
            { label: 'B', x: 5900 },
            { label: 'C', x: 12300 },
          ]
        : [
            { label: 'A', x: 0 },
            { label: 'B', x: 6400 },
            { label: 'C', x: 12300 },
          ];
    const gridZ = [
      { label: '1', z: 0 },
      { label: '2', z: 5200 },
      { label: '3', z: 10500 },
      { label: '4', z: 12300 },
    ];

    // ViewBox in mm with generous margin for dimension lines & grid bubbles
    const vx = -2600;
    const vy = -2200;
    const vw = 17500;
    const vh = 16400;

    return (
      <div
        key={hand}
        className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-3"
      >
        <div className="mb-2 flex items-center justify-between text-xs">
          <div className="font-semibold text-slate-900 dark:text-white">
            Type-D ({hand}) — {hand === 'L' ? '22 Units · Rev C' : '20 Units · Rev B'}
          </div>
          <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {hand === 'R' ? 'A–B 5,900 · B–C 6,400 · +1,050' : '+1,050 · A–B 6,400 · B–C 5,900'}
          </div>
        </div>

        <svg
          viewBox={`${vx} ${vy} ${vw} ${vh}`}
          className="w-full h-auto max-h-[500px] select-none rounded bg-slate-50 dark:bg-[#0B111B]"
        >
          {/* Architectural Grid Lines */}
          {gridX.map((gx) => (
            <g key={`gx-${gx.label}`}>
              <line
                x1={gx.x}
                y1={-1200}
                x2={gx.x}
                y2={13400}
                stroke={isDark ? '#334155' : '#CBD5E1'}
                strokeWidth={28}
                strokeDasharray="240 160"
              />
              <circle
                cx={gx.x}
                cy={-1550}
                r={390}
                fill={isDark ? '#1E293B' : '#FFFFFF'}
                stroke={isDark ? '#64748B' : '#475569'}
                strokeWidth={36}
              />
              <text
                x={gx.x}
                y={-1550}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={380}
                fontWeight={700}
                fontFamily="JetBrains Mono, monospace"
                fill={isDark ? '#E2E8F0' : '#0F172A'}
              >
                {gx.label}
              </text>
            </g>
          ))}

          {gridZ.map((gz) => (
            <g key={`gz-${gz.label}`}>
              <line
                x1={-1800}
                y1={gz.z}
                x2={14000}
                y2={gz.z}
                stroke={isDark ? '#334155' : '#CBD5E1'}
                strokeWidth={28}
                strokeDasharray="240 160"
              />
              <circle
                cx={-2050}
                cy={gz.z}
                r={390}
                fill={isDark ? '#1E293B' : '#FFFFFF'}
                stroke={isDark ? '#64748B' : '#475569'}
                strokeWidth={36}
              />
              <text
                x={-2050}
                y={gz.z}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={380}
                fontWeight={700}
                fontFamily="JetBrains Mono, monospace"
                fill={isDark ? '#E2E8F0' : '#0F172A'}
              >
                {gz.label}
              </text>
            </g>
          ))}

          {/* Overall 12,300mm Dimension lines */}
          <text
            x={6150}
            y={-750}
            textAnchor="middle"
            fontSize={310}
            fontFamily="JetBrains Mono, monospace"
            fill={isDark ? '#94A3B8' : '#475569'}
          >
            12,300 mm
          </text>

          {/* Render slabs / bathtrays / stairs first, then beams, then columns on top */}
          {[
            ...boxes.filter((b) => b.kind === 'slab' || b.kind === 'bathtray' || b.kind === 'stair'),
            ...boxes.filter((b) => b.kind === 'beam'),
            ...boxes.filter((b) => b.kind === 'column'),
          ].map((box) => {
            const memberId = `${hand}:${box.mark}`;
            const member = memberMap.get(memberId);
            const isSelected = selectedMemberId === memberId;
            const hasSelection = Boolean(selectedMemberId);
            const fill = getMemberStatusColor(member, colorMode, isSelected, isDark);

            // Slightly thicken beams in 2D plan so they're super easy to click and read
            const drawW = box.kind === 'beam' ? Math.max(box.w, 420) : Math.max(box.w, 460);
            const drawD = box.kind === 'beam' ? Math.max(box.d, 420) : Math.max(box.d, 460);
            const isHoriz = drawW >= drawD;

            const showLabel =
              box.kind === 'column' ||
              box.kind === 'bathtray' ||
              box.kind === 'stair' ||
              box.kind === 'slab' ||
              (box.kind === 'beam' && (planLevel === 'BEAM_1F' || planLevel === 'BEAM_RF'));

            const opacity = isSelected ? 1 : hasSelection ? 0.28 : box.kind === 'slab' ? 0.72 : 0.94;

            return (
              <g
                key={box.id}
                onClick={() => onSelectMember(isSelected ? null : memberId)}
                style={{ cursor: 'pointer', opacity, transition: 'opacity 150ms ease' }}
              >
                <rect
                  x={box.x - drawW / 2}
                  y={box.z - drawD / 2}
                  width={drawW}
                  height={drawD}
                  rx={box.kind === 'column' ? 40 : 25}
                  fill={fill}
                  stroke={isSelected ? '#FEF08A' : isDark ? '#0F172A' : '#FFFFFF'}
                  strokeWidth={isSelected ? 110 : 35}
                />
                {showLabel && (
                  <text
                    x={box.x}
                    y={box.z}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={box.kind === 'column' ? 245 : box.kind === 'slab' ? 225 : 210}
                    fontWeight={isSelected ? 700 : 600}
                    fontFamily="JetBrains Mono, monospace"
                    fill={
                      isSelected
                        ? '#0F172A'
                        : member?.reportPending
                        ? isDark
                          ? '#94A3B8'
                          : '#475569'
                        : '#FFFFFF'
                    }
                    transform={
                      box.kind === 'beam' && !isHoriz ? `rotate(-90 ${box.x} ${box.z})` : undefined
                    }
                    pointerEvents="none"
                  >
                    {box.mark}
                  </text>
                )}
                <title>
                  {hand} · {box.mark} ({box.category}) — Prod: {member?.totalProd ?? 0}/{member?.reqQty ?? 0} · Del:{' '}
                  {member?.totalDelivery ?? 0}
                </title>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Level selector tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
          {PLAN_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPlanLevel(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                planLevel === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          Ref: {PLAN_TABS.find((t) => t.id === planLevel)?.drawingRef}
        </div>
      </div>

      {/* Side-by-side L / R or single plan */}
      <div className={`grid gap-4 ${handView === 'BOTH' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
        {(handView === 'BOTH' || handView === 'L') && renderSinglePlan('L')}
        {(handView === 'BOTH' || handView === 'R') && renderSinglePlan('R')}
      </div>
    </div>
  );
};
