import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Box,
  CheckCircle2,
  CheckSquare,
  Download,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Square,
  Sun,
  X,
} from 'lucide-react';
import {
  buildForecastData,
  CATEGORY_ORDER,
  INITIAL_BATCHES,
  INITIAL_DAILY_LOGS,
  INITIAL_MEMBERS,
  INITIAL_MILESTONES,
  MASTER_PLAN_PLOTS,
  PROJECT_INFO,
} from './data/kvktData';
import {
  ActiveTab,
  BatchRecord,
  DailyLogEntry,
  MasterPlot,
  MemberCategory,
  MemberHand,
  ProductionMember,
} from './types/kvkt';
import { Viewer3D } from './components/Viewer3D';
import { Plan2DViewer } from './components/Plan2DViewer';
import { MasterPlanView } from './components/MasterPlanView';
import { MemberInspector } from './components/MemberInspector';
import { DriveModelsPanel, LoadedDriveModel } from './components/DriveModelsPanel';

const STORAGE_KEY = 'kvkt-precast-state-v1';

interface PersistedState {
  members: ProductionMember[];
  plots: MasterPlot[];
  logs: DailyLogEntry[];
  batches: BatchRecord[];
  darkMode: boolean;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.members) && parsed.members.length > 0) {
        return {
          members: parsed.members,
          plots: Array.isArray(parsed.plots) && parsed.plots.length > 0 ? parsed.plots : MASTER_PLAN_PLOTS,
          logs: Array.isArray(parsed.logs) && parsed.logs.length > 0 ? parsed.logs : INITIAL_DAILY_LOGS,
          batches: Array.isArray(parsed.batches) && parsed.batches.length > 0 ? parsed.batches : INITIAL_BATCHES,
          darkMode: typeof parsed.darkMode === 'boolean' ? parsed.darkMode : false,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    members: INITIAL_MEMBERS,
    plots: MASTER_PLAN_PLOTS,
    logs: INITIAL_DAILY_LOGS,
    batches: INITIAL_BATCHES,
    darkMode: false,
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [darkMode, setDarkMode] = useState<boolean>(initial.darkMode);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [members, setMembers] = useState<ProductionMember[]>(initial.members);
  const [plots, setPlots] = useState<MasterPlot[]>(initial.plots);
  const [logs, setLogs] = useState<DailyLogEntry[]>(initial.logs);
  const [batches] = useState<BatchRecord[]>(initial.batches);

  // Filters
  const [handFilter, setHandFilter] = useState<'ALL' | MemberHand>('ALL');
  const [scopeMode, setScopeMode] = useState<'structural' | 'all'>('structural');
  const [scheduleCatFilter, setScheduleCatFilter] = useState<'ALL' | MemberCategory>('ALL');
  const [scheduleSearch, setScheduleSearch] = useState('');
  const [milestoneSearch, setMilestoneSearch] = useState('');

  // Viewer state
  const [viewerMode, setViewerMode] = useState<'3D' | '2D'>('3D');
  const [handView, setHandView] = useState<'L' | 'R' | 'BOTH'>('L');
  const [colorMode, setColorMode] = useState<'status' | 'category'>('status');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [visibleCategories, setVisibleCategories] = useState<Record<MemberCategory, boolean>>({
    Column: true,
    '1F Beam': true,
    'RF Beam': true,
    'PC Stair': true,
    Bathtray: true,
    'PC Slab(1F)': true,
    'PC Slab(RF)': false,
  });
  const [driveModelRequest, setDriveModelRequest] = useState<LoadedDriveModel | null>(null);
  const [activeExternalModelName, setActiveExternalModelName] = useState<string | null>(null);

  // Modals & notifications
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logDate, setLogDate] = useState('2026-12-29');
  const [logMemberId, setLogMemberId] = useState('L:PC1');
  const [logDeltaProd, setLogDeltaProd] = useState('1');
  const [logDeltaDel, setLogDeltaDel] = useState('0');
  const [logNote, setLogNote] = useState('');
  const [logPriority, setLogPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [quickNote, setQuickNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Persist to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = { members, plots, logs, batches, darkMode };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [members, plots, logs, batches, darkMode]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleAdjustMember = (memberId: string, deltaProd: number, deltaDelivery: number) => {
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        const nextTotalProd = Math.max(0, Math.min(m.reqQty, m.totalProd + deltaProd));
        const actualDeltaProd = nextTotalProd - m.totalProd;
        const nextTodayProd = Math.max(0, m.todayProd + actualDeltaProd);
        const nextTotalDel = Math.max(0, Math.min(nextTotalProd, m.totalDelivery + deltaDelivery));
        const actualDeltaDel = nextTotalDel - m.totalDelivery;
        const nextTodayDel = Math.max(0, m.todayDelivery + actualDeltaDel);
        return {
          ...m,
          totalProd: nextTotalProd,
          todayProd: nextTodayProd,
          remainingProd: Math.max(0, m.reqQty - nextTotalProd),
          totalDelivery: nextTotalDel,
          todayDelivery: nextTodayDel,
          stocking: Math.max(0, nextTotalProd - nextTotalDel),
          reportPending: false,
        };
      }),
    );
  };

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dProd = parseInt(logDeltaProd || '0', 10) || 0;
    const dDel = parseInt(logDeltaDel || '0', 10) || 0;
    const target = members.find((m) => m.id === logMemberId);
    if (!target) return;
    if (dProd !== 0 || dDel !== 0) {
      handleAdjustMember(target.id, dProd, dDel);
    }
    setLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        date: logDate,
        hand: target.hand,
        batchId: 'batch-1',
        castPcs: Math.max(0, dProd),
        deliveredPcs: Math.max(0, dDel),
        installedUnits: 0,
        notes:
          logNote.trim() ||
          `${target.mark} (${target.hand}): ${dProd >= 0 ? `+${dProd}` : dProd} cast, ${
            dDel >= 0 ? `+${dDel}` : dDel
          } delivered.`,
        priority: logPriority,
        resolved: false,
      },
      ...prev,
    ]);
    setLogNote('');
    setLogDeltaProd('1');
    setLogDeltaDel('0');
    setIsLogModalOpen(false);
    showToast(`Saved update for ${target.mark} (${target.hand}).`);
  };

  const handleQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNote.trim()) return;
    setLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        date: logDate,
        hand: handFilter === 'ALL' ? 'All' : handFilter,
        batchId: 'batch-1',
        castPcs: 0,
        deliveredPcs: 0,
        installedUnits: 0,
        notes: quickNote.trim(),
        priority: 'Medium',
        resolved: false,
      },
      ...prev,
    ]);
    setQuickNote('');
    showToast('Added site note.');
  };

  const handleUpdatePlotStatus = (plotId: string, siteStatus: MasterPlot['siteStatus']) => {
    setPlots((prev) => prev.map((p) => (p.id === plotId ? { ...p, siteStatus } : p)));
    showToast(`${plotId} updated to ${siteStatus}.`);
  };

  const handleResetSnapshot = () => {
    setMembers(INITIAL_MEMBERS);
    setPlots(MASTER_PLAN_PLOTS);
    setLogs(INITIAL_DAILY_LOGS);
    showToast('Reset to 28 Dec 2026 official report snapshot.');
  };

  const handleExportCsv = () => {
    const headers = [
      'Hand',
      'Category',
      'Mark',
      'Specification',
      'Req Qty',
      'Finished Qty',
      'Today Production',
      'Total Production',
      'Remaining Production',
      'Today Delivery',
      'Total Delivery',
      'Stocking',
      'Remark',
    ];
    const rows = members.map((m) => [
      m.hand,
      m.category,
      m.mark,
      `"${m.spec.replace(/"/g, '""')}"`,
      m.reqQty,
      m.finishedQty,
      m.todayProd,
      m.totalProd,
      m.remainingProd,
      m.todayDelivery,
      m.totalDelivery,
      m.stocking,
      `"${(m.remark || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KVKT_Type_D_Production_${PROJECT_INFO.reportDate.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded CSV report.');
  };

  // Filtered member slice for Overview KPIs & Charts
  const scopedMembers = useMemo(() => {
    return members.filter((m) => {
      if (handFilter !== 'ALL' && m.hand !== handFilter) return false;
      if (scopeMode === 'structural' && m.group !== 'structural') return false;
      return true;
    });
  }, [members, handFilter, scopeMode]);

  const kpis = useMemo(() => {
    const reported = scopedMembers.filter((m) => !m.reportPending);
    const req = scopedMembers.reduce((s, m) => s + m.reqQty, 0);
    const reportedReq = reported.reduce((s, m) => s + m.reqQty, 0);
    const prod = scopedMembers.reduce((s, m) => s + m.totalProd, 0);
    const todayProd = scopedMembers.reduce((s, m) => s + m.todayProd, 0);
    const del = scopedMembers.reduce((s, m) => s + m.totalDelivery, 0);
    const todayDel = scopedMembers.reduce((s, m) => s + m.todayDelivery, 0);
    const stock = scopedMembers.reduce((s, m) => s + m.stocking, 0);
    const rem = Math.max(0, req - prod);
    return {
      req,
      reportedReq,
      prod,
      todayProd,
      prodPct: req > 0 ? ((prod / req) * 100).toFixed(1) : '0.0',
      del,
      todayDel,
      delPct: req > 0 ? ((del / req) * 100).toFixed(1) : '0.0',
      stock,
      rem,
    };
  }, [scopedMembers]);

  // Complete house sets delivered per category
  const completeSetsL = useMemo(() => {
    return CATEGORY_ORDER.map((cat) => {
      const catRows = members.filter((m) => m.hand === 'L' && m.category === cat);
      const minDelSets = catRows.length
        ? Math.min(...catRows.map((r) => Math.floor(r.totalDelivery / Math.max(1, r.qtyPerUnit))))
        : 0;
      const minProdSets = catRows.length
        ? Math.min(...catRows.map((r) => Math.floor(r.totalProd / Math.max(1, r.qtyPerUnit))))
        : 0;
      return { category: cat, minDelSets, minProdSets };
    });
  }, [members]);

  const categoryChartData = useMemo(() => {
    return CATEGORY_ORDER.filter((c) => scopeMode === 'all' || (c !== 'PC Slab(1F)' && c !== 'PC Slab(RF)')).map(
      (cat) => {
        const rows = members.filter((m) => m.category === cat && (handFilter === 'ALL' || m.hand === handFilter));
        const req = rows.reduce((s, r) => s + r.reqQty, 0);
        const del = rows.reduce((s, r) => s + r.totalDelivery, 0);
        const stock = rows.reduce((s, r) => s + r.stocking, 0);
        const rem = Math.max(0, req - del - stock);
        return { category: cat.replace('PC Slab', 'Slab'), Delivered: del, Stocking: stock, Remaining: rem };
      },
    );
  }, [members, handFilter, scopeMode]);

  const donutData = useMemo(
    () => [
      { name: 'Delivered to Site', value: kpis.del, color: '#059669' },
      { name: 'Stocking in Yard', value: kpis.stock, color: '#0284C7' },
      { name: 'Remaining to Cast', value: kpis.rem, color: darkMode ? '#334155' : '#CBD5E1' },
    ],
    [kpis, darkMode],
  );

  // Structural forecast using 66 pcs/unit, 27 pcs/day, April Thingyan -10 days
  const forecastData = useMemo(() => {
    const structOnly = members.filter(
      (m) => m.group === 'structural' && (handFilter === 'ALL' || m.hand === handFilter),
    );
    const cast = structOnly.reduce((s, m) => s + m.totalProd, 0);
    const del = structOnly.reduce((s, m) => s + m.totalDelivery, 0);
    const unitCount = handFilter === 'L' ? 22 : handFilter === 'R' ? 20 : 42;
    const maxCap = unitCount * PROJECT_INFO.pcsPerUnitStructural;
    return buildForecastData(cast, del, maxCap, PROJECT_INFO.dailyTarget);
  }, [members, handFilter]);

  const scheduleRows = useMemo(() => {
    const q = scheduleSearch.trim().toLowerCase();
    return members.filter((m) => {
      if (handFilter !== 'ALL' && m.hand !== handFilter) return false;
      if (scheduleCatFilter !== 'ALL' && m.category !== scheduleCatFilter) return false;
      if (q && !m.mark.toLowerCase().includes(q) && !m.spec.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [members, handFilter, scheduleCatFilter, scheduleSearch]);

  const filteredMilestones = useMemo(() => {
    const q = milestoneSearch.trim().toLowerCase();
    if (!q) return INITIAL_MILESTONES;
    return INITIAL_MILESTONES.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.phase.toLowerCase().includes(q) ||
        m.notes.toLowerCase().includes(q),
    );
  }, [milestoneSearch]);

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || null,
    [members, selectedMemberId],
  );

  const axisColor = darkMode ? '#94A3B8' : '#475569';
  const gridColor = darkMode ? '#1F2D42' : '#E2E8F0';

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'viewer', label: '3D & Plan' },
    { id: 'masterplan', label: 'Master Plan' },
    { id: 'schedule', label: 'Schedule' },
    { id: 'logs', label: 'Daily Logs' },
  ];

  const handleToggleCategory = (cat: MemberCategory) => {
    setVisibleCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] dark:bg-[#0B111B] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-md border border-slate-700 bg-slate-900 dark:bg-amber-500 px-4 py-2.5 text-xs font-semibold text-white dark:text-slate-950 shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Single text brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <Box className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            KVKT Precast
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="flex items-center gap-5 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-4 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-amber-600 dark:border-amber-400 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action + theme toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="rounded-md border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedMemberId) setLogMemberId(selectedMemberId);
                setIsLogModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Output
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 sm:px-6 py-5 space-y-5">
        {/* ==================== OVERVIEW ==================== */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Project Context & Filter Bar */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {PROJECT_INFO.name} — Type-D Progress
                </h1>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Report {PROJECT_INFO.reportDate} · {PROJECT_INFO.fabricator} · 42 Master Plan Plots (22 L + 20 R) · {PROJECT_INFO.drawingRevL} / {PROJECT_INFO.drawingRevR}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800">
                  {([
                    { id: 'structural', label: 'Structural (66/u)' },
                    { id: 'all', label: 'Incl. Slabs (195/u)' },
                  ] as const).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setScopeMode(s.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        scopeMode === s.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800">
                  {([
                    { id: 'ALL', label: 'All (42u)' },
                    { id: 'L', label: 'L (22u)' },
                    { id: 'R', label: 'R (20u)' },
                  ] as const).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHandFilter(h.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        handFilter === h.id
                          ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4-Column KPI Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] p-4">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Total Required Scope
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {kpis.req.toLocaleString()}
                  <span className="ml-1.5 text-xs font-sans font-normal text-slate-500">pcs</span>
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {handFilter === 'L' ? '22 L plots' : handFilter === 'R' ? '20 R plots' : '42 plots (22L + 20R)'} ·{' '}
                  {scopeMode === 'structural' ? '66 pcs/unit' : '195 pcs/unit'}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Produced (Cast)</span>
                  <span className="font-mono text-amber-600 dark:text-amber-400">+{kpis.todayProd} today</span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">
                    {kpis.prod.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-500">{kpis.prodPct}%</span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, parseFloat(kpis.prodPct))}%` }}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Delivered to Site</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">+{kpis.todayDel} today</span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">
                    {kpis.del.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-500">{kpis.delPct}%</span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, parseFloat(kpis.delPct))}%` }}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] p-4">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Stocking in Yard
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400">
                  {kpis.stock.toLocaleString()}
                  <span className="ml-1.5 text-xs font-sans font-normal text-slate-500">pcs</span>
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {kpis.rem.toLocaleString()} pcs remaining to cast
                </div>
              </div>
            </section>

            {/* Primary Charts Row */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] p-4">
                <div className="mb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Member Category Breakdown
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Delivered vs. Stocking vs. Remaining pieces ({PROJECT_INFO.reportDate})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('viewer')}
                    className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap"
                  >
                    Open 3D &amp; Plan View →
                  </button>
                </div>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis dataKey="category" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
                          borderColor: darkMode ? '#334155' : '#E2E8F0',
                          borderRadius: '6px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="Delivered" stackId="a" fill="#059669" />
                      <Bar dataKey="Stocking" stackId="a" fill="#0284C7" />
                      <Bar dataKey="Remaining" stackId="a" fill={darkMode ? '#334155' : '#CBD5E1'} radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] p-4 flex flex-col">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Piece Status Mix
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {kpis.req.toLocaleString()} total pieces in current scope
                </p>
                <div className="h-[180px] flex-1 mt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={74}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {donutData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => `${Number(val).toLocaleString()} pcs`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-2.5 text-xs tabular-nums">
                  {donutData.map((d) => (
                    <div key={d.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <span className="h-2 w-2 rounded-xs" style={{ backgroundColor: d.color }} />
                        {d.name}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {d.value.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Forecast + Complete House Sets Readiness */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] p-4">
                <div className="mb-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Structural Forecast — Dec 2026 to Jun 2027 (66 pcs/unit)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Steady-state {PROJECT_INFO.dailyTarget} pcs/day · 26 working days/mo · Apr 2027 Thingyan deduction (-10 days / 432 pcs cap)
                    </p>
                  </div>
                </div>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={forecastData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis yAxisId="left" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
                          borderColor: darkMode ? '#334155' : '#E2E8F0',
                          borderRadius: '6px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <ReferenceLine
                        x="Apr 2027"
                        yAxisId="left"
                        stroke="#D97706"
                        strokeDasharray="4 4"
                        label={{ value: 'Thingyan (-10d)', position: 'insideTop', fill: '#D97706', fontSize: 10 }}
                      />
                      <Bar yAxisId="left" dataKey="monthlyCast" name="Monthly Cast" fill="#0284C7" radius={[3, 3, 0, 0]} barSize={18} />
                      <Bar yAxisId="left" dataKey="monthlyDel" name="Monthly Del." fill="#059669" radius={[3, 3, 0, 0]} barSize={18} />
                      <Line yAxisId="right" type="monotone" dataKey="cumCast" name="Cum. Cast" stroke="#D97706" strokeWidth={2} dot={{ r: 2.5 }} />
                      <Line yAxisId="right" type="monotone" dataKey="cumDel" name="Cum. Del." stroke="#059669" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 2.5 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] p-4 space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Complete House Sets Ready — Type-D (L)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Bottleneck minimum full sets across every mark in category (out of 22 units)
                  </p>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
                  {completeSetsL.map((row) => (
                    <div key={row.category} className="flex items-center justify-between py-2">
                      <span className="font-medium text-slate-700 dark:text-slate-200">{row.category}</span>
                      <div className="font-mono">
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">{row.minProdSets} cast</span>
                        <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{row.minDelSets} del.</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-slate-100 dark:border-slate-800 pt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Planned future types: <strong className="text-slate-700 dark:text-slate-200">Type-A (10)</strong>,{' '}
                  <strong className="text-slate-700 dark:text-slate-200">Type-B (35)</strong>,{' '}
                  <strong className="text-slate-700 dark:text-slate-200">Type-C (23)</strong> — ready for upload when reports issue.
                </div>
              </div>
            </section>

            {/* Batch Summary Strip */}
            <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Type-D Production Batches
                </h2>
                <button
                  type="button"
                  onClick={handleResetSnapshot}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset 28 Dec Snapshot
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Batch</th>
                      <th className="px-4 py-2.5 text-right">Units (L / R)</th>
                      <th className="px-4 py-2.5 text-right">Struct. Scope</th>
                      <th className="px-4 py-2.5">Target Window</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                    {batches.map((b) => (
                      <tr key={b.id}>
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{b.name}</td>
                        <td className="px-4 py-3 text-right font-mono">{b.unitsTotal} ({b.unitsL}L / {b.unitsR}R)</td>
                        <td className="px-4 py-3 text-right font-mono">{(b.unitsTotal * PROJECT_INFO.pcsPerUnitStructural).toLocaleString()} pcs</td>
                        <td className="px-4 py-3 font-mono whitespace-nowrap">{b.targetWindow}</td>
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-700 dark:text-slate-300">{b.status}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{b.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ==================== 3D & 2D PLAN VIEWER ==================== */}
        {activeTab === 'viewer' && (
          <div className="space-y-4">
            {/* Google Drive Shared Folder Model Browser */}
            <DriveModelsPanel
              activeModelName={activeExternalModelName}
              onLoadModel={(model) => {
                setDriveModelRequest(model);
                setViewerMode('3D');
                if (model.inferredHand) setHandView(model.inferredHand);
                showToast(`Loaded ${model.fileName} from Google Drive.`);
              }}
            />

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800">
                  {(['3D', '2D'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setViewerMode(m)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                        viewerMode === m
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {m === '3D' ? '3D Live Model' : '2D Framing Plan'}
                    </button>
                  ))}
                </div>

                {viewerMode === '2D' && (
                  <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800">
                    {(['BOTH', 'L', 'R'] as const).map((hv) => (
                      <button
                        key={hv}
                        type="button"
                        onClick={() => setHandView(hv)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          handView === hv
                            ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {hv === 'BOTH' ? 'L + R' : `Type-D (${hv})`}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Status Color Key (paired with explicit text labels) */}
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#059669]" /> Delivered (≥40%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#0EA5E9]" /> Delivering
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#D97706]" /> Cast / Stocking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#CBD5E1] dark:bg-[#334155]" /> Pending
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#F59E0B] ring-1 ring-amber-200" /> Selected
                </span>
              </div>
            </div>

            {/* Viewer + Right Member Inspector */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              <div className="xl:col-span-9 min-w-0">
                {viewerMode === '3D' ? (
                  <Viewer3D
                    members={members}
                    selectedMemberId={selectedMemberId}
                    onSelectMember={setSelectedMemberId}
                    handView={handView}
                    onChangeHandView={setHandView}
                    colorMode={colorMode}
                    onChangeColorMode={setColorMode}
                    visibleCategories={visibleCategories}
                    onToggleCategory={handleToggleCategory}
                    isDark={darkMode}
                    externalModelRequest={driveModelRequest}
                    onActiveModelChange={setActiveExternalModelName}
                  />
                ) : (
                  <Plan2DViewer
                    members={members}
                    selectedMemberId={selectedMemberId}
                    onSelectMember={setSelectedMemberId}
                    handView={handView}
                    colorMode={colorMode}
                    isDark={darkMode}
                  />
                )}
              </div>

              <div className="xl:col-span-3 space-y-4">
                <MemberInspector
                  member={selectedMember}
                  onClose={() => setSelectedMemberId(null)}
                  onAdjustMember={handleAdjustMember}
                />

                {/* Quick Member Picker */}
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] p-3 space-y-2">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Quick Highlight Member
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-1">
                    {members
                      .filter((m) => handView === 'BOTH' || m.hand === handView)
                      .map((m) => {
                        const sel = m.id === selectedMemberId;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setSelectedMemberId(m.id);
                              if (!visibleCategories[m.category]) {
                                handleToggleCategory(m.category);
                              }
                            }}
                            className={`text-left rounded border px-2 py-1 text-[11px] font-mono tabular-nums truncate transition-colors ${
                              sel
                                ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold'
                                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            {m.hand}:{m.mark}
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== MASTER PLAN ==================== */}
        {activeTab === 'masterplan' && (
          <MasterPlanView
            plots={plots}
            onUpdatePlotStatus={handleUpdatePlotStatus}
            onJumpToHandViewer={(hand) => {
              setHandView(hand);
              setActiveTab('viewer');
            }}
            isDark={darkMode}
          />
        )}

        {/* ==================== MEMBER SCHEDULE TABLE ==================== */}
        {activeTab === 'schedule' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Type-D Member Production Schedule ({scheduleRows.length} rows)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click any row to jump directly to the highlighted member in 3D &amp; 2D plan · Report {PROJECT_INFO.reportDate}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={scheduleSearch}
                    onChange={(e) => setScheduleSearch(e.target.value)}
                    placeholder="Search mark or spec..."
                    className="w-48 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121B29] py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <select
                  value={handFilter}
                  onChange={(e) => setHandFilter(e.target.value as 'ALL' | MemberHand)}
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121B29] px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                >
                  <option value="ALL">L &amp; R</option>
                  <option value="L">Type-D (L) · 22u</option>
                  <option value="R">Type-D (R) · 20u</option>
                </select>
                <select
                  value={scheduleCatFilter}
                  onChange={(e) => setScheduleCatFilter(e.target.value as 'ALL' | MemberCategory)}
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121B29] px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                >
                  <option value="ALL">All Categories</option>
                  {CATEGORY_ORDER.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121B29] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] overflow-hidden">
              <div className="overflow-x-auto max-h-[620px]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-3 py-2.5">Hand</th>
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5">Mark</th>
                      <th className="px-3 py-2.5">Particular</th>
                      <th className="px-3 py-2.5 text-right">Req</th>
                      <th className="px-3 py-2.5 text-right">Finished</th>
                      <th className="px-3 py-2.5 text-right">+Today</th>
                      <th className="px-3 py-2.5 text-right">Total Prod</th>
                      <th className="px-3 py-2.5 text-right">Rem</th>
                      <th className="px-3 py-2.5 text-right">+Del</th>
                      <th className="px-3 py-2.5 text-right">Total Del</th>
                      <th className="px-3 py-2.5 text-right">Stock</th>
                      <th className="px-3 py-2.5 text-right">% Cast</th>
                      <th className="px-3 py-2.5">Remark</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                    {scheduleRows.map((m) => {
                      const pct = m.reqQty > 0 ? Math.round((m.totalProd / m.reqQty) * 100) : 0;
                      const isSel = m.id === selectedMemberId;
                      return (
                        <tr
                          key={m.id}
                          onClick={() => {
                            setSelectedMemberId(m.id);
                            setHandView(m.hand);
                            if (!visibleCategories[m.category]) {
                              handleToggleCategory(m.category);
                            }
                            setActiveTab('viewer');
                          }}
                          className={`cursor-pointer transition-colors hover:bg-amber-50/70 dark:hover:bg-slate-800/70 ${
                            isSel ? 'bg-amber-50 dark:bg-amber-950/30' : ''
                          } ${m.reportPending ? 'opacity-55' : ''}`}
                        >
                          <td className="px-3 py-2 font-mono font-semibold">{m.hand}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600 dark:text-slate-300">{m.category}</td>
                          <td className="px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            {m.mark}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {m.spec}
                          </td>
                          <td className="px-3 py-2 text-right font-mono">{m.reqQty}</td>
                          <td className="px-3 py-2 text-right font-mono">{m.finishedQty}</td>
                          <td className="px-3 py-2 text-right font-mono text-amber-600 dark:text-amber-400 font-semibold">
                            {m.todayProd > 0 ? `+${m.todayProd}` : '—'}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900 dark:text-white">
                            {m.totalProd}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-slate-500">{m.remainingProd}</td>
                          <td className="px-3 py-2 text-right font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                            {m.todayDelivery > 0 ? `+${m.todayDelivery}` : '—'}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-emerald-600 dark:text-emerald-400">
                            {m.totalDelivery}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-sky-600 dark:text-sky-400">{m.stocking}</td>
                          <td className="px-3 py-2 text-right font-mono">{m.reportPending ? '—' : `${pct}%`}</td>
                          <td className="px-3 py-2 text-[11px] text-slate-500 whitespace-nowrap">
                            {m.remark || (m.reportPending ? 'Not on R PDF yet' : '')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== DAILY LOGS & MILESTONES ==================== */}
        {activeTab === 'logs' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Milestones */}
            <div className="xl:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Key Type-D Milestones &amp; Planning Notes
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Rev B/C drawings, Thingyan deduction, and NSG grouting QC
                  </p>
                </div>
                <input
                  type="text"
                  value={milestoneSearch}
                  onChange={(e) => setMilestoneSearch(e.target.value)}
                  placeholder="Filter milestones..."
                  className="w-48 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Milestone</th>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Metric</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredMilestones.map((m) => (
                      <tr key={m.id}>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900 dark:text-white">{m.title}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{m.notes}</div>
                        </td>
                        <td className="px-4 py-3 font-mono whitespace-nowrap text-slate-600 dark:text-slate-300">{m.date}</td>
                        <td className="px-4 py-3 font-mono whitespace-nowrap">{m.metric}</td>
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-700 dark:text-slate-300">{m.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Daily Logs Checklist */}
            <div className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] flex flex-col">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Recent Daily Logs &amp; Site Notes
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {logs.length} entries recorded · Click to mark resolved
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[460px] overflow-y-auto">
                {logs.map((log) => (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() =>
                      setLogs((prev) => prev.map((l) => (l.id === log.id ? { ...l, resolved: !l.resolved } : l)))
                    }
                    className={`w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                      log.resolved ? 'opacity-55' : ''
                    }`}
                  >
                    {log.resolved ? (
                      <CheckSquare className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        <span>
                          {log.date} · {log.hand} · {log.priority}
                        </span>
                        {(log.castPcs > 0 || log.deliveredPcs > 0) && (
                          <span className="text-amber-600 dark:text-amber-400">
                            {log.castPcs > 0 ? `+${log.castPcs} cast` : ''}
                            {log.castPcs > 0 && log.deliveredPcs > 0 ? ' / ' : ''}
                            {log.deliveredPcs > 0 ? `+${log.deliveredPcs} del` : ''}
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-1 text-xs leading-relaxed ${
                          log.resolved ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {log.notes}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              <form onSubmit={handleQuickNote} className="border-t border-slate-200 dark:border-slate-800 p-3 flex gap-2">
                <input
                  type="text"
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  placeholder="Add quick QA or site note..."
                  className="flex-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs focus:border-amber-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-md bg-slate-900 dark:bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950 hover:opacity-90"
                >
                  Add
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Log Daily Output Modal */}
      {isLogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Log Member Production / Delivery
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Immediately updates 3D model, 2D plans, KPIs &amp; charts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsLogModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleLogSubmit} className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Priority</label>
                  <select
                    value={logPriority}
                    onChange={(e) => setLogPriority(e.target.value as 'High' | 'Medium' | 'Low')}
                    className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Member Mark</label>
                <select
                  value={logMemberId}
                  onChange={(e) => setLogMemberId(e.target.value)}
                  className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 font-mono"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.hand} · {m.category} · {m.mark} ({m.totalProd}/{m.reqQty})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Cast Delta (+pcs)</label>
                  <input
                    type="number"
                    value={logDeltaProd}
                    onChange={(e) => setLogDeltaProd(e.target.value)}
                    className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Delivery Delta (+pcs)</label>
                  <input
                    type="number"
                    value={logDeltaDel}
                    onChange={(e) => setLogDeltaDel(e.target.value)}
                    className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Notes / QA Remarks</label>
                <input
                  type="text"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="e.g. Dispatched to KT-56, grout joint checked"
                  className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(false)}
                  className="rounded-md border border-slate-200 dark:border-slate-700 px-3.5 py-2 font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 px-4 py-2 font-semibold text-white dark:text-slate-950"
                >
                  Save Output
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
