export type MemberHand = 'L' | 'R';

export type MemberCategory =
  | 'Column'
  | '1F Beam'
  | 'RF Beam'
  | 'PC Stair'
  | 'PC Slab(1F)'
  | 'PC Slab(RF)'
  | 'Bathtray';

export type StructuralGroup = 'structural' | 'slab';

export interface ProductionMember {
  id: string; // e.g., "L:PC1" or "R:P1MB-01"
  hand: MemberHand;
  category: MemberCategory;
  group: StructuralGroup;
  srNo: number;
  mark: string; // Unique code e.g. PC1, P1MB-01, PS-750, ST-01, BT-01
  spec: string; // Original PDF Particular description
  rcMark?: string;
  sizeMm: { w: number; b: number; l: number };
  qtyPerUnit: number;
  reqQty: number;
  finishedQty: number;
  todayProd: number;
  totalProd: number;
  remainingProd: number;
  todayDelivery: number;
  totalDelivery: number;
  stocking: number;
  remark?: string;
  reportPending?: boolean; // True for R categories not yet issued in 28 Dec PDF
}

export interface GeometryBox {
  id: string;
  mark: string;
  category: MemberCategory;
  level: 'GF' | '1F' | 'RF' | 'STAIR';
  // Coordinates in mm relative to Type-D (R) origin at Grid (A,1) = (0,0)
  // +X = East (A -> B -> C), +Z = South (1 -> 2 -> 3 -> 4), +Y = Elevation
  x: number; // center X
  y: number; // center Y
  z: number; // center Z
  w: number; // size X (mm)
  h: number; // size Y (mm)
  d: number; // size Z (mm)
  kind: 'column' | 'beam' | 'slab' | 'stair' | 'bathtray';
  rotationX?: number;
  rotationZ?: number;
  gridLabel?: string;
}

export interface MasterPlot {
  id: string; // Exact master plan naming e.g. "KV-1", "KT-52", "KT-66"
  type: 'Type-A' | 'Type-B' | 'Type-C' | 'Type-D';
  hand?: MemberHand;
  areaLabel: string;
  zone: 'north' | 'upper-mid' | 'mid-row-1' | 'mid-row-2' | 'lower-mid' | 'south-row' | 'inner';
  row: number;
  col: number;
  span?: number;
  specialNote?: string;
  siteStatus: 'Not Started' | 'Foundation' | 'Column Erected' | '1F Beam/Slab' | 'Completed';
}

export interface BatchRecord {
  id: string;
  name: string;
  unitsTotal: number;
  unitsL: number;
  unitsR: number;
  targetWindow: string;
  status: 'In Progress' | 'Scheduled' | 'Complete';
  installedUnits: number;
  notes: string;
}

export interface Milestone {
  id: string;
  batchId: string;
  phase: string;
  title: string;
  date: string;
  metric: string;
  status: 'Complete' | 'In Progress' | 'Scheduled' | 'Planned';
  notes: string;
}

export interface DailyLogEntry {
  id: string;
  date: string;
  hand: MemberHand | 'All';
  batchId: string;
  castPcs: number;
  deliveredPcs: number;
  installedUnits: number;
  notes: string;
  priority: 'High' | 'Medium' | 'Low';
  resolved: boolean;
}

export type ActiveTab = 'overview' | 'viewer' | 'masterplan' | 'schedule' | 'logs';
