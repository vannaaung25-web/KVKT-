import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import {
  getGeometryForHand,
  getMemberStatusColor,
} from '../data/kvktData';
import { classifyTypeDGlbMesh, ContextLayerGroup } from '../data/glbAutoLinker';
import {
  MemberCategory,
  MemberHand,
  ProductionMember,
} from '../types/kvkt';
import type { LoadedDriveModel } from './DriveModelsPanel';

interface Viewer3DProps {
  members: ProductionMember[];
  selectedMemberId: string | null;
  onSelectMember: (memberId: string | null) => void;
  handView: 'L' | 'R' | 'BOTH';
  onChangeHandView: (v: 'L' | 'R' | 'BOTH') => void;
  colorMode: 'status' | 'category';
  onChangeColorMode: (v: 'status' | 'category') => void;
  visibleCategories: Record<MemberCategory, boolean>;
  onToggleCategory: (cat: MemberCategory) => void;
  isDark: boolean;
  externalModelRequest?: LoadedDriveModel | null;
  onActiveModelChange?: (fileName: string | null) => void;
}

const SCALE = 0.001; // 1000 mm -> 1.0 m

const BUILTIN_MODELS: Record<MemberHand, string> = {
  L: './models/TypeD_L.glb',
  R: './models/TypeD_R.glb',
};

// Pre-allocated helpers to prevent GC in animation frames
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _tempColor = new THREE.Color();
const _highlightColor = new THREE.Color('#F59E0B');
const _blackColor = new THREE.Color('#000000');
const _hoverColor = new THREE.Color('#38BDF8');

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeTextSprite(text: string, isDark: boolean): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 180;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = isDark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.55)' : 'rgba(51,65,85,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(8, 10, 164, 44, 10);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 90, 33);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.8, 1.0, 1);
  return sprite;
}

interface MemberMeshEntry {
  mesh: THREE.Mesh;
  memberId: string;
  hand: MemberHand;
  category: MemberCategory;
  baseY: number;
  level: 'FOUNDATION' | 'GF' | '1F' | 'RF' | 'STAIR' | 'ROOF';
  kind: 'column' | 'beam' | 'slab' | 'stair' | 'bathtray';
  edges?: THREE.LineSegments;
}

interface GlbMeshEntry {
  mesh: THREE.Mesh;
  hand: MemberHand;
  mark?: string;
  memberId?: string;
  category?: MemberCategory;
  contextGroup?: ContextLayerGroup;
  level: 'FOUNDATION' | 'GF' | '1F' | 'RF' | 'STAIR' | 'ROOF';
  basePos: THREE.Vector3;
}

type ModelSourceMode = 'glb' | 'parametric' | 'custom';

export const Viewer3D: React.FC<Viewer3DProps> = ({
  members,
  selectedMemberId,
  onSelectMember,
  handView,
  onChangeHandView,
  colorMode,
  onChangeColorMode,
  visibleCategories,
  onToggleCategory,
  isDark,
  externalModelRequest,
  onActiveModelChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastDriveReqIdRef = useRef<number | null>(null);

  const [dockOpen, setDockOpen] = useState(true);
  const [explode, setExplode] = useState(0);
  const [modelMode, setModelMode] = useState<ModelSourceMode>('glb');
  const [showContext, setShowContext] = useState(true);
  const [isLoadingBuiltin, setIsLoadingBuiltin] = useState(true);
  const [hoveredInfo, setHoveredInfo] = useState<{ label: string; category: string; hand: MemberHand } | null>(null);
  const [uploadedModelName, setUploadedModelName] = useState<string | null>(null);
  const [linkStats, setLinkStats] = useState<{ linkedMarks: number; totalMeshes: number } | null>(null);
  const [externalZUp, setExternalZUp] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [unmappedMeshName, setUnmappedMeshName] = useState<string | null>(null);
  const [mappingTargetMark, setMappingTargetMark] = useState<string>('PC1');

  const stateRef = useRef({
    members,
    selectedMemberId,
    handView,
    colorMode,
    visibleCategories,
    explode,
    isDark,
    modelMode,
    showContext,
  });
  stateRef.current = {
    members,
    selectedMemberId,
    handView,
    colorMode,
    visibleCategories,
    explode,
    isDark,
    modelMode,
    showContext,
  };

  const sceneApiRef = useRef<{
    requestRender: () => void;
    setCameraPreset: (preset: 'iso' | 'top' | 'grid1' | 'gridA') => void;
    rebuildColors: () => void;
    syncVisibility: () => void;
    ensureBuiltinLoaded: (hv: 'L' | 'R' | 'BOTH') => void;
    loadCustomModel: (fileOrBlob: File | Blob, fileName: string, inferredHand?: MemberHand) => void;
    clearCustomModel: () => void;
    applyCustomMapping: (meshName: string, mark: string) => void;
    toggleExternalZUp: (enabled: boolean) => void;
    refreshTheme: () => void;
  } | null>(null);

  const onSelectMemberRef = useRef(onSelectMember);
  onSelectMemberRef.current = onSelectMember;
  const onChangeHandViewRef = useRef(onChangeHandView);
  onChangeHandViewRef.current = onChangeHandView;
  const onActiveModelChangeRef = useRef(onActiveModelChange);
  onActiveModelChangeRef.current = onActiveModelChange;
  const currentCustomNameRef = useRef<string | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(stateRef.current.isDark ? '#0B111B' : '#EEF1F5');
    scene.fog = new THREE.Fog(stateRef.current.isDark ? '#0B111B' : '#EEF1F5', 48, 120);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 220);
    camera.position.set(16, 13, 21);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(
      stateRef.current.isDark ? 0xbdd7ff : 0xf4f8ff,
      stateRef.current.isDark ? 0x1e293b : 0x9ca3af,
      stateRef.current.isDark ? 0.92 : 1.18,
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.45);
    keyLight.position.set(22, 34, 20);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.6);
    rimLight.position.set(-20, 14, -18);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 4;
    controls.maxDistance = 80;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.target.set(0, 4.2, 0);

    const groundGeo = new THREE.PlaneGeometry(160, 160);
    const groundMat = new THREE.MeshStandardMaterial({
      color: stateRef.current.isDark ? '#101826' : '#E5E9F0',
      roughness: 0.92,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = !isSoftwareGl;
    scene.add(ground);

    let gridHelper = new THREE.GridHelper(
      90,
      45,
      stateRef.current.isDark ? 0x334155 : 0x94a3b8,
      stateRef.current.isDark ? 0x1e293b : 0xcbd5e1,
    );
    gridHelper.position.y = -0.06;
    scene.add(gridHelper);

    // Three isolated roots: Built-in Real SketchUp GLB, Parametric Fallback, Custom Uploaded/Drive Model
    const builtinRoot = new THREE.Group();
    const builtinGroupL = new THREE.Group();
    const builtinGroupR = new THREE.Group();
    builtinRoot.add(builtinGroupL);
    builtinRoot.add(builtinGroupR);
    scene.add(builtinRoot);

    const parametricRoot = new THREE.Group();
    const paramGroupL = new THREE.Group();
    const paramGroupR = new THREE.Group();
    parametricRoot.add(paramGroupL);
    parametricRoot.add(paramGroupR);
    scene.add(parametricRoot);

    const customRoot = new THREE.Group();
    scene.add(customRoot);

    const builtinLoaded: Record<MemberHand, boolean> = { L: false, R: false };
    const builtinLoading: Record<MemberHand, boolean> = { L: false, R: false };
    const builtinMeshes: GlbMeshEntry[] = [];
    const paramMeshes: MemberMeshEntry[] = [];
    const paramClickable: THREE.Mesh[] = [];
    const customMeshMap = new Map<string, { mesh: THREE.Mesh; mappedMark?: string }>();

    // Build lightweight parametric fallback frame
    const buildParametricHouse = (hand: MemberHand, targetGroup: THREE.Group) => {
      const geoms = getGeometryForHand(hand);
      const offsetX = -6.15;
      const offsetZ = -6.15;

      const padGeo = new THREE.BoxGeometry(14.6, 0.14, 14.0);
      const padMat = new THREE.MeshStandardMaterial({
        color: stateRef.current.isDark ? '#172235' : '#D9DFE8',
        roughness: 0.9,
        metalness: 0.04,
      });
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(hand === 'R' ? 0.5 : -0.5, -0.01, 0);
      pad.receiveShadow = !isSoftwareGl;
      targetGroup.add(pad);

      const badge = makeTextSprite(hand === 'L' ? 'TYPE-D (L)' : 'TYPE-D (R)', stateRef.current.isDark);
      badge.position.set(0, 0.65, 8.2);
      targetGroup.add(badge);

      geoms.forEach((box) => {
        const geo = new THREE.BoxGeometry(box.w * SCALE, box.h * SCALE, box.d * SCALE);
        const mat = new THREE.MeshStandardMaterial({
          color: '#64748B',
          roughness: box.kind === 'column' ? 0.78 : box.kind === 'beam' ? 0.68 : 0.85,
          metalness: box.kind === 'bathtray' ? 0.12 : 0.06,
          transparent: box.kind === 'slab',
          opacity: box.kind === 'slab' ? 0.72 : 1,
        });

        const mesh = new THREE.Mesh(geo, mat);
        const baseY = box.y * SCALE;
        mesh.position.set(box.x * SCALE + offsetX, baseY, box.z * SCALE + offsetZ);
        if (box.rotationX) mesh.rotation.x = box.rotationX;
        if (box.rotationZ) mesh.rotation.z = box.rotationZ;
        mesh.castShadow = !isSoftwareGl && box.kind !== 'slab';
        mesh.receiveShadow = !isSoftwareGl;

        const edgesGeo = new THREE.EdgesGeometry(geo);
        const edgesMat = new THREE.LineBasicMaterial({
          color: stateRef.current.isDark ? 0x1e293b : 0x334155,
          transparent: true,
          opacity: 0.35,
        });
        const edges = new THREE.LineSegments(edgesGeo, edgesMat);
        mesh.add(edges);

        const memberId = `${hand}:${box.mark}`;
        mesh.userData = { memberId, hand, mark: box.mark, category: box.category, kind: box.kind };
        targetGroup.add(mesh);
        paramClickable.push(mesh);
        paramMeshes.push({
          mesh,
          memberId,
          hand,
          category: box.category,
          baseY,
          level: box.level,
          kind: box.kind,
          edges,
        });
      });
    };

    buildParametricHouse('L', paramGroupL);
    buildParametricHouse('R', paramGroupR);

    // On-demand render & damping state
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let currentExplode = 0;
    let currentCamLerp = false;
    let hoveredMesh: THREE.Mesh | null = null;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const applyExplodeOffsets = (val: number) => {
      const e = val * 4.4;
      for (let i = 0; i < paramMeshes.length; i++) {
        const entry = paramMeshes[i];
        let dy = 0;
        if (entry.level === '1F') {
          dy = entry.kind === 'slab' ? e * 0.95 : entry.kind === 'bathtray' ? e * 0.85 : e * 0.55;
        } else if (entry.level === 'RF') {
          dy = entry.kind === 'slab' ? e * 1.9 : e * 1.45;
        } else if (entry.level === 'STAIR') {
          dy = e * 0.25;
        }
        entry.mesh.position.y = entry.baseY + dy;
      }
      // Also explode the real SketchUp GLB cleanly by vertical level!
      for (let i = 0; i < builtinMeshes.length; i++) {
        const entry = builtinMeshes[i];
        let dy = 0;
        if (entry.level === 'FOUNDATION') dy = -e * 0.35;
        else if (entry.level === 'STAIR') dy = e * 0.2;
        else if (entry.level === '1F') dy = entry.category === 'PC Slab(1F)' || entry.category === 'Bathtray' ? e * 0.95 : e * 0.55;
        else if (entry.level === 'ROOF') dy = e * 1.3;
        else if (entry.level === 'RF') dy = entry.category === 'PC Slab(RF)' ? e * 1.95 : e * 1.55;
        entry.mesh.position.y = entry.basePos.y + dy;
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        let needsMore = false;

        const targetExplode = stateRef.current.explode;
        if (Math.abs(currentExplode - targetExplode) > 0.002) {
          currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7, 0.016);
          applyExplodeOffsets(currentExplode);
          needsMore = true;
        } else if (currentExplode !== targetExplode) {
          currentExplode = targetExplode;
          applyExplodeOffsets(currentExplode);
        }

        if (currentCamLerp) {
          camera.position.lerp(_targetCamPos, 0.14);
          controls.target.lerp(_targetLookAt, 0.14);
          if (
            camera.position.distanceTo(_targetCamPos) < 0.08 &&
            controls.target.distanceTo(_targetLookAt) < 0.08
          ) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetLookAt);
            currentCamLerp = false;
          } else {
            needsMore = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsMore)) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const updateGlbStats = () => {
      if (stateRef.current.modelMode === 'custom') {
        const marks = new Set<string>();
        customMeshMap.forEach((e) => {
          if (e.mappedMark) marks.add(e.mappedMark);
        });
        setLinkStats(customMeshMap.size > 0 ? { linkedMarks: marks.size, totalMeshes: customMeshMap.size } : null);
      } else if (stateRef.current.modelMode === 'glb') {
        const marks = new Set<string>();
        let total = 0;
        const hv = stateRef.current.handView;
        builtinMeshes.forEach((e) => {
          if (hv !== 'BOTH' && e.hand !== hv) return;
          total += 1;
          if (e.mark) marks.add(`${e.hand}:${e.mark}`);
        });
        setLinkStats(total > 0 ? { linkedMarks: marks.size, totalMeshes: total } : null);
      } else {
        setLinkStats(null);
      }
    };

    const rebuildColors = () => {
      const { members: curMembers, selectedMemberId: selId, colorMode: cMode, isDark: dark } =
        stateRef.current;
      const memberMap = new Map(curMembers.map((m) => [m.id, m]));
      const hasSelection = Boolean(selId);

      // 1. Real SketchUp built-in GLB meshes (TypeD_L.glb / TypeD_R.glb)
      for (let i = 0; i < builtinMeshes.length; i++) {
        const entry = builtinMeshes[i];
        const mat = entry.mesh.material as THREE.MeshStandardMaterial;
        const isHov = entry.mesh === hoveredMesh;
        if (entry.memberId) {
          const m = memberMap.get(entry.memberId);
          const isSel = entry.memberId === selId;
          const hex = getMemberStatusColor(m, cMode, isSel, dark);
          _tempColor.set(hex);
          mat.color.copy(_tempColor);
          if (isSel) {
            mat.emissive.copy(_highlightColor);
            mat.emissiveIntensity = 0.65;
            mat.transparent = false;
            mat.opacity = 1;
            mat.depthWrite = true;
          } else if (isHov) {
            mat.emissive.copy(_hoverColor);
            mat.emissiveIntensity = 0.32;
            mat.transparent = entry.category === 'PC Slab(1F)' || entry.category === 'PC Slab(RF)';
            mat.opacity = 0.92;
            mat.depthWrite = true;
          } else {
            mat.emissive.copy(_blackColor);
            mat.emissiveIntensity = 0;
            if (hasSelection) {
              mat.transparent = true;
              mat.opacity = entry.category === 'PC Slab(1F)' || entry.category === 'PC Slab(RF)' ? 0.12 : 0.24;
              mat.depthWrite = false;
            } else {
              const isSlab = entry.category === 'PC Slab(1F)' || entry.category === 'PC Slab(RF)';
              mat.transparent = isSlab;
              mat.opacity = isSlab ? 0.72 : 1;
              mat.depthWrite = !isSlab;
            }
          }
        } else {
          // Architectural / structural context (foundation, GF frame, roof steel, hardware)
          if (entry.contextGroup === 'ROOF_STEEL') {
            mat.color.set(dark ? '#64748B' : '#475569');
          } else if (entry.contextGroup === 'FOUNDATION') {
            mat.color.set(dark ? '#334155' : '#94A3B8');
          } else if (entry.contextGroup === 'HARDWARE') {
            mat.color.set(dark ? '#475569' : '#64748B');
          } else {
            mat.color.set(dark ? '#283548' : '#CBD5E1');
          }
          mat.emissive.copy(_blackColor);
          mat.emissiveIntensity = 0;
          mat.transparent = true;
          mat.opacity = hasSelection ? 0.1 : entry.contextGroup === 'FOUNDATION' ? 0.72 : 0.55;
          mat.depthWrite = !hasSelection;
        }
      }

      // 2. Parametric fallback meshes
      for (let i = 0; i < paramMeshes.length; i++) {
        const entry = paramMeshes[i];
        const m = memberMap.get(entry.memberId);
        const isSel = entry.memberId === selId;
        const isHov = entry.mesh === hoveredMesh;
        const hex = getMemberStatusColor(m, cMode, isSel, dark);
        const mat = entry.mesh.material as THREE.MeshStandardMaterial;
        _tempColor.set(hex);
        mat.color.copy(_tempColor);
        if (isSel) {
          mat.emissive.copy(_highlightColor);
          mat.emissiveIntensity = 0.55;
          mat.opacity = 1;
          mat.transparent = false;
        } else if (isHov) {
          mat.emissive.copy(_hoverColor);
          mat.emissiveIntensity = 0.3;
          mat.opacity = entry.kind === 'slab' ? 0.85 : 1;
          mat.transparent = entry.kind === 'slab';
        } else {
          mat.emissive.copy(_blackColor);
          mat.emissiveIntensity = 0;
          mat.transparent = hasSelection || entry.kind === 'slab';
          mat.opacity = hasSelection
            ? entry.kind === 'slab'
              ? 0.14
              : 0.26
            : entry.kind === 'slab'
            ? 0.68
            : 1;
        }
        if (entry.edges) {
          const edgeMat = entry.edges.material as THREE.LineBasicMaterial;
          if (isSel) {
            edgeMat.color.set('#FEF08A');
            edgeMat.opacity = 1;
          } else if (isHov) {
            edgeMat.color.set('#38BDF8');
            edgeMat.opacity = 0.9;
          } else {
            edgeMat.color.set(dark ? '#1E293B' : '#334155');
            edgeMat.opacity = hasSelection ? 0.14 : 0.32;
          }
        }
      }

      // 3. Custom uploaded / Drive models
      const targetHand = stateRef.current.handView === 'L' ? 'L' : 'R';
      customMeshMap.forEach(({ mesh, mappedMark }) => {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const mId = mappedMark ? `${targetHand}:${mappedMark}` : null;
        const m = mId ? memberMap.get(mId) : undefined;
        const isSel = Boolean(mId && mId === selId);
        const isHov = mesh === hoveredMesh;
        if (m) {
          _tempColor.set(getMemberStatusColor(m, cMode, isSel, dark));
          mat.color.copy(_tempColor);
          mat.emissive.copy(isSel ? _highlightColor : isHov ? _hoverColor : _blackColor);
          mat.emissiveIntensity = isSel ? 0.6 : isHov ? 0.3 : 0;
          mat.transparent = hasSelection && !isSel && !isHov;
          mat.opacity = hasSelection && !isSel && !isHov ? 0.24 : 1;
        } else {
          mat.color.set(dark ? '#334155' : '#B6C2D0');
          mat.emissive.copy(isHov ? _hoverColor : _blackColor);
          mat.emissiveIntensity = isHov ? 0.25 : 0;
          mat.transparent = hasSelection;
          mat.opacity = hasSelection ? 0.16 : 0.78;
        }
      });

      requestRender();
    };

    const syncVisibility = () => {
      const { handView: hv, visibleCategories: vis, modelMode: mode, showContext: ctx, members: curMembers } =
        stateRef.current;

      builtinRoot.visible = mode === 'glb';
      parametricRoot.visible = mode === 'parametric';
      customRoot.visible = mode === 'custom';

      if (hv === 'BOTH') {
        builtinGroupL.visible = true;
        builtinGroupR.visible = true;
        builtinGroupL.position.set(-9.4, 0, 0);
        builtinGroupR.position.set(9.4, 0, 0);
        paramGroupL.visible = true;
        paramGroupR.visible = true;
        paramGroupL.position.set(-9.2, 0, 0);
        paramGroupR.position.set(9.2, 0, 0);
      } else if (hv === 'L') {
        builtinGroupL.visible = true;
        builtinGroupR.visible = false;
        builtinGroupL.position.set(0, 0, 0);
        paramGroupL.visible = true;
        paramGroupR.visible = false;
        paramGroupL.position.set(0, 0, 0);
      } else {
        builtinGroupL.visible = false;
        builtinGroupR.visible = true;
        builtinGroupR.position.set(0, 0, 0);
        paramGroupL.visible = false;
        paramGroupR.visible = true;
        paramGroupR.position.set(0, 0, 0);
      }

      for (let i = 0; i < builtinMeshes.length; i++) {
        const entry = builtinMeshes[i];
        if (entry.category) {
          entry.mesh.visible = Boolean(vis[entry.category]);
        } else if (entry.contextGroup === 'HARDWARE') {
          // Tiny nuts/bolts stay hidden unless context is enabled & nothing is exploded
          entry.mesh.visible = ctx && stateRef.current.explode < 0.05;
        } else {
          entry.mesh.visible = ctx;
        }
      }

      for (let i = 0; i < paramMeshes.length; i++) {
        const entry = paramMeshes[i];
        entry.mesh.visible = Boolean(vis[entry.category]);
      }

      if (customMeshMap.size > 0) {
        const catByMark = new Map<string, MemberCategory>();
        curMembers.forEach((m) => catByMark.set(m.mark, m.category));
        customMeshMap.forEach(({ mesh, mappedMark }) => {
          if (!mappedMark) {
            mesh.visible = true;
            return;
          }
          const cat = catByMark.get(mappedMark);
          mesh.visible = cat ? Boolean(vis[cat]) : true;
        });
      }

      updateGlbStats();
      requestRender();
    };

    const loadBuiltinHand = (hand: MemberHand) => {
      if (builtinLoaded[hand] || builtinLoading[hand]) return;
      builtinLoading[hand] = true;
      setIsLoadingBuiltin(true);
      setUploadError(null);

      const loader = new GLTFLoader();
      loader.load(
        BUILTIN_MODELS[hand],
        (gltf) => {
          if (disposed) return;
          const root = gltf.scene;
          root.updateMatrixWorld(true);

          // Center horizontally in local house group (shared L/R GLB center is X=20.403, Z=-15.095, minY=0)
          const box = new THREE.Box3().setFromObject(root);
          const center = box.getCenter(new THREE.Vector3());
          const offsetX = -center.x;
          const offsetY = -box.min.y;
          const offsetZ = -center.z;

          const worldBox = new THREE.Box3();
          const wbCenter = new THREE.Vector3();
          const wbSize = new THREE.Vector3();
          const targetGroup = hand === 'L' ? builtinGroupL : builtinGroupR;

          root.position.set(offsetX, offsetY, offsetZ);

          // Add clean front label badge
          const badge = makeTextSprite(hand === 'L' ? 'TYPE-D (L)' : 'TYPE-D (R)', stateRef.current.isDark);
          badge.position.set(0, 0.7, 9.2);
          targetGroup.add(badge);

          root.traverse((child) => {
            if (!(child as THREE.Mesh).isMesh) return;
            const mesh = child as THREE.Mesh;

            // Measure TRUE original GLB world coordinates BEFORE centering so our exact classifier matches both hands!
            worldBox.setFromObject(mesh);
            worldBox.getCenter(wbCenter);
            worldBox.getSize(wbSize);
            const rawCenter = { x: wbCenter.x - offsetX, y: wbCenter.y - offsetY, z: wbCenter.z - offsetZ };
            const rawSize = { x: wbSize.x, y: wbSize.y, z: wbSize.z };
            const cls = classifyTypeDGlbMesh(rawCenter, rawSize, hand);

            const isHardware = cls.contextGroup === 'HARDWARE';
            const mat = new THREE.MeshStandardMaterial({
              color: cls.mark ? '#64748B' : '#94A3B8',
              roughness: isHardware ? 0.45 : cls.category === 'PC Slab(1F)' ? 0.86 : 0.7,
              metalness: cls.contextGroup === 'ROOF_STEEL' || isHardware ? 0.4 : 0.06,
              side: THREE.DoubleSide,
            });
            mesh.material = mat;
            mesh.castShadow = !isSoftwareGl && !isHardware && cls.level !== 'FOUNDATION';
            mesh.receiveShadow = !isSoftwareGl && !isHardware;

            const memberId = cls.mark ? `${hand}:${cls.mark}` : undefined;
            mesh.userData = {
              builtin: true,
              hand,
              mark: cls.mark,
              memberId,
              category: cls.category,
              contextGroup: cls.contextGroup,
            };

            builtinMeshes.push({
              mesh,
              hand,
              mark: cls.mark,
              memberId,
              category: cls.category,
              contextGroup: cls.contextGroup,
              level: cls.level,
              basePos: mesh.position.clone(),
            });
          });

          targetGroup.add(root);
          builtinLoaded[hand] = true;
          builtinLoading[hand] = false;
          setIsLoadingBuiltin(builtinLoading.L || builtinLoading.R);
          applyExplodeOffsets(stateRef.current.explode);
          syncVisibility();
          rebuildColors();
        },
        undefined,
        () => {
          builtinLoading[hand] = false;
          setIsLoadingBuiltin(builtinLoading.L || builtinLoading.R);
          setUploadError(`Could not load built-in Type-D (${hand}) GLB model.`);
        },
      );
    };

    const ensureBuiltinLoaded = (hv: 'L' | 'R' | 'BOTH') => {
      if (hv === 'L' || hv === 'BOTH') loadBuiltinHand('L');
      if (hv === 'R' || hv === 'BOTH') loadBuiltinHand('R');
    };

    const setCameraPreset = (preset: 'iso' | 'top' | 'grid1' | 'gridA') => {
      const isBoth = stateRef.current.handView === 'BOTH' && stateRef.current.modelMode !== 'custom';
      const spanScale = isBoth ? 1.55 : 1;
      if (preset === 'iso') {
        _targetCamPos.set(16 * spanScale, 13.5, 21 * spanScale);
        _targetLookAt.set(0, 4.2, 0);
      } else if (preset === 'top') {
        _targetCamPos.set(0, 32 * spanScale, 0.2);
        _targetLookAt.set(0, 0, 0);
      } else if (preset === 'grid1') {
        _targetCamPos.set(0, 5.5, -24 * spanScale);
        _targetLookAt.set(0, 4.2, 0);
      } else {
        _targetCamPos.set(-25 * spanScale, 6, 0);
        _targetLookAt.set(0, 4.2, 0);
      }
      currentCamLerp = true;
      requestRender();
    };

    const refreshTheme = () => {
      const dark = stateRef.current.isDark;
      const bg = new THREE.Color(dark ? '#0B111B' : '#EEF1F5');
      scene.background = bg;
      scene.fog = new THREE.Fog(bg, 48, 120);
      groundMat.color.set(dark ? '#101826' : '#E5E9F0');
      hemiLight.color.set(dark ? 0xbdd7ff : 0xf4f8ff);
      hemiLight.groundColor.set(dark ? 0x1e293b : 0x9ca3af);
      hemiLight.intensity = dark ? 0.92 : 1.18;

      scene.remove(gridHelper);
      gridHelper.geometry.dispose();
      (gridHelper.material as THREE.Material).dispose();
      gridHelper = new THREE.GridHelper(90, 45, dark ? 0x334155 : 0x94a3b8, dark ? 0x1e293b : 0xcbd5e1);
      gridHelper.position.y = -0.06;
      scene.add(gridHelper);
      rebuildColors();
    };

    // Custom / Google Drive model helpers (future Type-C, Type-B, or updated Type-D exports)
    const normalizeToken = (raw: string) =>
      raw
        .toUpperCase()
        .replace(/([A-Z])0+(\d)/g, '$1$2')
        .replace(/[^A-Z0-9]/g, '');

    const getSavedCustomMap = (fileName: string): Record<string, string> => {
      try {
        const raw = localStorage.getItem(`kvkt-mesh-map-v1:${fileName}`);
        return raw ? (JSON.parse(raw) as Record<string, string>) : {};
      } catch {
        return {};
      }
    };

    const saveCustomMap = (fileName: string, map: Record<string, string>) => {
      try {
        localStorage.setItem(`kvkt-mesh-map-v1:${fileName}`, JSON.stringify(map));
      } catch {
        // ignore quota errors
      }
    };

    const autoMatchByHierarchy = (mesh: THREE.Mesh, customMap: Record<string, string>): string | undefined => {
      const ownName = mesh.name || mesh.parent?.name || 'Unnamed Part';
      if (customMap[ownName]) return customMap[ownName];
      const candidates: string[] = [];
      let cur: THREE.Object3D | null = mesh;
      for (let i = 0; i < 5 && cur; i++) {
        if (cur.name && cur.name.trim()) candidates.push(cur.name.trim());
        cur = cur.parent;
      }
      const known = Array.from(new Set(stateRef.current.members.map((m) => m.mark))).sort(
        (a, b) => b.length - a.length,
      );
      const knownNorm = known.map((mk) => ({
        mk,
        strict: mk.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
        loose: normalizeToken(mk),
      }));
      for (const rawName of candidates) {
        const up = rawName.toUpperCase().replace(/[^A-Z0-9-]/g, '');
        const hit = knownNorm.find((k) => up.includes(k.strict));
        if (hit) return hit.mk;
      }
      for (const rawName of candidates) {
        const loose = normalizeToken(rawName);
        const hit = knownNorm.find((k) => loose.includes(k.loose));
        if (hit) return hit.mk;
      }
      return undefined;
    };

    const disposeCustomGroup = () => {
      customRoot.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material?.dispose();
        }
      });
      while (customRoot.children.length > 0) customRoot.remove(customRoot.children[0]);
    };

    const clearCustomModel = () => {
      disposeCustomGroup();
      customMeshMap.clear();
      currentCustomNameRef.current = null;
      setUploadedModelName(null);
      setExternalZUp(false);
      setUnmappedMeshName(null);
      setUploadError(null);
      setModelMode('glb');
      onActiveModelChangeRef.current?.(null);
      syncVisibility();
      rebuildColors();
    };

    const toggleExternalZUp = (enabled: boolean) => {
      if (customRoot.children.length === 0) return;
      const root = customRoot.children[0];
      root.rotation.x = enabled ? -Math.PI / 2 : 0;
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const center = box.getCenter(new THREE.Vector3());
      root.position.x -= center.x;
      root.position.z -= center.z;
      root.position.y -= box.min.y;
      setExternalZUp(enabled);
      setCameraPreset('iso');
      requestRender();
    };

    const loadCustomModel = (fileOrBlob: File | Blob, fileName: string, inferredHand?: MemberHand) => {
      setUploadError(null);
      const url = URL.createObjectURL(fileOrBlob);
      const ext = fileName.split('.').pop()?.toLowerCase();

      const processObject = (root: THREE.Object3D) => {
        disposeCustomGroup();
        customMeshMap.clear();
        setUnmappedMeshName(null);
        setExternalZUp(false);

        const isTypeD = /type[\s_-]*d/i.test(fileName);
        const handForSpatial: MemberHand = inferredHand || (stateRef.current.handView === 'R' ? 'R' : 'L');
        const customMap = getSavedCustomMap(fileName);
        const worldBox = new THREE.Box3();
        const wbCenter = new THREE.Vector3();
        const wbSize = new THREE.Vector3();

        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const normScale = 16 / maxDim;

        root.traverse((child) => {
          if (!(child as THREE.Mesh).isMesh) return;
          const mesh = child as THREE.Mesh;
          worldBox.setFromObject(mesh);
          worldBox.getCenter(wbCenter);
          worldBox.getSize(wbSize);
          let matched = autoMatchByHierarchy(mesh, customMap);
          if (!matched && isTypeD) {
            const cls = classifyTypeDGlbMesh(
              { x: wbCenter.x, y: wbCenter.y, z: wbCenter.z },
              { x: wbSize.x, y: wbSize.y, z: wbSize.z },
              handForSpatial,
            );
            matched = cls.mark;
          }
          const mat = new THREE.MeshStandardMaterial({
            color: '#94A3B8',
            roughness: 0.72,
            metalness: 0.06,
            side: THREE.DoubleSide,
          });
          mesh.material = mat;
          mesh.castShadow = !isSoftwareGl;
          mesh.receiveShadow = !isSoftwareGl;
          mesh.userData = {
            external: true,
            meshName: mesh.name || mesh.parent?.name || 'Unnamed Part',
            mappedMark: matched,
          };
          customMeshMap.set(mesh.uuid, { mesh, mappedMark: matched });
        });

        root.scale.setScalar(normScale);
        root.position.set(-center.x * normScale, -box.min.y * normScale, -center.z * normScale);
        customRoot.add(root);
        currentCustomNameRef.current = fileName;
        setUploadedModelName(fileName);
        setModelMode('custom');
        stateRef.current.modelMode = 'custom';
        onActiveModelChangeRef.current?.(fileName);
        if (inferredHand && stateRef.current.handView !== inferredHand) {
          onChangeHandViewRef.current(inferredHand);
        }
        syncVisibility();
        rebuildColors();
        setCameraPreset('iso');
        URL.revokeObjectURL(url);
      };

      if (ext === 'glb' || ext === 'gltf') {
        new GLTFLoader().load(
          url,
          (gltf) => processObject(gltf.scene),
          undefined,
          () => {
            setUploadError('Could not parse GLB/GLTF file. Export as standard uncompressed GLB.');
            URL.revokeObjectURL(url);
          },
        );
      } else if (ext === 'obj') {
        new OBJLoader().load(
          url,
          (obj) => processObject(obj),
          undefined,
          () => {
            setUploadError('Could not parse OBJ file. Please check the exported file.');
            URL.revokeObjectURL(url);
          },
        );
      } else {
        setUploadError('Please choose a .glb, .gltf, or .obj file.');
        URL.revokeObjectURL(url);
      }
    };

    const applyCustomMapping = (meshName: string, mark: string) => {
      customMeshMap.forEach((entry) => {
        if ((entry.mesh.userData.meshName || entry.mesh.name) === meshName) {
          entry.mappedMark = mark;
          entry.mesh.userData.mappedMark = mark;
        }
      });
      if (currentCustomNameRef.current) {
        const saved = getSavedCustomMap(currentCustomNameRef.current);
        saved[meshName] = mark;
        saveCustomMap(currentCustomNameRef.current, saved);
      }
      setUnmappedMeshName(null);
      const targetHand = stateRef.current.handView === 'L' ? 'L' : 'R';
      onSelectMemberRef.current(`${targetHand}:${mark}`);
      syncVisibility();
      rebuildColors();
    };

    // Raycasting pointer interactions
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const getTargets = () => {
      const mode = stateRef.current.modelMode;
      const hv = stateRef.current.handView;
      if (mode === 'custom') {
        return Array.from(customMeshMap.values())
          .filter((e) => e.mesh.visible)
          .map((e) => e.mesh);
      }
      if (mode === 'glb') {
        return builtinMeshes
          .filter((e) => {
            if (!e.memberId || !e.mesh.visible) return false;
            return hv === 'BOTH' || e.hand === hv;
          })
          .map((e) => e.mesh);
      }
      return paramClickable.filter((m) => {
        const parentVis = m.userData.hand === 'L' ? paramGroupL.visible : paramGroupR.visible;
        return parentVis && m.visible;
      });
    };

    const updateMouse = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dx = ev.clientX - pointerDownPos.x;
      const dy = ev.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return;
      updateMouse(ev);
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(getTargets(), false);
      if (hits.length > 0) {
        const hit = hits[0].object as THREE.Mesh;
        if (hit.userData.external) {
          const mapped = hit.userData.mappedMark;
          if (mapped) {
            const targetHand = stateRef.current.handView === 'L' ? 'L' : 'R';
            onSelectMemberRef.current(`${targetHand}:${mapped}`);
          } else {
            setUnmappedMeshName(hit.userData.meshName || 'Unnamed Part');
          }
        } else if (hit.userData.memberId) {
          onSelectMemberRef.current(hit.userData.memberId);
        }
      } else {
        onSelectMemberRef.current(null);
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;
      updateMouse(ev);
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(getTargets(), false);
      const hit = hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;
      if (hit !== hoveredMesh) {
        hoveredMesh = hit;
        if (hit) {
          renderer.domElement.style.cursor = 'pointer';
          if (hit.userData.external) {
            setHoveredInfo({
              label: hit.userData.mappedMark || hit.userData.meshName,
              category: hit.userData.mappedMark ? 'SketchUp Mesh' : 'Unmapped Mesh',
              hand: stateRef.current.handView === 'L' ? 'L' : 'R',
            });
          } else {
            setHoveredInfo({
              label: hit.userData.mark,
              category: hit.userData.category,
              hand: hit.userData.hand,
            });
          }
        } else {
          renderer.domElement.style.cursor = 'grab';
          setHoveredInfo(null);
        }
        rebuildColors();
      }
    };

    const onControlStart = () => {
      currentCamLerp = false;
    };
    const onControlChange = () => requestRender();

    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    sceneApiRef.current = {
      requestRender,
      setCameraPreset,
      rebuildColors,
      syncVisibility,
      ensureBuiltinLoaded,
      loadCustomModel,
      clearCustomModel,
      applyCustomMapping,
      toggleExternalZUp,
      refreshTheme,
    };

    // Initial boot: immediately load real SketchUp Type-D model(s) for active handView
    syncVisibility();
    rebuildColors();
    ensureBuiltinLoaded(stateRef.current.handView);
    if (!isSoftwareGl) renderer.compile(scene, camera);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      disposeCustomGroup();
      paramMeshes.forEach((entry) => {
        entry.mesh.geometry.dispose();
        (entry.mesh.material as THREE.Material).dispose();
        entry.edges?.geometry.dispose();
        (entry.edges?.material as THREE.Material).dispose();
      });
      builtinMeshes.forEach((entry) => {
        entry.mesh.geometry.dispose();
        (entry.mesh.material as THREE.Material).dispose();
      });
      groundGeo.dispose();
      groundMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneApiRef.current?.rebuildColors();
  }, [members, selectedMemberId, colorMode]);

  useEffect(() => {
    if (modelMode === 'glb') {
      sceneApiRef.current?.ensureBuiltinLoaded(handView);
    }
    sceneApiRef.current?.syncVisibility();
    sceneApiRef.current?.setCameraPreset('iso');
  }, [handView, modelMode]);

  useEffect(() => {
    sceneApiRef.current?.syncVisibility();
  }, [visibleCategories, showContext]);

  useEffect(() => {
    sceneApiRef.current?.requestRender();
  }, [explode]);

  useEffect(() => {
    sceneApiRef.current?.refreshTheme();
  }, [isDark]);

  useEffect(() => {
    if (!externalModelRequest) return;
    if (lastDriveReqIdRef.current === externalModelRequest.requestId) return;
    lastDriveReqIdRef.current = externalModelRequest.requestId;
    sceneApiRef.current?.loadCustomModel(
      externalModelRequest.blob,
      externalModelRequest.fileName,
      externalModelRequest.inferredHand,
    );
  }, [externalModelRequest]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    sceneApiRef.current?.loadCustomModel(file, file.name);
    e.target.value = '';
  };

  const uniqueMarks = Array.from(new Set(members.filter((m) => m.hand === 'L').map((m) => m.mark)));

  return (
    <div className="relative w-full h-[540px] lg:h-[600px] overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0B111B]">
      {/* Dedicated isolated WebGL mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal loading overlay while streaming real SketchUp GLB */}
      {isLoadingBuiltin && modelMode === 'glb' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-900/15">
          <div className="inline-flex items-center gap-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 shadow-md">
            <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
            Loading SketchUp 3D Model ({handView === 'BOTH' ? 'Type-D L & R' : `Type-D ${handView}`})...
          </div>
        </div>
      )}

      {/* Top-Left Title & Linked Count */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5">
        <div className="rounded-md border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-3 py-1.5">
          <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <span>
              {modelMode === 'custom' && uploadedModelName
                ? `3D Model · ${uploadedModelName}`
                : modelMode === 'glb'
                ? `SketchUp Type-D (${handView === 'BOTH' ? 'L + R' : handView}) · Live Linked`
                : 'Type-D Parametric Frame · Rev B (R) / Rev C (L)'}
            </span>
            {linkStats && (
              <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {linkStats.linkedMarks} marks linked
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Click any precast column, beam, stair, bathtray, or slab to highlight &amp; inspect
          </div>
        </div>
        {hoveredInfo && (
          <div className="w-fit rounded-md border border-sky-400/50 bg-slate-900 px-2.5 py-1 text-[11px] font-mono text-white tabular-nums">
            {hoveredInfo.hand} · {hoveredInfo.label} · {hoveredInfo.category}
          </div>
        )}
      </div>

      {/* Top-Right Upload / Mode Controls */}
      <div className="absolute top-3 right-3 flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf,.obj"
          className="hidden"
          onChange={handleFileChange}
        />

        {modelMode !== 'custom' && (
          <div className="flex items-center gap-0.5 p-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95">
            {([
              { id: 'glb', label: 'Real GLB' },
              { id: 'parametric', label: 'Frame' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setModelMode(m.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                  modelMode === m.id
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        {modelMode === 'custom' && uploadedModelName && (
          <>
            <button
              type="button"
              onClick={() => sceneApiRef.current?.toggleExternalZUp(!externalZUp)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                externalZUp
                  ? 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
              title="Toggle -90° X rotation for Z-up exports"
            >
              Upright (Z-up)
            </button>
            <button
              type="button"
              onClick={() => sceneApiRef.current?.clearCustomModel()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" />
              Built-in GLB
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-md bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950 whitespace-nowrap"
        >
          <Upload className="h-3.5 w-3.5" />
          Local .GLB
        </button>
      </div>

      {/* Upload error or Mesh mapper prompt */}
      {uploadError && (
        <div className="absolute top-14 right-3 max-w-xs rounded-md border border-rose-500/40 bg-rose-50 dark:bg-rose-950 px-3 py-2 text-xs text-rose-700 dark:text-rose-200 flex items-start justify-between gap-2">
          <span>{uploadError}</span>
          <button type="button" onClick={() => setUploadError(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {unmappedMeshName && (
        <div className="absolute top-14 right-3 w-72 rounded-md border border-amber-500/50 bg-white dark:bg-slate-900 p-3 shadow-lg space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-white">
            <span>Map SketchUp Part</span>
            <button type="button" onClick={() => setUnmappedMeshName(null)}>
              <X className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            Mesh: <span className="font-mono text-slate-800 dark:text-slate-200">{unmappedMeshName}</span>
          </p>
          <div className="flex gap-2">
            <select
              value={mappingTargetMark}
              onChange={(e) => setMappingTargetMark(e.target.value)}
              className="flex-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-mono text-slate-900 dark:text-white"
            >
              {uniqueMarks.map((mk) => (
                <option key={mk} value={mk}>
                  {mk}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => sceneApiRef.current?.applyCustomMapping(unmappedMeshName, mappingTargetMark)}
              className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Link
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(940px,95%)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((o) => !o)}
          className="mb-1 inline-flex items-center gap-1 rounded-t-md border border-b-0 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-3 py-2.5 shadow-sm space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1 p-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                {(['L', 'R', 'BOTH'] as const).map((hv) => (
                  <button
                    key={hv}
                    type="button"
                    onClick={() => onChangeHandView(hv)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                      handView === hv
                        ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {hv === 'BOTH' ? 'L + R' : hv === 'L' ? 'Type-D (L)' : 'Type-D (R)'}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                {(['status', 'category'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeColorMode(mode)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                      colorMode === mode
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {mode === 'status' ? 'By Status' : 'By Layer'}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                <span className="whitespace-nowrap">Explode</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={explode}
                  onChange={(e) => setExplode(parseFloat(e.target.value))}
                  className="w-24 accent-amber-600"
                />
                <span className="font-mono tabular-nums w-8">{Math.round(explode * 100)}%</span>
              </div>

              <div className="flex items-center gap-1">
                {([
                  { id: 'iso', label: 'Iso' },
                  { id: 'top', label: 'Top' },
                  { id: 'grid1', label: 'Grid-1' },
                  { id: 'gridA', label: 'Grid-A' },
                ] as const).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => sceneApiRef.current?.setCameraPreset(p.id)}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  title="Reset view & explode"
                  onClick={() => {
                    setExplode(0);
                    onSelectMember(null);
                    sceneApiRef.current?.setCameraPreset('iso');
                  }}
                  className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-2">
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mr-1">
                <Eye className="h-3 w-3" /> Layers:
              </span>
              {(Object.keys(visibleCategories) as MemberCategory[]).map((cat) => {
                const active = visibleCategories[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onToggleCategory(cat)}
                    className={`px-2 py-0.5 text-[11px] rounded border transition-colors whitespace-nowrap ${
                      active
                        ? 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-medium'
                        : 'border-transparent text-slate-400 dark:text-slate-500 line-through'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
              {modelMode === 'glb' && (
                <button
                  type="button"
                  onClick={() => setShowContext((v) => !v)}
                  className={`px-2 py-0.5 text-[11px] rounded border transition-colors whitespace-nowrap ml-auto ${
                    showContext
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-medium'
                      : 'border-transparent text-slate-400 dark:text-slate-500 line-through'
                  }`}
                >
                  Foundation &amp; Roof Steel
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
