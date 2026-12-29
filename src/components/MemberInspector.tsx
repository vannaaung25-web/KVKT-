import React from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { getMemberStatusLabel } from '../data/kvktData';
import { ProductionMember } from '../types/kvkt';

interface MemberInspectorProps {
  member: ProductionMember | null;
  onClose: () => void;
  onAdjustMember: (memberId: string, deltaProd: number, deltaDelivery: number) => void;
}

export const MemberInspector: React.FC<MemberInspectorProps> = ({
  member,
  onClose,
  onAdjustMember,
}) => {
  if (!member) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-5 text-center">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          No member selected
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Click any column, beam, slab, stair, or bathtray in the 3D frame, 2D plan, or schedule table to inspect its exact production &amp; delivery status.
        </p>
      </div>
    );
  }

  const prodPct = member.reqQty > 0 ? Math.round((member.totalProd / member.reqQty) * 100) : 0;
  const delPct = member.reqQty > 0 ? Math.round((member.totalDelivery / member.reqQty) * 100) : 0;
  const statusLabel = getMemberStatusLabel(member);

  return (
    <div className="rounded-lg border border-amber-500/50 bg-white dark:bg-slate-900 p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Type-D ({member.hand}) · {member.category} · {statusLabel}
          </div>
          <h3 className="mt-0.5 text-lg font-bold font-mono text-slate-900 dark:text-white">
            {member.mark}
          </h3>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
            {member.spec}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white"
          aria-label="Close inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {member.reportPending && (
        <div className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
          This category is mirrored from Shop Drawing Rev B and was not yet listed on the 28 Dec 2026 Type-D (R) report. You can log updates below when casting starts.
        </div>
      )}

      {member.remark && (
        <div className="rounded-md border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 px-3 py-1.5 text-xs text-amber-900 dark:text-amber-200">
          Remark: <span className="font-mono font-medium">{member.remark}</span>
        </div>
      )}

      {/* Key metrics */}
      <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
        <div className="rounded-md bg-slate-50 dark:bg-slate-800/70 py-2 px-1">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Req Qty</div>
          <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">{member.reqQty}</div>
        </div>
        <div className="rounded-md bg-slate-50 dark:bg-slate-800/70 py-2 px-1">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Total Prod</div>
          <div className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400">{member.totalProd}</div>
        </div>
        <div className="rounded-md bg-slate-50 dark:bg-slate-800/70 py-2 px-1">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Remaining</div>
          <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">{member.remainingProd}</div>
        </div>
        <div className="rounded-md bg-slate-50 dark:bg-slate-800/70 py-2 px-1">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Delivered</div>
          <div className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">{member.totalDelivery}</div>
        </div>
        <div className="rounded-md bg-slate-50 dark:bg-slate-800/70 py-2 px-1">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Stocking</div>
          <div className="text-sm font-bold font-mono text-sky-600 dark:text-sky-400">{member.stocking}</div>
        </div>
        <div className="rounded-md bg-slate-50 dark:bg-slate-800/70 py-2 px-1">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Today +P/+D</div>
          <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">
            +{member.todayProd}/+{member.todayDelivery}
          </div>
        </div>
      </div>

      {/* Progress bars */}
      <div className="space-y-2.5 text-xs tabular-nums">
        <div>
          <div className="flex justify-between mb-1">
            <span className="text-slate-600 dark:text-slate-400">Production Completion</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">{prodPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full bg-amber-500 transition-all duration-300" style={{ width: `${Math.min(100, prodPct)}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between mb-1">
            <span className="text-slate-600 dark:text-slate-400">Delivery to Site</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">{delPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${Math.min(100, delPct)}%` }} />
          </div>
        </div>
      </div>

      {/* Live Quick Update Controls */}
      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
        <div className="space-y-1">
          <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Update Cast</div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onAdjustMember(member.id, -1, 0)}
              disabled={member.totalProd <= 0}
              className="flex-1 inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAdjustMember(member.id, 1, 0)}
              disabled={member.totalProd >= member.reqQty}
              className="flex-[2] inline-flex items-center justify-center gap-1 rounded bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 py-1.5 text-xs font-semibold text-white dark:text-slate-950 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> 1 Cast
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Update Delivery</div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onAdjustMember(member.id, 0, -1)}
              disabled={member.totalDelivery <= 0}
              className="flex-1 inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAdjustMember(member.id, 0, 1)}
              disabled={member.totalDelivery >= member.totalProd}
              className="flex-[2] inline-flex items-center justify-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> 1 Del
            </button>
          </div>
        </div>
      </div>

      {/* Dimensions footnote */}
      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2 flex justify-between tabular-nums">
        <span>{member.sizeMm.w} × {member.sizeMm.b} × {member.sizeMm.l} mm</span>
        <span>{member.qtyPerUnit} / unit</span>
      </div>
    </div>
  );
};
