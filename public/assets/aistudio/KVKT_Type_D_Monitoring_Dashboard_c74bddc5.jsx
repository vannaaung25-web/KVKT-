import React, { useState, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock,
  HardHat,
  Info,
  Layers,
  Moon,
  PieChart as PieChartIcon,
  Plus,
  Search,
  Square,
  Sun,
  TrendingUp,
  Truck,
  Wrench,
  X,
  BarChart3,
  Package,
  FileText
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ReferenceLine
} from 'recharts';

// Documented KVKT Type D Parameters
const PCS_PER_UNIT = 66;
const DAILY_TARGET = 27;
const NORMAL_WORKING_DAYS = 26; // 702 pcs/mo
const APRIL_WORKING_DAYS = 16;  // 432 pcs/mo (-10 days Thingyan festival)

const INITIAL_BATCHES = [
  {
    id: 'batch-1',
    name: 'Batch 1',
    label: 'Batch 1 (42 Units)',
    unitsTotal: 42,
    pcsTotal: 42 * PCS_PER_UNIT, // 2,772 pcs
    castPcs: 400,                // Past learning curve (~400 pcs cast)
    installedUnits: 6,           // 6 units * 66 = 396 pcs equivalent
    status: 'In Progress',
    targetWindow: 'Dec 2026 – Mar 2027',
    notes: 'Past learning curve (~400 pcs cast). Half Beam & Steel Plate joints with NSG grouting active on site.'
  },
  {
    id: 'batch-2',
    name: 'Batch 2',
    label: 'Batch 2 (21 Units)',
    unitsTotal: 21,
    pcsTotal: 21 * PCS_PER_UNIT, // 1,386 pcs
    castPcs: 0,
    installedUnits: 0,
    status: 'Scheduled',
    targetWindow: 'Apr 2027 – Jun 2027',
    notes: 'Follows Batch 1 completion. Accounts for 10-day April Thingyan festival shutdown (16 working days).'
  }
];

const INITIAL_MILESTONES = [
  {
    id: 'm-1',
    batchId: 'batch-1',
    phase: 'Kickoff',
    title: 'Type D Casting Kickoff',
    date: 'Nov 2026',
    metric: '66 pcs/unit',
    status: 'Complete',
    notes: 'Initial mold setup and trial pours for PC Columns & Beams.'
  },
  {
    id: 'm-2',
    batchId: 'batch-1',
    phase: 'Production',
    title: 'Learning Curve Completed (~400 pcs)',
    date: 'Dec 17, 2026',
    metric: '400 / 4,158 pcs',
    status: 'Complete',
    notes: 'Factory achieved steady-state 27 pcs/day target output.'
  },
  {
    id: 'm-3',
    batchId: 'batch-1',
    phase: 'Site Erection',
    title: 'Half Beam & Steel Plate NSG Grout Joint QC',
    date: 'Dec 2026 – Ongoing',
    metric: '6 / 63 Units',
    status: 'In Progress',
    notes: 'Tight QA monitoring of NSG grouting and alignment on installed units.'
  },
  {
    id: 'm-4',
    batchId: 'batch-1',
    phase: 'Engineering Note',
    title: 'Mold Steel Modifications (Scheduled Note)',
    date: 'Jan 2027',
    metric: 'Ref. Only',
    status: 'Scheduled',
    notes: 'Scheduled mold steel adjustments noted for Jan 2027; Type D steady-state focus maintained.'
  },
  {
    id: 'm-5',
    batchId: 'batch-2',
    phase: 'Holiday Deduction',
    title: 'April Thingyan Festival Shutdown (-10 days)',
    date: 'Apr 2027',
    metric: '16 Days / 432 pcs',
    status: 'Planned',
    notes: 'Factory capacity drops from 702 pcs (26d) to 432 pcs (16d) in April.'
  },
  {
    id: 'm-6',
    batchId: 'batch-2',
    phase: 'Completion',
    title: 'Final Type D Casting & Handover',
    date: 'Jun 2027',
    metric: '4,158 pcs (63 Units)',
    status: 'Planned',
    notes: 'Target completion of all Batch 1 & Batch 2 precast pieces.'
  }
];

const INITIAL_DAILY_LOGS = [
  {
    id: 'log-1',
    date: '2026-12-17',
    batchId: 'batch-1',
    batchName: 'Batch 1',
    castPcs: 27,
    installedUnits: 1,
    notes: 'Steady-state 27 pcs/day maintained; Half Beam & Steel Plate NSG grout joint inspection passed on site.',
    resolved: false,
    priority: 'High'
  },
  {
    id: 'log-2',
    date: '2026-12-16',
    batchId: 'batch-1',
    batchName: 'Batch 1',
    castPcs: 27,
    installedUnits: 0,
    notes: 'Learning curve completed (~400 pcs cumulative cast). Stockyard buffer healthy ahead of site erection.',
    resolved: false,
    priority: 'Medium'
  },
  {
    id: 'log-3',
    date: '2026-12-15',
    batchId: 'batch-2',
    batchName: 'Batch 2',
    castPcs: 0,
    installedUnits: 0,
    notes: 'Planning note: 10-day April Thingyan festival shutdown deducted (16 working days / 432 pcs capacity).',
    resolved: false,
    priority: 'High'
  }
];

// Monthly production vs installation forecast generator (Dec 2026 – Jun 2027)
function buildForecastData(totalCastActual, totalInstalledPcsActual, batchFilter) {
  const maxCap = batchFilter === 'batch-1' ? 2772 : batchFilter === 'batch-2' ? 1386 : 4158;

  const baseMonths = [
    { month: 'Dec 2026', workingDays: NORMAL_WORKING_DAYS, monthlyCap: 400 },
    { month: 'Jan 2027', workingDays: NORMAL_WORKING_DAYS, monthlyCap: DAILY_TARGET * NORMAL_WORKING_DAYS }, // 702
    { month: 'Feb 2027', workingDays: NORMAL_WORKING_DAYS, monthlyCap: DAILY_TARGET * NORMAL_WORKING_DAYS }, // 702
    { month: 'Mar 2027', workingDays: NORMAL_WORKING_DAYS, monthlyCap: DAILY_TARGET * NORMAL_WORKING_DAYS }, // 702
    { month: 'Apr 2027', workingDays: APRIL_WORKING_DAYS, monthlyCap: DAILY_TARGET * APRIL_WORKING_DAYS },   // 432 (-10 days Thingyan)
    { month: 'May 2027', workingDays: NORMAL_WORKING_DAYS, monthlyCap: DAILY_TARGET * NORMAL_WORKING_DAYS }, // 702
    { month: 'Jun 2027', workingDays: NORMAL_WORKING_DAYS, monthlyCap: DAILY_TARGET * NORMAL_WORKING_DAYS }  // 702
  ];

  let cumCast = 0;
  let cumInstall = 0;

  return baseMonths.map((m, idx) => {
    let monthlyCast = 0;
    let monthlyInstall = 0;

    if (batchFilter === 'batch-2') {
      // Batch 2 ramps up after Batch 1 completes around Apr 2027
      const rawCast = idx < 4 ? 0 : m.monthlyCap;
      monthlyCast = Math.min(rawCast, Math.max(0, maxCap - cumCast));
      cumCast += monthlyCast;
      const targetInstall = Math.max(0, cumCast - 198);
      monthlyInstall = Math.max(0, targetInstall - cumInstall);
      cumInstall += monthlyInstall;
    } else if (batchFilter === 'batch-1') {
      const rawCast = idx === 0 ? Math.max(400, totalCastActual) : m.monthlyCap;
      monthlyCast = Math.min(rawCast, Math.max(0, maxCap - cumCast));
      cumCast += monthlyCast;
      const targetInstall = idx === 0 ? totalInstalledPcsActual : Math.max(0, cumCast - 132);
      monthlyInstall = Math.max(0, Math.min(maxCap, targetInstall) - cumInstall);
      cumInstall += monthlyInstall;
    } else {
      // All (63 Units / 4,158 pcs)
      const rawCast = idx === 0 ? Math.max(400, totalCastActual) : m.monthlyCap;
      monthlyCast = Math.min(rawCast, Math.max(0, maxCap - cumCast));
      cumCast += monthlyCast;
      const targetInstall = idx === 0 ? totalInstalledPcsActual : Math.max(0, cumCast - 132);
      monthlyInstall = Math.max(0, Math.min(maxCap, targetInstall) - cumInstall);
      cumInstall += monthlyInstall;
    }

    return {
      month: m.month,
      workingDays: m.workingDays,
      monthlyCast,
      monthlyInstall,
      cumCast,
      cumInstall
    };
  });
}

const STATUS_BADGE = {
  Complete: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  'In Progress': 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  Scheduled: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  Planned: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30'
};

const PRIORITY_BADGE = {
  High: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  Medium: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  Low: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30'
};

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [batches, setBatches] = useState(INITIAL_BATCHES);
  const [dailyLogs, setDailyLogs] = useState(INITIAL_DAILY_LOGS);
  const [batchFilter, setBatchFilter] = useState('all'); // 'all' | 'batch-1' | 'batch-2'
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Modal Form State
  const [logDate, setLogDate] = useState('2026-12-18');
  const [logBatchId, setLogBatchId] = useState('batch-1');
  const [logCastPcs, setLogCastPcs] = useState('');
  const [logInstallUnits, setLogInstallUnits] = useState('');
  const [logNoteText, setLogNoteText] = useState('');
  const [logNotePriority, setLogNotePriority] = useState('Medium');
  const [toast, setToast] = useState(null);

  // Inline quick note
  const [quickNote, setQuickNote] = useState('');

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3500);
  };

  // Scoped batches based on active tab
  const scopedBatches = useMemo(() => {
    return batchFilter === 'all' ? batches : batches.filter((b) => b.id === batchFilter);
  }, [batches, batchFilter]);

  const kpis = useMemo(() => {
    const totalUnits = scopedBatches.reduce((sum, b) => sum + b.unitsTotal, 0);
    const totalPcs = scopedBatches.reduce((sum, b) => sum + b.pcsTotal, 0);
    const castPcs = scopedBatches.reduce((sum, b) => sum + b.castPcs, 0);
    const installedUnits = scopedBatches.reduce((sum, b) => sum + b.installedUnits, 0);
    const installedPcs = installedUnits * PCS_PER_UNIT;
    const stockPcs = Math.max(0, castPcs - installedPcs);
    const remainingToCast = Math.max(0, totalPcs - castPcs);
    const remainingUnitsToInstall = Math.max(0, totalUnits - installedUnits);

    return {
      totalUnits,
      totalPcs,
      castPcs,
      castPct: totalPcs > 0 ? ((castPcs / totalPcs) * 100).toFixed(1) : '0.0',
      installedUnits,
      installedPcs,
      installPct: totalUnits > 0 ? ((installedUnits / totalUnits) * 100).toFixed(1) : '0.0',
      stockPcs,
      remainingToCast,
      remainingUnitsToInstall
    };
  }, [scopedBatches]);

  // Forecast ComposedChart data
  const forecastData = useMemo(() => {
    return buildForecastData(kpis.castPcs, kpis.installedPcs, batchFilter);
  }, [kpis.castPcs, kpis.installedPcs, batchFilter]);

  // Status Breakdown Donut data
  const breakdownData = useMemo(() => {
    return [
      { name: 'Cast & Installed', value: kpis.installedPcs, color: '#10b981' },
      { name: 'Cast & Stocked / In Yard', value: kpis.stockPcs, color: '#0ea5e9' },
      { name: 'Remaining to Cast', value: kpis.remainingToCast, color: darkMode ? '#334155' : '#cbd5e1' }
    ];
  }, [kpis, darkMode]);

  // Filtered Milestones
  const filteredMilestones = useMemo(() => {
    let list = batchFilter === 'all'
      ? INITIAL_MILESTONES
      : INITIAL_MILESTONES.filter((m) => m.batchId === batchFilter);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.phase.toLowerCase().includes(q) ||
          m.notes.toLowerCase().includes(q)
      );
    }
    return list;
  }, [batchFilter, searchQuery]);

  // Filtered Daily Logs & Notes
  const filteredLogs = useMemo(() => {
    return batchFilter === 'all' ? dailyLogs : dailyLogs.filter((l) => l.batchId === batchFilter);
  }, [dailyLogs, batchFilter]);

  const toggleLogResolved = (id) => {
    setDailyLogs((prev) => prev.map((l) => (l.id === id ? { ...l, resolved: !l.resolved } : l)));
  };

  const handleAddQuickNote = (e) => {
    e.preventDefault();
    if (!quickNote.trim()) return;
    const targetBatch = batchFilter === 'all' ? 'batch-1' : batchFilter;
    setDailyLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        date: logDate,
        batchId: targetBatch,
        batchName: targetBatch === 'batch-1' ? 'Batch 1' : 'Batch 2',
        castPcs: 0,
        installedUnits: 0,
        notes: quickNote.trim(),
        priority: 'Medium',
        resolved: false
      },
      ...prev
    ]);
    setQuickNote('');
    showToast('Added new site note to Recent Daily Logs.');
  };

  const handleLogSubmit = (e) => {
    e.preventDefault();
    const castDelta = parseInt(logCastPcs || '0', 10);
    const installDelta = parseInt(logInstallUnits || '0', 10);

    if (castDelta === 0 && installDelta === 0 && !logNoteText.trim()) return;

    if (castDelta !== 0 || installDelta !== 0) {
      setBatches((prev) =>
        prev.map((b) => {
          if (b.id !== logBatchId) return b;
          const nextCast = Math.max(0, Math.min(b.pcsTotal, b.castPcs + castDelta));
          const maxUnitsFromCast = Math.floor(nextCast / PCS_PER_UNIT);
          const nextInstalled = Math.max(
            0,
            Math.min(b.unitsTotal, Math.min(maxUnitsFromCast, b.installedUnits + installDelta))
          );
          const nextStatus =
            nextInstalled >= b.unitsTotal
              ? 'Complete'
              : nextCast > 0
              ? 'In Progress'
              : b.status;
          return {
            ...b,
            castPcs: nextCast,
            installedUnits: nextInstalled,
            status: nextStatus
          };
        })
      );
    }

    setDailyLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        date: logDate,
        batchId: logBatchId,
        batchName: logBatchId === 'batch-1' ? 'Batch 1' : 'Batch 2',
        castPcs: castDelta,
        installedUnits: installDelta,
        notes: logNoteText.trim() || `Logged +${castDelta} pcs cast, +${installDelta} units installed.`,
        priority: logNotePriority,
        resolved: false
      },
      ...prev
    ]);

    setLogCastPcs('');
    setLogInstallUnits('');
    setLogNoteText('');
    setIsModalOpen(false);
    showToast(`Logged daily output for ${logBatchId === 'batch-1' ? 'Batch 1' : 'Batch 2'}.`);
  };

  const axisColor = darkMode ? '#94a3b8' : '#475569';
  const gridColor = darkMode ? '#1e293b' : '#e2e8f0';

  const tabs = [
    { id: 'all', label: 'All (63 Units)' },
    { id: 'batch-1', label: 'Batch 1 (42 Units)' },
    { id: 'batch-2', label: 'Batch 2 (21 Units)' }
  ];

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200 font-sans">
        {/* Toast */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 shadow-xl shadow-amber-500/20">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-lg shadow-amber-500/20 shrink-0">
                  <Building2 className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                      KVKT Project — Type D Monitoring Dashboard
                    </h1>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <Activity className="h-3 w-3" /> Post Learning Curve
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    63 Units • 66 pcs/unit • 4,158 Total Pieces • 26 Working Days/Month — T.P.C. Prestressed Concrete Co., Ltd.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setDarkMode((d) => !d)}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  aria-label="Toggle theme"
                >
                  {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-600" />}
                </button>
                <button
                  onClick={() => {
                    setLogBatchId(batchFilter === 'all' ? 'batch-1' : batchFilter);
                    setIsModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition-all active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>+ Log Daily Output</span>
                </button>
              </div>
            </div>

            {/* Batch Filter Tabs */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {tabs.map((tab) => {
                  const active = batchFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setBatchFilter(tab.id)}
                      className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950 shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <Calendar className="h-3.5 w-3.5 text-amber-500" />
                <span>Reporting Date: <strong className="text-slate-700 dark:text-slate-200">Dec 18, 2026</strong></span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* 4 KPI Summary Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* 1. Total Scope */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Total Scope
                </span>
                <Package className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                {kpis.totalPcs.toLocaleString()} <span className="text-xs font-normal text-slate-500">pcs</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {kpis.totalUnits} Units × 66 pcs/unit
              </p>
            </div>

            {/* 2. Produced (Cast) */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Produced (Cast)
                </span>
                <Layers className="h-4 w-4 text-sky-500" />
              </div>
              <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {kpis.castPcs.toLocaleString()}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">/ {kpis.totalPcs.toLocaleString()} pcs</span>
              </div>
              <div className="mt-2.5">
                <div className="flex items-center justify-between text-[11px] mb-1 tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400">Past learning curve</span>
                  <span className="font-semibold text-sky-600 dark:text-sky-400">{kpis.castPct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-500 transition-all duration-500"
                    style={{ width: `${Math.min(100, parseFloat(kpis.castPct))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 3. Site Installed */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Site Installed
                </span>
                <Truck className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {kpis.installedUnits}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">/ {kpis.totalUnits} Units</span>
              </div>
              <div className="mt-2.5">
                <div className="flex items-center justify-between text-[11px] mb-1 tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400">{kpis.installedPcs.toLocaleString()} pcs eq.</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">{kpis.installPct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, parseFloat(kpis.installPct))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 4. Steady-State Rate */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Steady-State Rate
                </span>
                <TrendingUp className="h-4 w-4 text-amber-500" />
              </div>
              <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                {DAILY_TARGET} <span className="text-xs font-normal text-slate-500">pcs/day</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                10-day Apr Thingyan deducted (16d / 432 pcs)
              </p>
            </div>
          </section>

          {/* Charts Row */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Production vs. Installation Forecast Chart (ComposedChart) */}
            <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div className="mb-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-amber-500" />
                    Production vs. Installation Forecast (Dec 2026 – Jun 2027)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                    <Info className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                    Bars show monthly output/install; lines show cumulative progress at 27 pcs/day (Apr: 16 days / 432 pcs).
                  </p>
                </div>
                <span className="whitespace-nowrap text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                  Apr: -10 Days Thingyan
                </span>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={forecastData} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="left" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: darkMode ? '#0f172a' : '#ffffff',
                        borderColor: darkMode ? '#334155' : '#e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: darkMode ? '#f8fafc' : '#0f172a'
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    <ReferenceLine
                      x="Apr 2027"
                      yAxisId="left"
                      stroke="#f59e0b"
                      strokeDasharray="4 4"
                      label={{ value: 'Thingyan (-10d)', position: 'insideTop', fill: '#f59e0b', fontSize: 10 }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="monthlyCast"
                      name="Monthly Cast (pcs)"
                      fill="#0ea5e9"
                      radius={[4, 4, 0, 0]}
                      barSize={18}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="monthlyInstall"
                      name="Monthly Install (pcs)"
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                      barSize={18}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="cumCast"
                      name="Cum. Cast (pcs)"
                      stroke="#38bdf8"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="cumInstall"
                      name="Cum. Install (pcs)"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 2.5 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Status Breakdown Donut */}
            <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col">
              <div className="mb-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <PieChartIcon className="h-4 w-4 text-emerald-500" />
                  Status Breakdown
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Distribution of {kpis.totalPcs.toLocaleString()} precast pieces
                </p>
              </div>

              <div className="h-52 w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdownData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {breakdownData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [`${Number(val).toLocaleString()} pcs`, '']}
                      contentStyle={{
                        backgroundColor: darkMode ? '#0f172a' : '#ffffff',
                        borderColor: darkMode ? '#334155' : '#e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: darkMode ? '#f8fafc' : '#0f172a'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 mt-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                {breakdownData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs tabular-nums">
                    <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {item.value.toLocaleString()} pcs
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Bottom Grid: Unit & Milestone Tracker Table + Recent Daily Logs & Site Notes */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Unit & Milestone Tracker */}
            <div className="xl:col-span-8 space-y-6">
              {/* Batch Summary Table with Progress Bars */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ClipboardList className="h-4 w-4 text-amber-500" />
                      Unit & Batch Tracker (Type D — 63 Units)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      66 pcs/unit schedule with live casting and installation progress bars
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="px-5 py-3">Batch</th>
                        <th className="px-4 py-3 text-right">Units / pcs</th>
                        <th className="px-4 py-3 w-44">Casting Progress</th>
                        <th className="px-4 py-3 text-right">Installed</th>
                        <th className="px-4 py-3">Target Window</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                      {scopedBatches.map((b) => {
                        const castPct = Math.round((b.castPcs / b.pcsTotal) * 100);
                        return (
                          <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="px-5 py-3.5">
                              <div className="font-semibold text-slate-900 dark:text-white">{b.name}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[200px] truncate">{b.notes}</div>
                            </td>
                            <td className="px-4 py-3.5 text-right text-xs font-medium">
                              <div>{b.unitsTotal} units</div>
                              <div className="text-slate-500 dark:text-slate-400">{b.pcsTotal.toLocaleString()} pcs</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="font-semibold text-sky-600 dark:text-sky-400">{b.castPcs.toLocaleString()} pcs</span>
                                <span className="text-slate-500">{castPct}%</span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-500 transition-all duration-500"
                                  style={{ width: `${Math.min(100, castPct)}%` }}
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-right text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                              {b.installedUnits} u ({(b.installedUnits * PCS_PER_UNIT).toLocaleString()} pcs)
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">{b.targetWindow}</td>
                            <td className="px-5 py-3.5">
                              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[b.status]}`}>
                                {b.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Key Type D Milestones */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Clock className="h-4 w-4 text-sky-500" />
                    Key Type D Milestones
                  </h2>
                  <div className="relative w-full sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter milestones..."
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="px-5 py-3">Milestone</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Metric</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredMilestones.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-5 py-3">
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">{m.title}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{m.notes}</div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">{m.date}</td>
                          <td className="px-4 py-3 text-xs font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">{m.metric}</td>
                          <td className="px-5 py-3 whitespace-nowrap">
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[m.status]}`}>
                              {m.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Recent Daily Logs & Site Notes Panel */}
            <div className="xl:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="h-4 w-4 text-amber-500" />
                    Recent Daily Logs & Site Notes
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Live casting entries & QA updates
                  </p>
                </div>
                <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  {filteredLogs.length} Logs
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1 max-h-[440px] overflow-y-auto">
                {filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    onClick={() => toggleLogResolved(log.id)}
                    className={`group flex cursor-pointer items-start gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                      log.resolved ? 'opacity-60' : ''
                    }`}
                  >
                    <button
                      type="button"
                      className="mt-0.5 text-slate-400 group-hover:text-amber-500 transition-colors shrink-0"
                    >
                      {log.resolved ? (
                        <CheckSquare className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] mb-1">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                          {log.date} • {log.batchName}
                        </span>
                        {(log.castPcs > 0 || log.installedUnits > 0) && (
                          <span className="font-mono text-[10px] bg-sky-500/10 text-sky-600 dark:text-sky-400 px-1.5 py-0.5 rounded">
                            {log.castPcs > 0 ? `+${log.castPcs} cast` : ''}
                            {log.castPcs > 0 && log.installedUnits > 0 ? ' / ' : ''}
                            {log.installedUnits > 0 ? `+${log.installedUnits} inst` : ''}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-xs font-medium leading-relaxed ${
                          log.resolved ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {log.notes}
                      </p>
                      <div className="mt-2 flex items-center gap-2 text-[11px]">
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${PRIORITY_BADGE[log.priority || 'Medium']}`}>
                          {log.priority || 'Medium'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Add Note Form */}
              <form onSubmit={handleAddQuickNote} className="border-t border-slate-200 dark:border-slate-800 p-4 flex gap-2">
                <input
                  type="text"
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  placeholder="Add quick site note..."
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 dark:bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:opacity-90 transition-opacity"
                >
                  Add
                </button>
              </form>
            </div>
          </section>
        </main>

        {/* "+ Log Daily Output" Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Log Daily Output — KVKT Type D
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Immediately recalculates KPIs, forecast & donut chart.
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleLogSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Date
                    </label>
                    <input
                      type="date"
                      value={logDate}
                      onChange={(e) => setLogDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Batch
                    </label>
                    <select
                      value={logBatchId}
                      onChange={(e) => setLogBatchId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                    >
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.unitsTotal} u)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Pieces Cast (+pcs)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={logCastPcs}
                      onChange={(e) => setLogCastPcs(e.target.value)}
                      placeholder="e.g. 27"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Units Installed (+units)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={logInstallUnits}
                      onChange={(e) => setLogInstallUnits(e.target.value)}
                      placeholder="e.g. 1"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Site Notes / QA Remarks
                  </label>
                  <input
                    type="text"
                    value={logNoteText}
                    onChange={(e) => setLogNoteText(e.target.value)}
                    placeholder="e.g. NSG grout joint inspection passed for Unit 7"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Note Priority
                  </label>
                  <select
                    value={logNotePriority}
                    onChange={(e) => setLogNotePriority(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-amber-500 hover:bg-amber-400 px-5 py-2 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20"
                  >
                    Save Output
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}