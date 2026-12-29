import { MemberCategory, MemberHand } from '../types/kvkt';

export type ContextLayerGroup = 'FOUNDATION' | 'GF_FRAME' | 'ROOF_STEEL' | 'HARDWARE';

export interface GlbClassification {
  mark?: string;
  category?: MemberCategory;
  level: 'FOUNDATION' | 'GF' | '1F' | 'RF' | 'STAIR' | 'ROOF';
  contextGroup?: ContextLayerGroup;
}

const CATEGORY_BY_MARK_PREFIX: Array<[RegExp, MemberCategory]> = [
  [/^PC\d+$/, 'Column'],
  [/^P1[MS]B-\d+$/, '1F Beam'],
  [/^PR[MS]B-\d+$/, 'RF Beam'],
  [/^ST-\d+$/, 'PC Stair'],
  [/^BT-\d+$/, 'Bathtray'],
  [/^P(TS|S)-(750|900|1250|1380|1900|2525|2595|2650|3300|3325|3925)$/, 'PC Slab(1F)'],
  [/^PTS/, 'PC Slab(RF)'],
];

export function getCategoryForMark(mark: string): MemberCategory | undefined {
  for (const [re, cat] of CATEGORY_BY_MARK_PREFIX) {
    if (re.test(mark)) return cat;
  }
  return undefined;
}

// Mirror plane between TypeD_L.glb and TypeD_R.glb (measured verbatim from SimLab GLTF exports)
// Both models share identical Y and Z coordinates and mirror around X = 20.403m (xL + xR = 40.806m)
const MIRROR_SUM_X = 40.806;

/**
 * Spatial auto-classifier for the official KVKT Type-D (L) and Type-D (R) SketchUp GLB exports.
 * Maps every column, 1F beam, RF beam, stair, bathtray, and individual 350mm precast slab plank
 * to its exact production report mark using measured world bounding boxes (in meters, Y-up).
 */
export function classifyTypeDGlbMesh(
  center: { x: number; y: number; z: number },
  size: { x: number; y: number; z: number },
  hand: MemberHand,
): GlbClassification {
  const { y: cy, z: cz } = center;
  const { x: sx, y: sy, z: szd } = size;

  // Normalize R -> canonical L coordinate frame so one rule set maps both hands symmetrically
  const x = hand === 'L' ? center.x : MIRROR_SUM_X - center.x;
  const maxH = Math.max(sx, szd);
  const minH = Math.min(sx, szd);
  const isX = sx >= szd;

  const link = (mark: string, level: GlbClassification['level']): GlbClassification => ({
    mark,
    category: getCategoryForMark(mark),
    level,
  });

  // Tiny bolts, nuts, washers, anchor plates
  if (maxH < 0.36 && sy < 0.36) {
    return { level: cy > 7.0 ? 'RF' : cy > 4.2 ? '1F' : 'GF', contextGroup: 'HARDWARE' };
  }

  // Full-height & stub precast columns (PC1..PC10) — check BEFORE cy<4.5 so PC10 (h=3.95m, cy=3.35) matches!
  if (sy >= 3.5 && maxH <= 0.65 && cy > 2.8) {
    if (cz < -19.5) {
      if (x < 17.5) return link('PC1', 'GF');
      if (x < 23.5) return link('PC2', 'GF');
      return link('PC3', 'GF');
    }
    if (cz < -14.0) {
      if (x < 17.5) return link('PC4', 'GF');
      if (x < 23.5) return link('PC5', 'GF');
      return link('PC6', 'GF');
    }
    if (cz < -10.3) {
      if (x < 17.5) return link('PC7', 'GF');
      return link('PC8', 'GF');
    }
    if (x < 23.5) return link('PC9', 'GF');
    return link('PC10', 'GF');
  }

  // Below 1F: Stairs, Stair Column PC11, Foundation & GF frame
  if (cy < 4.55) {
    if (cy > 1.8 && cy < 3.2 && sy > 1.2 && sy < 2.8 && maxH > 3.5) {
      return link('ST-01', 'STAIR');
    }
    if (cy > 3.8 && cy < 5.0 && sy > 1.2 && sy < 2.2 && maxH > 2.2) {
      return link('ST-02', 'STAIR');
    }
    if (cy > 2.0 && cy < 2.9 && sy > 1.6 && sy < 2.6 && x > 24.5 && cz < -20.5) {
      return link('PC11', 'GF');
    }
    if (cy < 0.85) {
      return { level: 'FOUNDATION', contextGroup: 'FOUNDATION' };
    }
    return { level: 'GF', contextGroup: 'GF_FRAME' };
  }

  // 1F Slab planks & Bathtrays (exact millimeter lengths from SketchUp model)
  if (cy >= 5.12 && cy <= 5.36 && sy <= 0.22 && maxH >= 0.6) {
    if (sx > 2.8 && szd > 1.2) return link('BT-01', '1F');
    if (sx > 1.4 && szd > 2.8) return link('BT-02', '1F');
    if (Math.abs(maxH - 3.925) < 0.03) return link('PS-3925', '1F');
    if (Math.abs(maxH - 3.325) < 0.025) return link('PS-3325', '1F');
    if (Math.abs(maxH - 3.275) < 0.035) return link(minH > 0.7 ? 'PTS-3300' : 'PS-3300', '1F');
    if (Math.abs(maxH - 2.65) < 0.03) return link('PS-2650', '1F');
    if (Math.abs(maxH - 2.595) < 0.03) return link('PS-2595', '1F');
    if (Math.abs(maxH - 2.525) < 0.03) return link(minH > 0.7 ? 'PTS-2525' : 'PS-2525', '1F');
    if (Math.abs(maxH - 1.9) < 0.03) return link('PS-1900', '1F');
    if (Math.abs(maxH - 1.38) < 0.03) return link('PS-1380', '1F');
    if (Math.abs(maxH - 1.25) < 0.03) return link('PS-1250', '1F');
    if (Math.abs(maxH - 0.9) < 0.03) return link('PS-900', '1F');
    if (Math.abs(maxH - 0.75) < 0.05) return link('PS-750', '1F');
    return { level: '1F', contextGroup: 'GF_FRAME' };
  }

  // 1F Beams (Main & Secondary)
  if (cy >= 4.78 && cy <= 5.18 && sy >= 0.24 && sy <= 0.65 && maxH >= 0.4) {
    if (isX) {
      if (cz < -20.8) {
        if (maxH < 1.3) return link('P1SB-16', '1F');
        return link(x < 20.8 ? 'P1MB-01' : 'P1MB-02', '1F');
      }
      if (cz < -19.2) return link('P1SB-01', '1F');
      if (cz < -17.5) {
        if (maxH < 1.5) return link('P1SB-04', '1F');
        if (maxH < 2.2) return link('P1SB-03', '1F');
        if (maxH > 3.1 && x > 22.8) return link('P1SB-02', '1F');
        return link('P1SB-05', '1F');
      }
      if (cz < -15.8) {
        if (maxH < 1.3) return link('P1SB-16', '1F');
        return link(x < 20.8 ? 'P1MB-03' : 'P1MB-04', '1F');
      }
      if (cz < -13.0) {
        if (maxH < 1.0) return link('P1SB-16', '1F');
        return link('P1SB-06', '1F');
      }
      if (cz < -10.5) {
        if (maxH < 1.3) return link('P1SB-16', '1F');
        return link('P1MB-05', '1F');
      }
      if (x < 18.0) return link('P1MB-06', '1F');
      if (x < 21.0) return link('P1MB-14', '1F');
      return link('P1MB-07', '1F');
    } else {
      if (x < 14.0) {
        if (cz < -16.5) return link('P1SB-08', '1F');
        if (cz < -11.5) return link('P1SB-07', '1F');
        return link('P1SB-15', '1F');
      }
      if (x < 15.5) {
        if (cz < -16.5) return link('P1MB-09', '1F');
        if (cz < -11.2) return link('P1MB-08', '1F');
        return link('P1SB-15', '1F');
      }
      if (x < 19.6) {
        if (cz < -16.5) return link('P1SB-11', '1F');
        if (cz < -11.2) return link('P1SB-10', '1F');
        return link('P1SB-09', '1F');
      }
      if (x < 21.8) {
        if (cz < -16.5) return link('P1MB-11', '1F');
        if (cz < -11.2) return link('P1MB-10', '1F');
        return link('P1SB-12', '1F');
      }
      if (x < 23.8) return link('P1SB-13', '1F');
      if (x < 25.9) return link('P1SB-14', '1F');
      return link(cz < -16.5 ? 'P1MB-13' : 'P1MB-12', '1F');
    }
  }

  // Roof C-channel steel trusses & framing between 1F and RF
  if (cy > 5.35 && cy < 8.45) {
    return { level: 'ROOF', contextGroup: 'ROOF_STEEL' };
  }

  // RF Slab decks
  if (cy >= 8.95 && sy <= 0.16 && maxH >= 1.0) {
    return link(x > 18.5 ? 'PTS-2950' : 'PTS-2200', 'RF');
  }

  // RF Beams
  if (cy >= 8.52 && cy <= 9.02 && sy >= 0.24 && sy <= 0.65 && maxH >= 0.45) {
    if (isX) {
      if (cz < -20.5) return link(x < 20.8 ? 'PRMB-01' : 'PRMB-02', 'RF');
      if (cz < -15.5) return link(x < 20.8 ? 'PRMB-03' : 'PRMB-04', 'RF');
      if (cz < -10.5) return link('PRMB-05', 'RF');
      return link(x < 17.8 ? 'PRSB-02' : 'PRSB-03', 'RF');
    } else {
      if (x < 14.0) {
        if (cz < -16.5) return link('PRSB-06', 'RF');
        if (cz < -11.5) return link('PRSB-05', 'RF');
        return link('PRSB-04', 'RF');
      }
      if (x < 15.5) {
        if (cz < -16.5) return link('PRMB-07', 'RF');
        if (cz < -11.2) return link('PRMB-06', 'RF');
        return link('PRSB-04', 'RF');
      }
      if (x < 19.6) {
        if (cz < -16.5) return link('PRSB-09', 'RF');
        if (cz < -11.2) return link('PRSB-08', 'RF');
        return link('PRSB-07', 'RF');
      }
      if (x < 21.8) {
        if (cz < -16.5) return link('PRMB-10', 'RF');
        if (cz < -11.2) return link('PRMB-09', 'RF');
        return link('PRMB-08', 'RF');
      }
      if (x < 23.2) return link('PRSB-10', 'RF');
      if (x < 25.5) return link('PRSB-11', 'RF');
      return link('PRMB-11', 'RF');
    }
  }

  return { level: cy > 7.0 ? 'RF' : 'GF', contextGroup: 'GF_FRAME' };
}
