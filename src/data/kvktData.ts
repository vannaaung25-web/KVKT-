import {
  BatchRecord,
  DailyLogEntry,
  GeometryBox,
  MasterPlot,
  MemberCategory,
  MemberHand,
  Milestone,
  ProductionMember,
} from '../types/kvkt';

export const PROJECT_INFO = {
  code: 'KVKT',
  name: 'Kun Vela & Kun Tara',
  fabricator: 'SMART Concrete Products Co., Ltd.',
  monitorOrg: 'T.P.C. Prestressed Concrete Co., Ltd.',
  reportDate: '28 Dec 2026',
  previousReportDate: '27 Dec 2026',
  drawingRevL: 'Rev C · 22 Oct 2026',
  drawingRevR: 'Rev B · 25 Oct 2026',
  siteAreaAcres: 20.7,
  plotsAreaAcres: 14.8,
  roadDrainAcres: 4.0,
  greenInfraAcres: 0.6,
  commercialAcres: 1.3,
  totalPlots: 110,
  pcsPerUnitStructural: 66, // 11 Col + 30 1F Beam + 21 RF Beam + 2 Stair + 2 Bathtray
  pcsPerUnitSlab: 129, // 99 1F Slab + 30 RF Slab
  pcsPerUnitAll: 195,
  dailyTarget: 27,
  normalWorkingDays: 26, // 702 pcs/mo
  aprilWorkingDays: 16, // 432 pcs/mo (-10 days Thingyan)
};

export const CATEGORY_ORDER: MemberCategory[] = [
  'Column',
  '1F Beam',
  'RF Beam',
  'PC Stair',
  'Bathtray',
  'PC Slab(1F)',
  'PC Slab(RF)',
];

export const CATEGORY_COLORS: Record<MemberCategory, string> = {
  Column: '#0F766E',
  '1F Beam': '#2563EB',
  'RF Beam': '#4F46E5',
  'PC Stair': '#9333EA',
  Bathtray: '#0891B2',
  'PC Slab(1F)': '#64748B',
  'PC Slab(RF)': '#475569',
};

function mk(
  hand: MemberHand,
  category: MemberCategory,
  srNo: number,
  mark: string,
  spec: string,
  rcMark: string | undefined,
  sizeMm: { w: number; b: number; l: number },
  qtyPerUnit: number,
  finishedQty: number,
  todayProd: number,
  todayDelivery: number,
  totalDelivery: number,
  remark?: string,
  reportPending?: boolean,
): ProductionMember {
  const units = hand === 'L' ? 22 : 20;
  const reqQty = units * qtyPerUnit;
  const totalProd = finishedQty + todayProd;
  const remainingProd = Math.max(0, reqQty - totalProd);
  const stocking = Math.max(0, totalProd - totalDelivery);
  const group = category === 'PC Slab(1F)' || category === 'PC Slab(RF)' ? 'slab' : 'structural';
  return {
    id: `${hand}:${mark}`,
    hand,
    category,
    group,
    srNo,
    mark,
    spec,
    rcMark,
    sizeMm,
    qtyPerUnit,
    reqQty,
    finishedQty,
    todayProd,
    totalProd,
    remainingProd,
    todayDelivery,
    totalDelivery,
    stocking,
    remark,
    reportPending,
  };
}

// Verbatim data from Production Report 28.12.26 (L) — TYPE-D 22 Nos (L)
const TYPE_D_L_MEMBERS: ProductionMember[] = [
  // Column (11 members, Req = 242, Fin = 144, Today = 8, Tot = 152, Del = 110, Stock = 42)
  mk('L', 'Column', 1, 'PC1', 'PC1(C1)(350x450x7705)', 'C1', { w: 350, b: 450, l: 7705 }, 1, 12, 0, 0, 10),
  mk('L', 'Column', 2, 'PC2', 'PC2(C2)(350x350x7705)', 'C2', { w: 350, b: 350, l: 7705 }, 1, 12, 1, 0, 10),
  mk('L', 'Column', 3, 'PC3', 'PC3(C1)(450x350x7705)', 'C1', { w: 450, b: 350, l: 7705 }, 1, 12, 1, 0, 10),
  mk('L', 'Column', 4, 'PC4', 'PC4(C1)(350x450x7705)', 'C1', { w: 350, b: 450, l: 7705 }, 1, 12, 1, 0, 10),
  mk('L', 'Column', 5, 'PC5', 'PC5(C2)(350x350x7555)', 'C2', { w: 350, b: 350, l: 7555 }, 1, 12, 0, 0, 10),
  mk('L', 'Column', 6, 'PC6', 'PC6(C2)(350x350x7705)', 'C2', { w: 350, b: 350, l: 7705 }, 1, 14, 1, 0, 10),
  mk('L', 'Column', 7, 'PC7', 'PC7(C1)(350x450x7705)', 'C1', { w: 350, b: 450, l: 7705 }, 1, 13, 0, 0, 10),
  mk('L', 'Column', 8, 'PC8', 'PC8(C2)(350x350x7705)', 'C2', { w: 350, b: 350, l: 7705 }, 1, 16, 1, 0, 10),
  mk('L', 'Column', 9, 'PC9', 'PC9(C2)(350x350x7705)', 'C2', { w: 350, b: 350, l: 7705 }, 1, 13, 1, 0, 10),
  mk('L', 'Column', 10, 'PC10', 'PC10(C2)(350x350x3925)', 'C2', { w: 350, b: 350, l: 3925 }, 1, 12, 1, 0, 10),
  mk('L', 'Column', 11, 'PC11', 'PC11(C3)(350x350x2330)', 'C3', { w: 350, b: 350, l: 2330 }, 1, 16, 1, 0, 10),

  // 1F Beam (30 members, Req = 660, Fin = 409, Today = 0, Tot = 409, TodayDel = 17, Del = 142, Stock = 267)
  mk('L', '1F Beam', 1, 'P1MB-01', 'P1MB-01(B2A-1),350x450x5835', 'B2A-1', { w: 350, b: 450, l: 5835 }, 1, 13, 0, 0, 6),
  mk('L', '1F Beam', 2, 'P1MB-02', 'P1MB-02(B2A-1)350x450x5335', 'B2A-1', { w: 350, b: 450, l: 5335 }, 1, 14, 0, 0, 6),
  mk('L', '1F Beam', 3, 'P1MB-03', 'P1MB-03(B2A-2)350x450x5835', 'B2A-2', { w: 350, b: 450, l: 5835 }, 1, 13, 0, 0, 6),
  mk('L', '1F Beam', 4, 'P1MB-04', 'P1MB-04(B2A-1)350x450x5435', 'B2A-1', { w: 350, b: 450, l: 5435 }, 1, 13, 0, 0, 6),
  mk('L', '1F Beam', 5, 'P1MB-05', 'P1MB-05(B2A-2)350x450x5835', 'B2A-2', { w: 350, b: 450, l: 5835 }, 1, 11, 0, 1, 5),
  mk('L', '1F Beam', 6, 'P1MB-06', 'P1MB-06(B6)250x300x2925', 'B6', { w: 250, b: 300, l: 2925 }, 1, 12, 0, 0, 5),
  mk('L', '1F Beam', 7, 'P1MB-07', 'P1MB-07(B2A)350x550x5435', 'B2A', { w: 350, b: 550, l: 5435 }, 1, 14, 0, 0, 5),
  mk('L', '1F Beam', 8, 'P1MB-08', 'P1MB-08(B2A-3)350x450x4635', 'B2A-3', { w: 350, b: 450, l: 4635 }, 1, 11, 0, 0, 5),
  mk('L', '1F Beam', 9, 'P1MB-09', 'P1MB-09(B2A-3)350x450x4535', 'B2A-3', { w: 350, b: 450, l: 4535 }, 1, 12, 0, 0, 6),
  mk('L', '1F Beam', 10, 'P1MB-10', 'P1MB-10(B2A-2)350x450x4835', 'B2A-2', { w: 350, b: 450, l: 4835 }, 1, 13, 0, 0, 5),
  mk('L', '1F Beam', 11, 'P1MB-11', 'P1MB-11(B2A-2)350x450x4635', 'B2A-2', { w: 350, b: 450, l: 4635 }, 1, 12, 0, 0, 6),
  mk('L', '1F Beam', 12, 'P1MB-12', 'P1MB-12(B1)350x550x6585', 'B1', { w: 350, b: 550, l: 6585 }, 1, 14, 0, 0, 5),
  mk('L', '1F Beam', 13, 'P1MB-13', 'P1MB-13(B2A-2)350x450x4635', 'B2A-2', { w: 350, b: 450, l: 4635 }, 1, 12, 0, 0, 6),
  mk('L', '1F Beam', 14, 'P1MB-14', 'P1MB-14(B6)250x300x2150', 'B6', { w: 250, b: 300, l: 2150 }, 1, 11, 0, 0, 5),
  mk('L', '1F Beam', 15, 'P1SB-01', 'P1SB-01(B3)250x400x1240', 'B3', { w: 250, b: 400, l: 1240 }, 1, 16, 0, 1, 4),
  mk('L', '1F Beam', 16, 'P1SB-02', 'P1SB-02(B3)250x400x4245', 'B3', { w: 250, b: 400, l: 4245 }, 1, 14, 0, 1, 4),
  mk('L', '1F Beam', 17, 'P1SB-03', 'P1SB-03(B3)250x400x1760', 'B3', { w: 250, b: 400, l: 1760 }, 1, 15, 0, 1, 4),
  mk('L', '1F Beam', 18, 'P1SB-04', 'P1SB-04(B3)250x400x1240', 'B3', { w: 250, b: 400, l: 1240 }, 1, 17, 0, 1, 4),
  mk('L', '1F Beam', 19, 'P1SB-05', 'P1SB-05(B3)250x400x3595', 'B3', { w: 250, b: 400, l: 3595 }, 1, 14, 0, 1, 4),
  mk('L', '1F Beam', 20, 'P1SB-06', 'P1SB-06(B3)250x450x3160', 'B3', { w: 250, b: 450, l: 3160 }, 1, 14, 0, 1, 4),
  mk('L', '1F Beam', 21, 'P1SB-07', 'P1SB-07(B6)250x300x4625', 'B6', { w: 250, b: 300, l: 4625 }, 1, 18, 0, 1, 4),
  mk('L', '1F Beam', 22, 'P1SB-08', 'P1SB-08(B6)250x350x4575', 'B6', { w: 250, b: 350, l: 4575 }, 1, 15, 0, 1, 4),
  mk('L', '1F Beam', 23, 'P1SB-09', 'P1SB-09(B6)250x300x1550', 'B6', { w: 250, b: 300, l: 1550 }, 1, 10, 0, 1, 5, 'with P1MB 5'),
  mk('L', '1F Beam', 24, 'P1SB-10', 'P1SB-10(B3)250x450x4835', 'B3', { w: 250, b: 450, l: 4835 }, 1, 12, 0, 1, 4),
  mk('L', '1F Beam', 25, 'P1SB-11', 'P1SB-11(B3)250x450x4635', 'B3', { w: 250, b: 450, l: 4635 }, 1, 14, 0, 1, 4),
  mk('L', '1F Beam', 26, 'P1SB-12', 'P1SB-12(B6)250x300x1100', 'B6', { w: 250, b: 300, l: 1100 }, 1, 16, 0, 1, 4),
  mk('L', '1F Beam', 27, 'P1SB-13', 'P1SB-13(B3)300x400x4375', 'B3', { w: 300, b: 400, l: 4375 }, 1, 15, 0, 1, 4),
  mk('L', '1F Beam', 28, 'P1SB-14', 'P1SB-14(B3)250x400x1335', 'B3', { w: 250, b: 400, l: 1335 }, 1, 14, 0, 1, 4),
  mk('L', '1F Beam', 29, 'P1SB-15', 'P1SB-15(B6)250x300x2450', 'B6', { w: 250, b: 300, l: 2450 }, 1, 15, 0, 1, 4),
  mk('L', '1F Beam', 30, 'P1SB-16', 'P1SB-16(B3)250x300x450', 'B3', { w: 250, b: 300, l: 450 }, 1, 15, 0, 1, 4),

  // RF Beam (21 members, Req = 462, Fin = 25, Del = 21, Stock = 4)
  mk('L', 'RF Beam', 1, 'PRMB-01', 'PRMB-01(B2B-1),350x450x5835', 'B2B-1', { w: 350, b: 450, l: 5835 }, 1, 2, 0, 0, 1),
  mk('L', 'RF Beam', 2, 'PRMB-02', 'PRMB-02(B2B-1)350x450x5335', 'B2B-1', { w: 350, b: 450, l: 5335 }, 1, 2, 0, 0, 1),
  mk('L', 'RF Beam', 3, 'PRMB-03', 'PRMB-03(B2B-2)350x450x5835', 'B2B-2', { w: 350, b: 450, l: 5835 }, 1, 2, 0, 0, 1),
  mk('L', 'RF Beam', 4, 'PRMB-04', 'PRMB-04(B2B-2)350x450x5435', 'B2B-2', { w: 350, b: 450, l: 5435 }, 1, 2, 0, 0, 1),
  mk('L', 'RF Beam', 5, 'PRMB-05', 'PRMB-05(B2B-1)350x450x5835', 'B2B-1', { w: 350, b: 450, l: 5835 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 6, 'PRMB-06', 'PRMB-06(B2B-1)350x450x4635', 'B2B-1', { w: 350, b: 450, l: 4635 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 7, 'PRMB-07', 'PRMB-07(B2A)350x450x4535', 'B2A', { w: 350, b: 450, l: 4535 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 8, 'PRMB-08', 'PRMB-08(B6A)250x300x1100', 'B6A', { w: 250, b: 300, l: 1100 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 9, 'PRMB-09', 'PRMB-09(B2B-1)350x450x4835', 'B2B-1', { w: 350, b: 450, l: 4835 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 10, 'PRMB-10', 'PRMB-10(B2B-1)350x450x4635', 'B2B-1', { w: 350, b: 450, l: 4635 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 11, 'PRMB-11', 'PRMB-11(B2B-1)350x450x4635', 'B2B-1', { w: 350, b: 450, l: 4635 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 12, 'PRSB-02', 'PRSB-02(B6)250x300x2600', 'B6', { w: 250, b: 300, l: 2600 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 13, 'PRSB-03', 'PRSB-03(B6)250x300x2475', 'B6', { w: 250, b: 300, l: 2475 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 14, 'PRSB-04', 'PRSB-04(B6)250x300x2450', 'B6', { w: 250, b: 300, l: 2450 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 15, 'PRSB-05', 'PRSB-05(B6)250x300x4625', 'B6', { w: 250, b: 300, l: 4625 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 16, 'PRSB-06', 'PRSB-06(B6)250x300x4575', 'B6', { w: 250, b: 300, l: 4575 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 17, 'PRSB-07', 'PRSB-07(B6A)250x300x1550', 'B6A', { w: 250, b: 300, l: 1550 }, 1, 1, 0, 0, 1, 'with PRSB 5'),
  mk('L', 'RF Beam', 18, 'PRSB-08', 'PRSB-08(B3A)250x450x4835', 'B3A', { w: 250, b: 450, l: 4835 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 19, 'PRSB-09', 'PRSB-09(B3A)250x450x4635', 'B3A', { w: 250, b: 450, l: 4635 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 20, 'PRSB-10', 'PRSB-10(B3A)250x450x4635', 'B3A', { w: 250, b: 450, l: 4635 }, 1, 1, 0, 0, 1),
  mk('L', 'RF Beam', 21, 'PRSB-11', 'PRSB-11(B3A)250x450x4635', 'B3A', { w: 250, b: 450, l: 4635 }, 1, 1, 0, 0, 1),

  // PC Stair (2 members, Req = 44, Fin = 4, Del = 2, Stock = 2)
  mk('L', 'PC Stair', 1, 'ST-01', 'ST01 (GF to Landing +2,333)', 'ST', { w: 1100, b: 150, l: 3640 }, 1, 2, 0, 0, 1),
  mk('L', 'PC Stair', 2, 'ST-02', 'ST02 (Landing to 1F +3,950)', 'ST', { w: 1100, b: 150, l: 2975 }, 1, 2, 0, 0, 1),

  // Bathtray (2 members, Req = 44, Fin = 40, Del = 2, Stock = 38)
  mk('L', 'Bathtray', 1, 'BT-01', 'BT01 (1F Bathroom B-C / 2-3)', 'BT', { w: 1545, b: 150, l: 3170 }, 1, 20, 0, 0, 1),
  mk('L', 'Bathtray', 2, 'BT-02', 'BT02 (1F Bathroom B-C / 1-2)', 'BT', { w: 1770, b: 150, l: 3295 }, 1, 20, 0, 0, 1),

  // PC Slab (1F) (13 types, Req = 2178, Fin = 1165, Del = 99, Stock = 1066)
  mk('L', 'PC Slab(1F)', 1, 'PS-750', 'PS -750 (350×50×750)', 'PS', { w: 350, b: 50, l: 750 }, 27, 200, 0, 0, 27),
  mk('L', 'PC Slab(1F)', 2, 'PS-900', 'PS -900 (350×50×900)', 'PS', { w: 350, b: 50, l: 900 }, 4, 32, 0, 0, 4),
  mk('L', 'PC Slab(1F)', 3, 'PS-1250', 'PS -1250 (350×50×1250)', 'PS', { w: 350, b: 50, l: 1250 }, 4, 40, 0, 0, 4),
  mk('L', 'PC Slab(1F)', 4, 'PS-1380', 'PS -1380 (350×50×1380)', 'PS', { w: 350, b: 50, l: 1380 }, 12, 120, 0, 0, 12),
  mk('L', 'PC Slab(1F)', 5, 'PS-1900', 'PS -1900 (350×50×1900)', 'PS', { w: 350, b: 50, l: 1900 }, 3, 24, 0, 0, 3),
  mk('L', 'PC Slab(1F)', 6, 'PS-2525', 'PS -2525 (350×50×2525)', 'PS', { w: 350, b: 50, l: 2525 }, 11, 120, 0, 0, 11),
  mk('L', 'PC Slab(1F)', 7, 'PTS-2525', 'PTS-2525 (990×50×2525)', 'PTS', { w: 990, b: 50, l: 2525 }, 1, 16, 0, 0, 1),
  mk('L', 'PC Slab(1F)', 8, 'PS-2595', 'PS -2595 (350×50×2595)', 'PS', { w: 350, b: 50, l: 2595 }, 9, 117, 0, 0, 9),
  mk('L', 'PC Slab(1F)', 9, 'PS-2650', 'PS -2650 (350×50×2650)', 'PS', { w: 350, b: 50, l: 2650 }, 4, 80, 0, 0, 4),
  mk('L', 'PC Slab(1F)', 10, 'PS-3300', 'PS -3300 (350×50×3300)', 'PS', { w: 350, b: 50, l: 3300 }, 6, 80, 0, 0, 6),
  mk('L', 'PC Slab(1F)', 11, 'PTS-3300', 'PTS -3300 (990×50×3300)', 'PTS', { w: 990, b: 50, l: 3300 }, 1, 16, 0, 0, 1),
  mk('L', 'PC Slab(1F)', 12, 'PS-3325', 'PS -3325 (350×50×3325)', 'PS', { w: 350, b: 50, l: 3325 }, 4, 80, 0, 0, 4),
  mk('L', 'PC Slab(1F)', 13, 'PS-3925', 'PS -3925 (350×50×3925)', 'PS', { w: 350, b: 50, l: 3925 }, 13, 240, 0, 0, 13),

  // PC Slab (RF) (18 types, Req = 660, Fin = 65, Del = 9, Stock = 56)
  mk('L', 'PC Slab(RF)', 1, 'PTS-825', 'PTS-825 (1615×40×825)', 'PTS', { w: 1615, b: 40, l: 825 }, 2, 4, 0, 0, 1),
  mk('L', 'PC Slab(RF)', 2, 'PTS1-825', 'PTS1-825 (1615×40×825)', 'PTS', { w: 1615, b: 40, l: 825 }, 1, 3, 0, 0, 1),
  mk('L', 'PC Slab(RF)', 3, 'PTS2-825', 'PTS 2-825 (1615×40×825)', 'PTS', { w: 1615, b: 40, l: 825 }, 1, 4, 0, 0, 1),
  mk('L', 'PC Slab(RF)', 4, 'PTS3-825', 'PTS3-825 (1615×40×825)', 'PTS', { w: 1615, b: 40, l: 825 }, 1, 2, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 5, 'PTS4-825', 'PTS4-825 (1665×40×825)', 'PTS', { w: 1665, b: 40, l: 825 }, 1, 2, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 6, 'PTS5-875', 'PTS5-875 (1550×40×875)', 'PTS', { w: 1550, b: 40, l: 875 }, 1, 2, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 7, 'PTS-900', 'PTS900 (1550×40×900)', 'PTS', { w: 1550, b: 40, l: 900 }, 2, 4, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 8, 'PTS1-900', 'PTS1-900 (1544×40×900)', 'PTS', { w: 1544, b: 40, l: 900 }, 1, 2, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 9, 'PTS-2200', 'PTS 2200 (1550×40×2200)', 'PTS', { w: 1550, b: 40, l: 2200 }, 4, 8, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 10, 'PTS1-2200', 'PTS1-2200 (1544×40×2200)', 'PTS', { w: 1544, b: 40, l: 2200 }, 2, 4, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 11, 'PTS-2950', 'PTS 2950 (1550×40×2950)', 'PTS', { w: 1550, b: 40, l: 2950 }, 4, 9, 0, 0, 4),
  mk('L', 'PC Slab(RF)', 12, 'PTS1-2950', 'PTS1-2950 (1544×40×2950)', 'PTS', { w: 1544, b: 40, l: 2950 }, 1, 3, 0, 0, 1),
  mk('L', 'PC Slab(RF)', 13, 'PTS1A-2950', 'PTS1A-2950 (1544×40×2950)', 'PTS', { w: 1544, b: 40, l: 2950 }, 1, 2, 0, 0, 1),
  mk('L', 'PC Slab(RF)', 14, 'PTS2-2950', 'PTS2-2950 (1615×40×2950)', 'PTS', { w: 1615, b: 40, l: 2950 }, 2, 4, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 15, 'PTS3-2950', 'PTS3-2950 (1615×40×2950)', 'PTS', { w: 1615, b: 40, l: 2950 }, 3, 6, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 16, 'PTS4-2950', 'PTS4-2950 (1615×40×2950)', 'PTS', { w: 1615, b: 40, l: 2950 }, 1, 2, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 17, 'PTS5-3000', 'PTS5-3000 (1500×40×3000)', 'PTS', { w: 1500, b: 40, l: 3000 }, 1, 2, 0, 0, 0),
  mk('L', 'PC Slab(RF)', 18, 'PTS5A-2950', 'PTS5A-2950 (1500×40×2950)', 'PTS', { w: 1500, b: 40, l: 2950 }, 1, 2, 0, 0, 0),
];

// Verbatim data from Production Report 28.12.26 (R) — TYPE-D 20 Nos (R)
// Plus mirrored remaining categories marked reportPending so the 3D/2D model covers all 97 marks
const TYPE_D_R_MEMBERS: ProductionMember[] = [
  // Column (11 members, Req = 220, Fin = 104, Today = 7, Tot = 111, Del = 24, Stock = 87)
  mk('R', 'Column', 1, 'PC1', 'PC1(C1)(350x450x7705)', 'C1', { w: 350, b: 450, l: 7705 }, 1, 8, 1, 0, 3),
  mk('R', 'Column', 2, 'PC2', 'PC2(C2)(350x350x7705)', 'C2', { w: 350, b: 350, l: 7705 }, 1, 14, 0, 0, 3),
  mk('R', 'Column', 3, 'PC3', 'PC3(C1)(450x350x7705)', 'C1', { w: 450, b: 350, l: 7705 }, 1, 15, 0, 0, 2),
  mk('R', 'Column', 4, 'PC4', 'PC4(C1)(350x450x7705)', 'C1', { w: 350, b: 450, l: 7705 }, 1, 9, 1, 0, 2),
  mk('R', 'Column', 5, 'PC5', 'PC5(C2)(350x350x7555)', 'C2', { w: 350, b: 350, l: 7555 }, 1, 9, 1, 0, 3),
  mk('R', 'Column', 6, 'PC6', 'PC6(C2)(350x350x7705)', 'C2', { w: 350, b: 350, l: 7705 }, 1, 10, 1, 0, 3),
  mk('R', 'Column', 7, 'PC7', 'PC7(C1)(350x450x7705)', 'C1', { w: 350, b: 450, l: 7705 }, 1, 5, 1, 0, 2),
  mk('R', 'Column', 8, 'PC8', 'PC8(C2)(350x350x7705)', 'C2', { w: 350, b: 350, l: 7705 }, 1, 8, 1, 0, 2),
  mk('R', 'Column', 9, 'PC9', 'PC9(C2)(350x350x7705)', 'C2', { w: 350, b: 350, l: 7705 }, 1, 16, 0, 0, 1),
  mk('R', 'Column', 10, 'PC10', 'PC10(C2)(350x350x3925)', 'C2', { w: 350, b: 350, l: 3925 }, 1, 6, 0, 0, 3),
  mk('R', 'Column', 11, 'PC11', 'PC11(C3)(350x350x2330)', 'C3', { w: 350, b: 350, l: 2330 }, 1, 4, 1, 0, 0),

  // 1F Beam (30 members, Req = 600, Fin = 46, Today = 4, Tot = 50, Del = 0, Stock = 50)
  mk('R', '1F Beam', 1, 'P1MB-01', 'P1MB-01(B2A-1),350x450x5835', 'B2A-1', { w: 350, b: 450, l: 5835 }, 1, 4, 0, 0, 0),
  mk('R', '1F Beam', 2, 'P1MB-02', 'P1MB-02(B2A-1)350x450x5335', 'B2A-1', { w: 350, b: 450, l: 5335 }, 1, 6, 1, 0, 0),
  mk('R', '1F Beam', 3, 'P1MB-03', 'P1MB-03(B2A-2)350x450x5835', 'B2A-2', { w: 350, b: 450, l: 5835 }, 1, 1, 1, 0, 0),
  mk('R', '1F Beam', 4, 'P1MB-04', 'P1MB-04(B2A-1)350x450x5435', 'B2A-1', { w: 350, b: 450, l: 5435 }, 1, 8, 0, 0, 0),
  mk('R', '1F Beam', 5, 'P1MB-05', 'P1MB-05(B2A-2)350x450x5835', 'B2A-2', { w: 350, b: 450, l: 5835 }, 1, 1, 1, 0, 0),
  mk('R', '1F Beam', 6, 'P1MB-06', 'P1MB-06(B6)250x300x2925', 'B6', { w: 250, b: 300, l: 2925 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 7, 'P1MB-07', 'P1MB-07(B2A)350x550x5435', 'B2A', { w: 350, b: 550, l: 5435 }, 1, 9, 0, 0, 0),
  mk('R', '1F Beam', 8, 'P1MB-08', 'P1MB-08(B2A-3)350x450x4635', 'B2A-3', { w: 350, b: 450, l: 4635 }, 1, 2, 0, 0, 0),
  mk('R', '1F Beam', 9, 'P1MB-09', 'P1MB-09(B2A-3)350x450x4535', 'B2A-3', { w: 350, b: 450, l: 4535 }, 1, 2, 0, 0, 0),
  mk('R', '1F Beam', 10, 'P1MB-10', 'P1MB-10(B2A-2)350x450x4835', 'B2A-2', { w: 350, b: 450, l: 4835 }, 1, 2, 0, 0, 0),
  mk('R', '1F Beam', 11, 'P1MB-11', 'P1MB-11(B2A-2)350x450x4635', 'B2A-2', { w: 350, b: 450, l: 4635 }, 1, 2, 0, 0, 0),
  mk('R', '1F Beam', 12, 'P1MB-12', 'P1MB-12(B1)350x550x6585', 'B1', { w: 350, b: 550, l: 6585 }, 1, 3, 0, 0, 0),
  mk('R', '1F Beam', 13, 'P1MB-13', 'P1MB-13(B2A-2)350x450x4635', 'B2A-2', { w: 350, b: 450, l: 4635 }, 1, 5, 0, 0, 0),
  mk('R', '1F Beam', 14, 'P1MB-14', 'P1MB-14(B6)250x300x2150', 'B6', { w: 250, b: 300, l: 2150 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 15, 'P1SB-01', 'P1SB-01(B3)250x400x1240', 'B3', { w: 250, b: 400, l: 1240 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 16, 'P1SB-02', 'P1SB-02(B3)250x400x4245', 'B3', { w: 250, b: 400, l: 4245 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 17, 'P1SB-03', 'P1SB-03(B3)250x400x1760', 'B3', { w: 250, b: 400, l: 1760 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 18, 'P1SB-04', 'P1SB-04(B3)250x400x1240', 'B3', { w: 250, b: 400, l: 1240 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 19, 'P1SB-05', 'P1SB-05(B3)250x400x3595', 'B3', { w: 250, b: 400, l: 3595 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 20, 'P1SB-06', 'P1SB-06(B3)250x450x3160', 'B3', { w: 250, b: 450, l: 3160 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 21, 'P1SB-07', 'P1SB-07(B6)250x300x4625', 'B6', { w: 250, b: 300, l: 4625 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 22, 'P1SB-08', 'P1SB-08(B6)250x350x4575', 'B6', { w: 250, b: 350, l: 4575 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 23, 'P1SB-09', 'P1SB-09(B6)250x300x1550', 'B6', { w: 250, b: 300, l: 1550 }, 1, 1, 1, 0, 0),
  mk('R', '1F Beam', 24, 'P1SB-10', 'P1SB-10(B3)250x450x4835', 'B3', { w: 250, b: 450, l: 4835 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 25, 'P1SB-11', 'P1SB-11(B3)250x450x4635', 'B3', { w: 250, b: 450, l: 4635 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 26, 'P1SB-12', 'P1SB-12(B6)250x300x1100', 'B6', { w: 250, b: 300, l: 1100 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 27, 'P1SB-13', 'P1SB-13(B3)300x400x4375', 'B3', { w: 300, b: 400, l: 4375 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 28, 'P1SB-14', 'P1SB-14(B3)250x400x1335', 'B3', { w: 250, b: 400, l: 1335 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 29, 'P1SB-15', 'P1SB-15(B6)250x300x2450', 'B6', { w: 250, b: 300, l: 2450 }, 1, 0, 0, 0, 0),
  mk('R', '1F Beam', 30, 'P1SB-16', 'P1SB-16(B3)250x300x450', 'B3', { w: 250, b: 300, l: 450 }, 1, 0, 0, 0, 0),

  // Remaining categories from Type-D (R) Shop Drawing Rev B (not yet reported on 28 Dec 1-page PDF)
  ...TYPE_D_L_MEMBERS.filter((m) => m.category !== 'Column' && m.category !== '1F Beam').map((m) =>
    mk('R', m.category, m.srNo, m.mark, m.spec, m.rcMark, m.sizeMm, m.qtyPerUnit, 0, 0, 0, 0, m.remark, true),
  ),
];

export const INITIAL_MEMBERS: ProductionMember[] = [...TYPE_D_L_MEMBERS, ...TYPE_D_R_MEMBERS];

export const INITIAL_BATCHES: BatchRecord[] = [
  {
    id: 'batch-1',
    name: 'Batch 1 — Master Plan Plots',
    unitsTotal: 42,
    unitsL: 22,
    unitsR: 20,
    targetWindow: 'Dec 2026 – Mar 2027',
    status: 'In Progress',
    installedUnits: 6,
    notes: 'Exact 42 Type-D plots on KVKT Master Plan (22 L + 20 R). Active Half Beam & Steel Plate NSG grouting on site.',
  },
  {
    id: 'batch-2',
    name: 'Batch 2 — Planned Extension',
    unitsTotal: 21,
    unitsL: 11,
    unitsR: 10,
    targetWindow: 'Apr 2027 – Jun 2027',
    status: 'Scheduled',
    installedUnits: 0,
    notes: 'Planned expansion from dashboard forecast. Accounts for 10-day April Thingyan festival shutdown (16 working days).',
  },
];

export const INITIAL_MILESTONES: Milestone[] = [
  {
    id: 'm-1',
    batchId: 'batch-1',
    phase: 'Shop Drawings',
    title: 'Type-D (L) Rev C & (R) Rev B Issued',
    date: '22–25 Oct 2026',
    metric: '42 Plots Named',
    status: 'Complete',
    notes: 'SMART Concrete Products Co., Ltd. issued complete shop drawings including custom PC6 pile cap for KT-66.',
  },
  {
    id: 'm-2',
    batchId: 'batch-1',
    phase: 'Production',
    title: 'Learning Curve Completed (~400 pcs)',
    date: '17 Dec 2026',
    metric: '27 pcs/day target',
    status: 'Complete',
    notes: 'Factory stabilized steady-state casting rate for structural members (66 pcs/unit basis).',
  },
  {
    id: 'm-3',
    batchId: 'batch-1',
    phase: 'Delivery Milestone',
    title: '10 Full Column Sets Delivered (Type-D L)',
    date: '28 Dec 2026',
    metric: '110 / 242 pcs',
    status: 'In Progress',
    notes: 'All 11 column marks (PC1–PC11) reached 10 pcs delivered on L; 4 full 1F Beam sets delivered (+17 pcs on 28 Dec).',
  },
  {
    id: 'm-4',
    batchId: 'batch-1',
    phase: 'Site Erection',
    title: 'Half Beam & Steel Plate NSG Grout Joint QC',
    date: 'Dec 2026 – Ongoing',
    metric: '6 / 42 Units',
    status: 'In Progress',
    notes: 'QA monitoring of non-shrink grout, baseplate alignment, and end-plate welding on P1SB-09 / PRSB-07.',
  },
  {
    id: 'm-5',
    batchId: 'batch-1',
    phase: 'Tooling',
    title: 'Mold Steel Modifications (Scheduled Note)',
    date: 'Jan 2027',
    metric: 'Ref. Only',
    status: 'Scheduled',
    notes: 'Planned mold steel adjustments noted in monitoring plan; steady-state output maintained.',
  },
  {
    id: 'm-6',
    batchId: 'batch-2',
    phase: 'Holiday Deduction',
    title: 'April Thingyan Festival Shutdown (-10 days)',
    date: 'Apr 2027',
    metric: '16 Days / 432 pcs',
    status: 'Planned',
    notes: 'Monthly capacity reduced from 702 pcs (26 working days) to 432 pcs (16 working days).',
  },
  {
    id: 'm-7',
    batchId: 'batch-2',
    phase: 'Completion',
    title: 'Final Type-D Casting & Handover',
    date: 'Jun 2027',
    metric: '63 Units (Planned)',
    status: 'Planned',
    notes: 'Target completion across Batch 1 (42 master plan plots) and planned Batch 2 extension (21 units).',
  },
];

export const INITIAL_DAILY_LOGS: DailyLogEntry[] = [
  {
    id: 'log-1',
    date: '2026-12-28',
    hand: 'L',
    batchId: 'batch-1',
    castPcs: 8,
    deliveredPcs: 17,
    installedUnits: 0,
    notes: 'Columns +8 cast (PC2, PC3, PC4, PC6, PC8, PC9, PC10, PC11). 1F Beams +17 delivered (P1MB-05 + P1SB-01 to P1SB-16).',
    priority: 'High',
    resolved: false,
  },
  {
    id: 'log-2',
    date: '2026-12-28',
    hand: 'R',
    batchId: 'batch-1',
    castPcs: 11,
    deliveredPcs: 0,
    installedUnits: 0,
    notes: 'Columns +7 cast (PC1, PC4, PC5, PC6, PC7, PC8, PC11). 1F Beams +4 cast (P1MB-02, P1MB-03, P1MB-05, P1SB-09).',
    priority: 'High',
    resolved: false,
  },
  {
    id: 'log-3',
    date: '2026-12-27',
    hand: 'L',
    batchId: 'batch-1',
    castPcs: 6,
    deliveredPcs: 13,
    installedUnits: 0,
    notes: 'Columns +6 cast (PC1, PC5, PC7, PC8, PC11). 1F Beams +13 delivered to site stock.',
    priority: 'Medium',
    resolved: true,
  },
  {
    id: 'log-4',
    date: '2026-12-27',
    hand: 'R',
    batchId: 'batch-1',
    castPcs: 11,
    deliveredPcs: 0,
    installedUnits: 0,
    notes: 'Columns +11 cast across PC1–PC11. Stockyard holds 80 columns and 46 1F beams ready for delivery.',
    priority: 'Medium',
    resolved: true,
  },
  {
    id: 'log-5',
    date: '2026-12-17',
    hand: 'All',
    batchId: 'batch-1',
    castPcs: 27,
    deliveredPcs: 0,
    installedUnits: 1,
    notes: 'Learning curve complete (~400 structural pcs). Half Beam & Steel Plate NSG grout joint inspection passed on site.',
    priority: 'High',
    resolved: false,
  },
];

// Helper to build beam geometry between two (x,z) endpoints in mm
function beamSeg(
  mark: string,
  category: MemberCategory,
  level: '1F' | 'RF',
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  wSec: number,
  hSec: number,
  topY: number,
  gridLabel?: string,
): GeometryBox {
  const isHoriz = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const spanX = Math.max(Math.abs(x2 - x1), wSec);
  const spanZ = Math.max(Math.abs(z2 - z1), wSec);
  return {
    id: `${level}-${mark}`,
    mark,
    category,
    level,
    x: cx,
    y: topY - hSec / 2,
    z: cz,
    w: isHoriz ? Math.max(spanX - 160, 350) : wSec,
    h: hSec,
    d: isHoriz ? wSec : Math.max(spanZ - 160, 350),
    kind: 'beam',
    gridLabel,
  };
}

// Single source of truth for Type-D (R) structural coordinates (mm) from ST-206-A, ST-212-A, ST-213-A, ST-214-A, ST-215-A
// Origin at Grid (A,1) = (0,0). Grid A=0, B=5900, C=12300, Cantilever=13350. Grid 1=0, 2=5200, 3=10500, 4=12300.
// Type-D (L) Rev C is mirrored exactly via: xL = 12300 - xR
export const TYPE_D_R_GEOMETRY: GeometryBox[] = [
  // === COLUMNS (GF -25 to TOC) ===
  { id: 'col-PC1', mark: 'PC1', category: 'Column', level: 'GF', x: 12300, y: 3827.5, z: 0, w: 350, h: 7705, d: 450, kind: 'column', gridLabel: 'C-1' },
  { id: 'col-PC2', mark: 'PC2', category: 'Column', level: 'GF', x: 5900, y: 3827.5, z: 0, w: 350, h: 7705, d: 350, kind: 'column', gridLabel: 'B-1' },
  { id: 'col-PC3', mark: 'PC3', category: 'Column', level: 'GF', x: 0, y: 3827.5, z: 0, w: 450, h: 7705, d: 350, kind: 'column', gridLabel: 'A-1' },
  { id: 'col-PC4', mark: 'PC4', category: 'Column', level: 'GF', x: 12300, y: 3827.5, z: 5200, w: 350, h: 7705, d: 450, kind: 'column', gridLabel: 'C-2' },
  { id: 'col-PC5', mark: 'PC5', category: 'Column', level: 'GF', x: 5900, y: 3752.5, z: 5200, w: 350, h: 7555, d: 350, kind: 'column', gridLabel: 'B-2' },
  { id: 'col-PC6', mark: 'PC6', category: 'Column', level: 'GF', x: 0, y: 3827.5, z: 5200, w: 350, h: 7705, d: 350, kind: 'column', gridLabel: 'A-2' },
  { id: 'col-PC7', mark: 'PC7', category: 'Column', level: 'GF', x: 12300, y: 3827.5, z: 10500, w: 350, h: 7705, d: 450, kind: 'column', gridLabel: 'C-3' },
  { id: 'col-PC8', mark: 'PC8', category: 'Column', level: 'GF', x: 5900, y: 3827.5, z: 10500, w: 350, h: 7705, d: 350, kind: 'column', gridLabel: 'B-3' },
  { id: 'col-PC9', mark: 'PC9', category: 'Column', level: 'GF', x: 5900, y: 3827.5, z: 12300, w: 350, h: 7705, d: 350, kind: 'column', gridLabel: 'B-4' },
  { id: 'col-PC10', mark: 'PC10', category: 'Column', level: 'GF', x: 0, y: 1937.5, z: 12300, w: 350, h: 3925, d: 350, kind: 'column', gridLabel: 'A-4' },
  { id: 'col-PC11', mark: 'PC11', category: 'Column', level: 'GF', x: 1190, y: 1140, z: 0, w: 350, h: 2330, d: 350, kind: 'column', gridLabel: 'Stair 1' },

  // === 1F MAIN BEAMS (ST-212-A) ===
  beamSeg('P1MB-01', '1F Beam', '1F', 5900, 0, 12300, 0, 350, 450, 3850, 'Grid 1 (B–C)'),
  beamSeg('P1MB-02', '1F Beam', '1F', 0, 0, 5900, 0, 350, 450, 3850, 'Grid 1 (A–B)'),
  beamSeg('P1MB-03', '1F Beam', '1F', 5900, 5200, 12300, 5200, 350, 450, 3850, 'Grid 2 (B–C)'),
  beamSeg('P1MB-04', '1F Beam', '1F', 0, 5200, 5900, 5200, 350, 450, 3850, 'Grid 2 (A–B)'),
  beamSeg('P1MB-05', '1F Beam', '1F', 5900, 10500, 12300, 10500, 350, 450, 3850, 'Grid 3 (B–C)'),
  beamSeg('P1MB-06', '1F Beam', '1F', 8700, 12300, 12300, 12300, 250, 300, 3800, 'Grid 4 (East)'),
  beamSeg('P1MB-07', '1F Beam', '1F', 0, 12300, 5900, 12300, 350, 550, 3900, 'Grid 4 (A–B)'),
  beamSeg('P1MB-08', '1F Beam', '1F', 12300, 5200, 12300, 10500, 350, 450, 3850, 'Grid C (2–3)'),
  beamSeg('P1MB-09', '1F Beam', '1F', 12300, 0, 12300, 5200, 350, 450, 3850, 'Grid C (1–2)'),
  beamSeg('P1MB-10', '1F Beam', '1F', 5900, 5200, 5900, 10500, 350, 450, 3850, 'Grid B (2–3)'),
  beamSeg('P1MB-11', '1F Beam', '1F', 5900, 0, 5900, 5200, 350, 450, 3850, 'Grid B (1–2)'),
  beamSeg('P1MB-12', '1F Beam', '1F', 0, 5200, 0, 12300, 350, 550, 3900, 'Grid A (2–4)'),
  beamSeg('P1MB-13', '1F Beam', '1F', 0, 0, 0, 5200, 350, 450, 3850, 'Grid A (1–2)'),
  beamSeg('P1MB-14', '1F Beam', '1F', 5900, 12300, 8700, 12300, 250, 300, 3800, 'Grid 4 (Mid)'),

  // === 1F SECONDARY BEAMS (ST-212-A) ===
  beamSeg('P1SB-01', '1F Beam', '1F', 4345, 0, 4345, 1900, 250, 400, 3850, 'Stair East'),
  beamSeg('P1SB-02', '1F Beam', '1F', 1575, 1450, 4345, 1450, 250, 400, 3850, 'Stair South'),
  beamSeg('P1SB-03', '1F Beam', '1F', 5900, 4950, 8050, 4950, 250, 400, 3850, 'Bay B-2'),
  beamSeg('P1SB-04', '1F Beam', '1F', 4345, 3475, 4345, 5200, 250, 400, 3850, 'Bay A-B/2'),
  beamSeg('P1SB-05', '1F Beam', '1F', 1575, 3475, 4345, 3475, 250, 400, 3850, 'Bay A-B Mid'),
  beamSeg('P1SB-06', '1F Beam', '1F', 8700, 7025, 12300, 7025, 250, 450, 3850, 'BT-01 South'),
  beamSeg('P1SB-07', '1F Beam', '1F', 13350, 5200, 13350, 10500, 250, 300, 3800, 'Edge 2–3'),
  beamSeg('P1SB-08', '1F Beam', '1F', 13350, 0, 13350, 5200, 250, 350, 3800, 'Edge 1–2'),
  beamSeg('P1SB-09', '1F Beam', '1F', 8700, 10500, 8700, 12300, 250, 300, 3800, 'Bay 3–4'),
  beamSeg('P1SB-10', '1F Beam', '1F', 8700, 5200, 8700, 10500, 250, 450, 3850, 'Bay B-C/2–3'),
  beamSeg('P1SB-11', '1F Beam', '1F', 8050, 0, 8050, 5200, 250, 450, 3850, 'BT-02 East'),
  beamSeg('P1SB-12', '1F Beam', '1F', 5900, 10500, 5900, 12300, 250, 300, 3800, 'Grid B (3–4)'),
  beamSeg('P1SB-13', '1F Beam', '1F', 0, 1900, 4345, 1900, 300, 400, 3850, 'Bay A-B North'),
  beamSeg('P1SB-14', '1F Beam', '1F', 1575, 1900, 1575, 3475, 250, 400, 3850, 'Bay A Mid'),
  beamSeg('P1SB-15', '1F Beam', '1F', 13350, 10500, 13350, 12300, 250, 300, 3800, 'Edge 3–4'),
  beamSeg('P1SB-16', '1F Beam', '1F', 12300, 7025, 13350, 7025, 250, 300, 3800, 'Cant. Tie'),

  // === RF MAIN BEAMS (ST-213-A) ===
  beamSeg('PRMB-01', 'RF Beam', 'RF', 5900, 0, 12300, 0, 350, 450, 7590, 'RF Grid 1 (B–C)'),
  beamSeg('PRMB-02', 'RF Beam', 'RF', 0, 0, 5900, 0, 350, 450, 7590, 'RF Grid 1 (A–B)'),
  beamSeg('PRMB-03', 'RF Beam', 'RF', 5900, 5200, 12300, 5200, 350, 450, 7590, 'RF Grid 2 (B–C)'),
  beamSeg('PRMB-04', 'RF Beam', 'RF', 0, 5200, 5900, 5200, 350, 450, 7590, 'RF Grid 2 (A–B)'),
  beamSeg('PRMB-05', 'RF Beam', 'RF', 5900, 10500, 12300, 10500, 350, 450, 7590, 'RF Grid 3 (B–C)'),
  beamSeg('PRMB-06', 'RF Beam', 'RF', 12300, 5200, 12300, 10500, 350, 450, 7590, 'RF Grid C (2–3)'),
  beamSeg('PRMB-07', 'RF Beam', 'RF', 12300, 0, 12300, 5200, 350, 450, 7590, 'RF Grid C (1–2)'),
  beamSeg('PRMB-08', 'RF Beam', 'RF', 5900, 10500, 5900, 12300, 250, 300, 7590, 'RF Grid B (3–4)'),
  beamSeg('PRMB-09', 'RF Beam', 'RF', 5900, 5200, 5900, 10500, 350, 450, 7590, 'RF Grid B (2–3)'),
  beamSeg('PRMB-10', 'RF Beam', 'RF', 5900, 0, 5900, 5200, 350, 450, 7590, 'RF Grid B (1–2)'),
  beamSeg('PRMB-11', 'RF Beam', 'RF', 0, 0, 0, 5200, 350, 450, 7590, 'RF Grid A (1–2)'),

  // === RF SECONDARY BEAMS (ST-213-A) ===
  beamSeg('PRSB-02', 'RF Beam', 'RF', 9025, 12300, 12300, 12300, 250, 300, 7590, 'RF Grid 4 (East)'),
  beamSeg('PRSB-03', 'RF Beam', 'RF', 5900, 12300, 9025, 12300, 250, 300, 7590, 'RF Grid 4 (West)'),
  beamSeg('PRSB-04', 'RF Beam', 'RF', 13350, 10500, 13350, 12300, 250, 300, 7590, 'RF Edge 3–4'),
  beamSeg('PRSB-05', 'RF Beam', 'RF', 13350, 5200, 13350, 10500, 250, 300, 7590, 'RF Edge 2–3'),
  beamSeg('PRSB-06', 'RF Beam', 'RF', 13350, 0, 13350, 5200, 250, 300, 7590, 'RF Edge 1–2'),
  beamSeg('PRSB-07', 'RF Beam', 'RF', 9025, 10500, 9025, 12300, 250, 300, 7590, 'RF Bay 3–4'),
  beamSeg('PRSB-08', 'RF Beam', 'RF', 9025, 5200, 9025, 10500, 250, 450, 7590, 'RF Bay 2–3'),
  beamSeg('PRSB-09', 'RF Beam', 'RF', 9025, 0, 9025, 5200, 250, 450, 7590, 'RF Bay 1–2'),
  beamSeg('PRSB-10', 'RF Beam', 'RF', 4850, 0, 4850, 5200, 250, 450, 7590, 'RF A-B East'),
  beamSeg('PRSB-11', 'RF Beam', 'RF', 2500, 0, 2500, 5200, 250, 450, 7590, 'RF A-B West'),

  // === STAIRS (ST-326-B) ===
  {
    id: 'stair-ST-01',
    mark: 'ST-01',
    category: 'PC Stair',
    level: 'STAIR',
    x: 680,
    y: 1160,
    z: 2800,
    w: 1100,
    h: 180,
    d: 4050,
    kind: 'stair',
    rotationX: 0.56,
    gridLabel: 'GF→Landing',
  },
  {
    id: 'stair-ST-02',
    mark: 'ST-02',
    category: 'PC Stair',
    level: 'STAIR',
    x: 2700,
    y: 3080,
    z: 750,
    w: 3150,
    h: 180,
    d: 1100,
    kind: 'stair',
    rotationZ: -0.49,
    gridLabel: 'Landing→1F',
  },

  // === BATHTRAYS (ST-212-A / ST-214-A) ===
  { id: 'bt-BT-01', mark: 'BT-01', category: 'Bathtray', level: '1F', x: 10500, y: 3825, z: 6100, w: 3170, h: 160, d: 1545, kind: 'bathtray', gridLabel: '1F Bath 2–3' },
  { id: 'bt-BT-02', mark: 'BT-02', category: 'Bathtray', level: '1F', x: 6975, y: 3825, z: 1800, w: 1770, h: 160, d: 3295, kind: 'bathtray', gridLabel: '1F Bath 1–2' },

  // === 1F SLAB ZONES (ST-214-A) ===
  { id: 's1-PS-750', mark: 'PS-750', category: 'PC Slab(1F)', level: '1F', x: 12825, y: 3890, z: 6150, w: 850, h: 90, d: 9800, kind: 'slab', gridLabel: 'Cantilever C' },
  { id: 's1-PS-900', mark: 'PS-900', category: 'PC Slab(1F)', level: '1F', x: 12825, y: 3890, z: 11400, w: 850, h: 90, d: 1500, kind: 'slab', gridLabel: 'Cantilever C-4' },
  { id: 's1-PS-1250', mark: 'PS-1250', category: 'PC Slab(1F)', level: '1F', x: 785, y: 3890, z: 4340, w: 1250, h: 90, d: 1450, kind: 'slab', gridLabel: 'Bay A-2' },
  { id: 's1-PS-1380', mark: 'PS-1380', category: 'PC Slab(1F)', level: '1F', x: 5120, y: 3890, z: 2600, w: 1320, h: 90, d: 4800, kind: 'slab', gridLabel: 'Bay B-1/2' },
  { id: 's1-PS-1900', mark: 'PS-1900', category: 'PC Slab(1F)', level: '1F', x: 6975, y: 3890, z: 4300, w: 1900, h: 90, d: 1100, kind: 'slab', gridLabel: 'Bay B-2' },
  { id: 's1-PS-2525', mark: 'PS-2525', category: 'PC Slab(1F)', level: '1F', x: 7300, y: 3890, z: 8000, w: 2525, h: 90, d: 4400, kind: 'slab', gridLabel: 'Bay B-3' },
  { id: 's1-PTS-2525', mark: 'PTS-2525', category: 'PC Slab(1F)', level: '1F', x: 7300, y: 3890, z: 5750, w: 2525, h: 95, d: 990, kind: 'slab', gridLabel: 'Bay B-2 Truss' },
  { id: 's1-PS-2595', mark: 'PS-2595', category: 'PC Slab(1F)', level: '1F', x: 2960, y: 3890, z: 3450, w: 2595, h: 90, d: 3100, kind: 'slab', gridLabel: 'Bay A-B Mid' },
  { id: 's1-PS-2650', mark: 'PS-2650', category: 'PC Slab(1F)', level: '1F', x: 7300, y: 3890, z: 11400, w: 2550, h: 90, d: 1500, kind: 'slab', gridLabel: 'Bay B-4' },
  { id: 's1-PS-3300', mark: 'PS-3300', category: 'PC Slab(1F)', level: '1F', x: 10500, y: 3890, z: 8250, w: 3300, h: 90, d: 2150, kind: 'slab', gridLabel: 'Bay C-3' },
  { id: 's1-PTS-3300', mark: 'PTS-3300', category: 'PC Slab(1F)', level: '1F', x: 10500, y: 3890, z: 9850, w: 3300, h: 95, d: 990, kind: 'slab', gridLabel: 'Bay C-3 Truss' },
  { id: 's1-PS-3325', mark: 'PS-3325', category: 'PC Slab(1F)', level: '1F', x: 10500, y: 3890, z: 11400, w: 3300, h: 90, d: 1500, kind: 'slab', gridLabel: 'Bay C-4' },
  { id: 's1-PS-3925', mark: 'PS-3925', category: 'PC Slab(1F)', level: '1F', x: 10150, y: 3890, z: 2600, w: 3925, h: 90, d: 4800, kind: 'slab', gridLabel: 'Bay B-C 1–2' },

  // === RF SLAB ZONES (ST-215-A) ===
  { id: 'sr-PTS-2200', mark: 'PTS-2200', category: 'PC Slab(RF)', level: 'RF', x: 3675, y: 7635, z: 3400, w: 2150, h: 75, d: 3100, kind: 'slab', gridLabel: 'RF A-B Mid' },
  { id: 'sr-PTS1-2200', mark: 'PTS1-2200', category: 'PC Slab(RF)', level: 'RF', x: 1250, y: 7635, z: 2600, w: 2200, h: 75, d: 4800, kind: 'slab', gridLabel: 'RF A 1–2' },
  { id: 'sr-PTS-900', mark: 'PTS-900', category: 'PC Slab(RF)', level: 'RF', x: 5375, y: 7635, z: 3400, w: 900, h: 75, d: 3100, kind: 'slab', gridLabel: 'RF B Strip' },
  { id: 'sr-PTS1-900', mark: 'PTS1-900', category: 'PC Slab(RF)', level: 'RF', x: 5375, y: 7635, z: 900, w: 900, h: 75, d: 1500, kind: 'slab', gridLabel: 'RF B-1' },
  { id: 'sr-PTS-2950', mark: 'PTS-2950', category: 'PC Slab(RF)', level: 'RF', x: 10650, y: 7635, z: 3400, w: 2950, h: 75, d: 3100, kind: 'slab', gridLabel: 'RF B-C 1–2' },
  { id: 'sr-PTS1-2950', mark: 'PTS1-2950', category: 'PC Slab(RF)', level: 'RF', x: 10650, y: 7635, z: 900, w: 2950, h: 75, d: 1500, kind: 'slab', gridLabel: 'RF C-1' },
  { id: 'sr-PTS1A-2950', mark: 'PTS1A-2950', category: 'PC Slab(RF)', level: 'RF', x: 7460, y: 7635, z: 900, w: 2950, h: 75, d: 1500, kind: 'slab', gridLabel: 'RF B-1' },
  { id: 'sr-PTS2-2950', mark: 'PTS2-2950', category: 'PC Slab(RF)', level: 'RF', x: 9025, y: 7635, z: 6050, w: 5800, h: 75, d: 1500, kind: 'slab', gridLabel: 'RF 2–3 N' },
  { id: 'sr-PTS3-2950', mark: 'PTS3-2950', category: 'PC Slab(RF)', level: 'RF', x: 9025, y: 7635, z: 7700, w: 5800, h: 75, d: 1600, kind: 'slab', gridLabel: 'RF 2–3 M' },
  { id: 'sr-PTS4-2950', mark: 'PTS4-2950', category: 'PC Slab(RF)', level: 'RF', x: 9025, y: 7635, z: 9450, w: 5800, h: 75, d: 1600, kind: 'slab', gridLabel: 'RF 2–3 S' },
  { id: 'sr-PTS5-3000', mark: 'PTS5-3000', category: 'PC Slab(RF)', level: 'RF', x: 7460, y: 7635, z: 11400, w: 2950, h: 75, d: 1500, kind: 'slab', gridLabel: 'RF B-4' },
  { id: 'sr-PTS5A-2950', mark: 'PTS5A-2950', category: 'PC Slab(RF)', level: 'RF', x: 10650, y: 7635, z: 11400, w: 2950, h: 75, d: 1500, kind: 'slab', gridLabel: 'RF C-4' },
  { id: 'sr-PTS-825', mark: 'PTS-825', category: 'PC Slab(RF)', level: 'RF', x: 12825, y: 7635, z: 2600, w: 850, h: 75, d: 3100, kind: 'slab', gridLabel: 'RF Edge 1–2' },
  { id: 'sr-PTS1-825', mark: 'PTS1-825', category: 'PC Slab(RF)', level: 'RF', x: 12825, y: 7635, z: 775, w: 850, h: 75, d: 1350, kind: 'slab', gridLabel: 'RF Edge C-1' },
  { id: 'sr-PTS2-825', mark: 'PTS2-825', category: 'PC Slab(RF)', level: 'RF', x: 12825, y: 7635, z: 4400, w: 850, h: 75, d: 1400, kind: 'slab', gridLabel: 'RF Edge C-2' },
  { id: 'sr-PTS3-825', mark: 'PTS3-825', category: 'PC Slab(RF)', level: 'RF', x: 12825, y: 7635, z: 6050, w: 850, h: 75, d: 1500, kind: 'slab', gridLabel: 'RF Edge 2–3N' },
  { id: 'sr-PTS4-825', mark: 'PTS4-825', category: 'PC Slab(RF)', level: 'RF', x: 12825, y: 7635, z: 9450, w: 850, h: 75, d: 1600, kind: 'slab', gridLabel: 'RF Edge 2–3S' },
  { id: 'sr-PTS5-875', mark: 'PTS5-875', category: 'PC Slab(RF)', level: 'RF', x: 12825, y: 7635, z: 11400, w: 850, h: 75, d: 1500, kind: 'slab', gridLabel: 'RF Edge 3–4' },
];

export function getGeometryForHand(hand: MemberHand): GeometryBox[] {
  if (hand === 'R') return TYPE_D_R_GEOMETRY;
  // Exact mirror of Rev B -> Rev C across center of main 12,300mm grid
  return TYPE_D_R_GEOMETRY.map((box) => ({
    ...box,
    x: 12300 - box.x,
    rotationZ: box.rotationZ ? -box.rotationZ : undefined,
    gridLabel: box.gridLabel,
  }));
}

// Exact KVKT Master Plan Plots (Total = 110 plots) from Shop Drawing page 2
const TYPE_D_L_IDS = new Set([
  'KT-52', 'KT-54', 'KT-56', 'KT-59', 'KT-61', 'KT-63', 'KT-65',
  'KT-69', 'KT-71', 'KT-73', 'KT-75', 'KT-78', 'KT-79',
  'KT-106', 'KT-108', 'KT-110', 'KT-113', 'KT-115', 'KT-117', 'KT-119', 'KT-122', 'KT-124',
]);

const TYPE_D_R_IDS = new Set([
  'KT-53', 'KT-55', 'KT-57', 'KT-60', 'KT-62', 'KT-64', 'KT-66',
  'KT-68', 'KT-70', 'KT-72', 'KT-74', 'KT-77',
  'KT-107', 'KT-109', 'KT-111', 'KT-114', 'KT-116', 'KT-118', 'KT-120', 'KT-123',
]);

// Initial site progression aligned with 10 L full column sets & 4 L beam sets delivered (6 units active)
const SITE_STATUS_OVERRIDES: Record<string, MasterPlot['siteStatus']> = {
  'KT-52': 'Completed',
  'KT-54': 'Completed',
  'KT-56': '1F Beam/Slab',
  'KT-59': '1F Beam/Slab',
  'KT-61': 'Column Erected',
  'KT-63': 'Column Erected',
  'KT-65': 'Column Erected',
  'KT-69': 'Column Erected',
  'KT-71': 'Column Erected',
  'KT-73': 'Column Erected',
  'KT-53': 'Foundation',
  'KT-55': 'Foundation',
  'KT-57': 'Foundation',
  'KT-66': 'Foundation',
};

function makePlot(
  id: string,
  type: MasterPlot['type'],
  zone: MasterPlot['zone'],
  row: number,
  col: number,
): MasterPlot {
  const hand: MemberHand | undefined =
    type === 'Type-D' ? (TYPE_D_L_IDS.has(id) ? 'L' : TYPE_D_R_IDS.has(id) ? 'R' : undefined) : undefined;
  const areaLabel =
    type === 'Type-A' ? 'Waterfront' : type === 'Type-B' ? "80' × 80'" : type === 'Type-C' ? "80' × 60'" : "60' × 60'";
  return {
    id,
    type,
    hand,
    areaLabel,
    zone,
    row,
    col,
    specialNote:
      id === 'KT-66'
        ? 'Special 6-pile cap (PC6) foundation — see ST-202-A, ST-204-A & ST-303-B.'
        : undefined,
    siteStatus: SITE_STATUS_OVERRIDES[id] || (type === 'Type-D' ? 'Not Started' : 'Not Started'),
  };
}

// Preserving EXACT master plan plot naming (KV-1..KV-50, KT-51..KT-124 — 110 plots total)
export const MASTER_PLAN_PLOTS: MasterPlot[] = [
  // Row 0: Type-A (10 plots, waterfront north)
  ...['KV-1', 'KV-2', 'KV-3', 'KV-5', 'KV-6', 'KV-7', 'KV-8', 'KV-9', 'KV-10', 'KV-11'].map((id, i) =>
    makePlot(id, 'Type-A', 'north', 0, i),
  ),
  // Row 1: Type-B North (12 plots)
  ...['KV-24', 'KV-23', 'KV-21', 'KV-20', 'KV-19', 'KV-18', 'KV-17', 'KV-16', 'KV-15', 'KV-14', 'KV-12'].map((id, i) =>
    makePlot(id, 'Type-B', 'upper-mid', 1, i),
  ),
  // Row 2: Type-B Second (12 plots)
  ...['KV-25', 'KV-26', 'KV-27', 'KV-28', 'KV-29', 'KV-30', 'KV-32', 'KV-33', 'KV-34', 'KV-35', 'KV-36', 'KV-37'].map((id, i) =>
    makePlot(id, 'Type-B', 'upper-mid', 2, i),
  ),
  // Row 3: Type-B Third (11 plots across boulevard)
  ...['KV-50', 'KV-48', 'KV-47', 'KV-46', 'KV-45', 'KV-44', 'KV-43', 'KV-42', 'KV-41', 'KV-39', 'KV-38'].map((id, i) =>
    makePlot(id, 'Type-B', 'mid-row-1', 3, i),
  ),
  // Row 4: KT-51 (C) + Type-D row (KT-52..KT-65)
  makePlot('KT-51', 'Type-C', 'mid-row-2', 4, 0),
  ...['KT-52', 'KT-53', 'KT-54', 'KT-55', 'KT-56', 'KT-57', 'KT-59', 'KT-60', 'KT-61', 'KT-62', 'KT-63', 'KT-64', 'KT-65'].map(
    (id, i) => makePlot(id, 'Type-D', 'mid-row-2', 4, i + 1),
  ),
  // Row 5: Type-D row (KT-79..KT-66)
  ...['KT-79', 'KT-78', 'KT-77', 'KT-75', 'KT-74', 'KT-73', 'KT-72', 'KT-71', 'KT-70', 'KT-69', 'KT-68', 'KT-66'].map(
    (id, i) => makePlot(id, 'Type-D', 'lower-mid', 5, i),
  ),
  // Row 6: Type-C row (KT-80..KT-92)
  ...['KT-80', 'KT-81', 'KT-82', 'KT-83', 'KT-84', 'KT-86', 'KT-87', 'KT-88', 'KT-89', 'KT-90', 'KT-91', 'KT-92'].map(
    (id, i) => makePlot(id, 'Type-C', 'lower-mid', 6, i),
  ),
  // Row 7: KT-104 (Type-B) + Type-C row (KT-102..KT-93)
  makePlot('KT-104', 'Type-B', 'inner', 7, 0),
  ...['KT-102', 'KT-101', 'KT-100', 'KT-99', 'KT-98', 'KT-97', 'KT-96', 'KT-95', 'KT-93'].map((id, i) =>
    makePlot(id, 'Type-C', 'inner', 7, i + 1),
  ),
  // Row 8: KT-105 (Type-C) + Type-D row (KT-106..KT-115)
  makePlot('KT-105', 'Type-C', 'inner', 8, 0),
  ...['KT-106', 'KT-107', 'KT-108', 'KT-109', 'KT-110', 'KT-111', 'KT-113', 'KT-114', 'KT-115'].map((id, i) =>
    makePlot(id, 'Type-D', 'inner', 8, i + 1),
  ),
  // Row 9: South Type-D row (KT-124..KT-116)
  ...['KT-124', 'KT-123', 'KT-122', 'KT-120', 'KT-119', 'KT-118', 'KT-117', 'KT-116'].map((id, i) =>
    makePlot(id, 'Type-D', 'south-row', 9, i),
  ),
];

// Helper to verify exact totals:
// Type-D L = 22, Type-D R = 20 (Total Type-D = 42!)
export const MASTER_PLAN_COUNTS = {
  'Type-A': 10,
  'Type-B': 35,
  'Type-C': 23,
  'Type-D': 42,
  'Type-D (L)': 22,
  'Type-D (R)': 20,
};

// Monthly forecast builder (Dec 2026 - Jun 2027) honoring Thingyan April -10 days
export function buildForecastData(
  castPcsActual: number,
  deliveredPcsActual: number,
  scopeMax: number,
  dailyRate: number,
) {
  const months = [
    { month: 'Dec 2026', days: 26, cap: Math.max(400, castPcsActual) },
    { month: 'Jan 2027', days: 26, cap: dailyRate * 26 },
    { month: 'Feb 2027', days: 26, cap: dailyRate * 26 },
    { month: 'Mar 2027', days: 26, cap: dailyRate * 26 },
    { month: 'Apr 2027', days: 16, cap: dailyRate * 16 }, // -10 days Thingyan
    { month: 'May 2027', days: 26, cap: dailyRate * 26 },
    { month: 'Jun 2027', days: 26, cap: dailyRate * 26 },
  ];

  let cumCast = 0;
  let cumDel = 0;
  return months.map((m, idx) => {
    const monthlyCast = idx === 0
      ? Math.min(castPcsActual, scopeMax)
      : Math.min(m.cap, Math.max(0, scopeMax - cumCast));
    cumCast += monthlyCast;
    const targetCumDel = idx === 0 ? deliveredPcsActual : Math.max(0, cumCast - 132);
    const monthlyDel = Math.max(0, Math.min(scopeMax, targetCumDel) - cumDel);
    cumDel += monthlyDel;
    return {
      month: m.month,
      days: m.days,
      monthlyCast,
      monthlyDel,
      cumCast,
      cumDel,
    };
  });
}

export function getMemberStatusColor(
  member: ProductionMember | undefined,
  mode: 'status' | 'category',
  isSelected: boolean,
  isDark: boolean,
): string {
  if (isSelected) return '#F59E0B';
  if (!member) return isDark ? '#334155' : '#CBD5E1';
  if (mode === 'category') return CATEGORY_COLORS[member.category];
  if (member.reportPending) return isDark ? '#273244' : '#E2E8F0';
  const prodPct = member.reqQty > 0 ? member.totalProd / member.reqQty : 0;
  const delPct = member.reqQty > 0 ? member.totalDelivery / member.reqQty : 0;
  if (delPct >= 0.4) return '#059669'; // Delivered high (Emerald)
  if (delPct > 0) return '#0EA5E9'; // Partially delivered (Sky)
  if (member.stocking > 0 || prodPct > 0) return '#D97706'; // Cast & Stocking (Amber)
  return isDark ? '#334155' : '#CBD5E1'; // Not started
}

export function getMemberStatusLabel(member: ProductionMember | undefined): string {
  if (!member) return 'Unlinked';
  if (member.reportPending) return 'Pending Report';
  if (member.totalDelivery / member.reqQty >= 0.4) return 'Delivered (High)';
  if (member.totalDelivery > 0) return 'Delivering';
  if (member.stocking > 0 || member.totalProd > 0) return 'Cast / Stocking';
  return 'Not Started';
}
