import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Direction, LevelDefinition, RoverWorldState, TileColor } from '../types/game';
import { soundEngine } from '../engine/sound';

type CameraPreset = 'isometric' | 'follow' | 'top';

interface RoverViewport3DProps {
  level: LevelDefinition;
  roverState: RoverWorldState;
  activeAction: string | null;
  actionTick: number;
  playbackSpeed: 1 | 2;
  onPlaybackSpeedChange: (speed: 1 | 2) => void;
}

const TILE_SIZE = 1.6;
const _targetPos = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredCamTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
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

function dirToYaw(dir: Direction): number {
  switch (dir) {
    case 0:
      return 0;
    case 1:
      return -Math.PI / 2;
    case 2:
      return Math.PI;
    case 3:
      return Math.PI / 2;
  }
}

function createTileTexture(color: TileColor, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const palette: Record<TileColor, { bg: string; border: string; accent: string; symbol?: string }> = {
    normal: { bg: '#E6ECF2', border: '#CBD5E1', accent: '#94A3B8' },
    kirmizi: { bg: '#FEE2E2', border: '#EF4444', accent: '#DC2626', symbol: 'left' },
    mavi: { bg: '#DBEAFE', border: '#3B82F6', accent: '#2563EB', symbol: 'right' },
    yesil: { bg: '#D1FAE5', border: '#10B981', accent: '#059669', symbol: 'diamond' },
    sari: { bg: '#FEF3C7', border: '#F59E0B', accent: '#D97706', symbol: 'star' },
  };

  const p = palette[color];
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle precision grid panel styling
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 240);

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 208, 208);

  // Corner bolts
  ctx.fillStyle = p.accent;
  const corners = [
    [22, 22],
    [234, 22],
    [22, 234],
    [234, 234],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  // High-contrast color-blind-friendly geometric emblem for sensor tiles
  if (p.symbol === 'left') {
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(156, 76);
    ctx.lineTo(84, 128);
    ctx.lineTo(156, 180);
    ctx.closePath();
    ctx.fill();
  } else if (p.symbol === 'right') {
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(100, 76);
    ctx.lineTo(172, 128);
    ctx.lineTo(100, 180);
    ctx.closePath();
    ctx.fill();
  } else if (p.symbol === 'diamond') {
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(128, 72);
    ctx.lineTo(180, 128);
    ctx.lineTo(128, 184);
    ctx.lineTo(76, 128);
    ctx.closePath();
    ctx.fill();
  } else if (p.symbol === 'star') {
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(128, 128, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createApronTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#D7E0EA';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural expansion joints
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Fine mineral grain
  for (let i = 0; i < 1600; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(51,65,85,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildCompositeRover(): {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  antennaDish: THREE.Object3D;
  beaconMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();

  // Materials with strong roughness/metalness contrast
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.38,
    metalness: 0.12,
  });
  const chassisSlateMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.62,
    metalness: 0.35,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.22,
    metalness: 0.88,
  });
  const cobaltTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.32,
    metalness: 0.45,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.9,
    metalness: 0.05,
  });
  const amberHubMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.82,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.4,
    roughness: 0.15,
    metalness: 0.2,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0284c7,
    emissiveIntensity: 0.8,
    roughness: 0.2,
    metalness: 0.5,
  });

  // 1. Soft contact shadow grounding disk
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(64, 64, 12, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 1.35),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // 2. Lower armored undercarriage (bottom-center pivot)
  const lowerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.96), chassisSlateMat);
  lowerFrame.position.y = 0.26;
  lowerFrame.castShadow = true;
  lowerFrame.receiveShadow = true;
  root.add(lowerFrame);

  // 3. Beveled upper ceramic hull (ExtrudeGeometry)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.36, -0.44);
  hullShape.lineTo(0.36, -0.44);
  hullShape.lineTo(0.42, 0.26);
  hullShape.lineTo(0.28, 0.46);
  hullShape.lineTo(-0.28, 0.46);
  hullShape.lineTo(-0.42, 0.26);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, ceramicMat);
  hull.position.y = 0.56;
  hull.castShadow = true;
  hull.receiveShadow = true;
  root.add(hull);

  // 4. Cobalt racing stripe / accent deck plate
  const deckPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.58), cobaltTrimMat);
  deckPlate.position.set(0, 0.61, 0.04);
  deckPlate.castShadow = true;
  root.add(deckPlate);

  // 5. Front titanium bumper & directional headlamp bar (front is -Z)
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.11, 0.12), titaniumMat);
  frontBumper.position.set(0, 0.28, -0.52);
  frontBumper.castShadow = true;
  root.add(frontBumper);

  const headLightBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.03), lensMat);
  headLightBar.position.set(0, 0.36, -0.52);
  root.add(headLightBar);

  // 6. Articulated sensor head mast & glossy visor
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.24, 16), titaniumMat);
  neck.position.set(0, 0.72, -0.18);
  neck.castShadow = true;
  root.add(neck);

  const headHousing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.28), ceramicMat);
  headHousing.position.set(0, 0.88, -0.2);
  headHousing.castShadow = true;
  root.add(headHousing);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.13, 0.05), visorMat);
  visor.position.set(0, 0.88, -0.34);
  root.add(visor);

  const leftEye = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), lensMat);
  leftEye.rotation.x = Math.PI / 2;
  leftEye.position.set(-0.1, 0.88, -0.365);
  root.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), lensMat);
  rightEye.rotation.x = Math.PI / 2;
  rightEye.position.set(0.1, 0.88, -0.365);
  root.add(rightEye);

  // 7. Rear communications antenna mast & spinning dish
  const antennaGroup = new THREE.Group();
  antennaGroup.position.set(0.18, 0.64, 0.24);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.32, 12), titaniumMat);
  mast.position.y = 0.16;
  antennaGroup.add(mast);

  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.09, 16, 1, true), amberHubMat);
  dish.rotation.x = Math.PI * 0.72;
  dish.position.set(0, 0.34, -0.02);
  antennaGroup.add(dish);

  const beaconTip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 14), beaconMat);
  beaconTip.position.set(0, 0.36, -0.04);
  antennaGroup.add(beaconTip);
  root.add(antennaGroup);

  // 8. Four composite wheels (tire + hub + axle)
  const wheels: THREE.Object3D[] = [];
  const wheelPositions: [number, number, number][] = [
    [-0.45, 0.21, -0.32],
    [0.45, 0.21, -0.32],
    [-0.45, 0.21, 0.32],
    [0.45, 0.21, 0.32],
  ];

  wheelPositions.forEach(([wx, wy, wz]) => {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, wy, wz);

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.15, 20), rubberMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheelGroup.add(tire);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.165, 12), amberHubMat);
    hub.rotation.z = Math.PI / 2;
    wheelGroup.add(hub);

    // Tread notch to visually read wheel spin
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.18, 0.04), titaniumMat);
    wheelGroup.add(spoke);

    root.add(wheelGroup);
    wheels.push(wheelGroup);
  });

  return { root, wheels, antennaDish: antennaGroup, beaconMat };
}

function buildCrystalMesh(): { group: THREE.Group; gem: THREE.Mesh; halo: THREE.Mesh } {
  const group = new THREE.Group();

  const pedMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.4,
    metalness: 0.75,
  });
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 1.0,
  });
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.6,
  });

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.08, 12), pedMat);
  ped.position.y = 0.04;
  ped.receiveShadow = true;
  group.add(ped);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), gemMat);
  gem.position.y = 0.56;
  gem.scale.set(0.85, 1.35, 0.85);
  gem.castShadow = true;
  group.add(gem);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.025, 10, 28), haloMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.22;
  group.add(halo);

  return { group, gem, halo };
}

function buildGateMesh(orientation: 'horizontal' | 'vertical'): {
  group: THREE.Group;
  beams: THREE.Group;
  indicatorMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.8,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.85,
  });
  const beamMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    transparent: true,
    opacity: 0.88,
  });
  const indicatorMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.5,
  });

  const pylonOffsets = [-0.66, 0.66];
  pylonOffsets.forEach((offset) => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.22), metalMat);
    pylon.position.set(0, 0.575, offset);
    pylon.castShadow = true;
    group.add(pylon);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.26), capMat);
    cap.position.set(0, 1.18, offset);
    group.add(cap);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), indicatorMat);
    lamp.position.set(0, 1.28, offset);
    group.add(lamp);
  });

  const beams = new THREE.Group();
  [0.32, 0.62, 0.92].forEach((by) => {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.24, 12), beamMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.y = by;
    beams.add(beam);
  });
  group.add(beams);

  if (orientation === 'horizontal') {
    group.rotation.y = Math.PI / 2;
  }

  return { group, beams, indicatorMat };
}

function buildGoalPortal(): {
  group: THREE.Group;
  ringOuter: THREE.Mesh;
  ringInner: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const padMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.72,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.6,
  });

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.1, 8), padMat);
  pad.position.y = 0.05;
  pad.receiveShadow = true;
  group.add(pad);

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 12, 32), ringMat);
  ringOuter.rotation.x = Math.PI / 2;
  ringOuter.position.y = 0.24;
  group.add(ringOuter);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 10, 24), ringMat);
  ringInner.rotation.x = Math.PI / 2;
  ringInner.position.y = 0.48;
  group.add(ringInner);

  return { group, ringOuter, ringInner, ringMat };
}

export const RoverViewport3D: React.FC<RoverViewport3DProps> = ({
  level,
  roverState,
  activeAction,
  actionTick,
  playbackSpeed,
  onPlaybackSpeedChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('isometric');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [webglError, setWebglError] = useState(false);

  // Refs synced to live animation loop without tearing down WebGL
  const levelRef = useRef(level);
  const roverStateRef = useRef(roverState);
  const presetRef = useRef<CameraPreset>(cameraPreset);
  const cameraTransitionActiveRef = useRef(true);
  const actionPulseRef = useRef<{ type: string | null; timer: number }>({ type: null, timer: 0 });
  const prevDirRef = useRef<Direction>(roverState.dir);
  const targetYawRef = useRef<number>(dirToYaw(roverState.dir));
  const rebuildLevelFnRef = useRef<((lvl: LevelDefinition) => void) | null>(null);

  useEffect(() => {
    levelRef.current = level;
    prevDirRef.current = level.startDir;
    targetYawRef.current = dirToYaw(level.startDir);
    cameraTransitionActiveRef.current = true;
    rebuildLevelFnRef.current?.(level);
  }, [level]);

  useEffect(() => {
    const prev = prevDirRef.current;
    const next = roverState.dir;
    if (prev !== next) {
      const diff = (next - prev + 4) % 4;
      if (diff === 1) targetYawRef.current -= Math.PI / 2; // right turn
      else if (diff === 3) targetYawRef.current += Math.PI / 2; // left turn
      else if (diff === 2) targetYawRef.current -= Math.PI;
      prevDirRef.current = next;
    }
    roverStateRef.current = roverState;
  }, [roverState]);

  useEffect(() => {
    if (activeAction) {
      actionPulseRef.current = { type: activeAction, timer: 0.65 };
    }
  }, [activeAction, actionTick]);

  useEffect(() => {
    presetRef.current = cameraPreset;
    cameraTransitionActiveRef.current = true;
  }, [cameraPreset]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.enabled = next;
  };

  const resetCamera = () => {
    setCameraPreset('isometric');
    presetRef.current = 'isometric';
    cameraTransitionActiveRef.current = true;
  };

  // Single persistent WebGL lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 720, container.clientHeight || 520);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xdbe6f2);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0xdbe6f2, 0.022);

    // Mandatory studio environment reflection map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 720) / (container.clientHeight || 520),
      0.1,
      140,
    );
    camera.position.set(7, 8.5, 9.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 5;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.addEventListener('start', () => {
      cameraTransitionActiveRef.current = false;
    });

    // Warm/cool 3-point lighting rig (identical intensities across GPU/software)
    const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x7b8ea3, 0.85);
    hemiLight.position.set(0, 25, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.55);
    keyLight.position.set(10, 18, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-12, 9, -10);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Extended outdoor robotics testbed apron + natural horizon perimeter (never boxed in void!)
    const apronTex = createApronTexture(maxAniso);
    const apronMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshStandardMaterial({
        map: apronTex,
        roughness: 0.86,
        metalness: 0.06,
      }),
    );
    apronMesh.rotation.x = -Math.PI / 2;
    apronMesh.position.y = -0.14;
    apronMesh.receiveShadow = true;
    scene.add(apronMesh);

    // Instanced perimeter geological rock outcrops & solar field arrays
    const rockGeo = new THREE.DodecahedronGeometry(0.9, 0);
    const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.04, color: 0xffffff });
    const rockCount = 28;
    const rocksInstanced = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    const rockTint = new THREE.Color();
    for (let i = 0; i < rockCount; i++) {
      const angle = (i / rockCount) * Math.PI * 2 + (i % 3) * 0.14;
      const radius = 14.5 + (i % 5) * 2.4;
      dummy.position.set(Math.cos(angle) * radius, 0.15, Math.sin(angle) * radius);
      dummy.rotation.set(i * 0.6, i * 1.1, i * 0.3);
      const sx = 0.85 + (i % 4) * 0.35;
      const sy = 0.55 + (i % 3) * 0.3;
      dummy.scale.set(sx, sy, sx * 0.9);
      dummy.updateMatrix();
      rocksInstanced.setMatrixAt(i, dummy.matrix);
      rockTint.setHSL(0.58, 0.12, 0.62 + (i % 4) * 0.04);
      rocksInstanced.setColorAt(i, rockTint);
    }
    rocksInstanced.instanceMatrix.needsUpdate = true;
    if (rocksInstanced.instanceColor) rocksInstanced.instanceColor.needsUpdate = true;
    rocksInstanced.computeBoundingSphere();
    scene.add(rocksInstanced);

    // Distant modular solar telemetry arrays framing the outdoor lab
    const panelFrameMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.8 });
    const panelGlassMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.2, metalness: 0.55 });
    const arrayCoords: [number, number][] = [
      [-11.5, -9.5],
      [-7.5, -10.5],
      [11.5, -9.5],
      [8.0, -11.0],
    ];
    arrayCoords.forEach(([ax, az]) => {
      const solarGroup = new THREE.Group();
      solarGroup.position.set(ax, -0.14, az);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.8, 10), panelFrameMat);
      stand.position.y = 0.9;
      solarGroup.add(stand);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.35), panelGlassMat);
      panel.position.y = 1.85;
      panel.rotation.x = 0.42;
      solarGroup.add(panel);
      scene.add(solarGroup);
    });

    // Cached tile textures
    const tileTextures: Record<TileColor, THREE.CanvasTexture> = {
      normal: createTileTexture('normal', maxAniso),
      kirmizi: createTileTexture('kirmizi', maxAniso),
      mavi: createTileTexture('mavi', maxAniso),
      yesil: createTileTexture('yesil', maxAniso),
      sari: createTileTexture('sari', maxAniso),
    };

    // Level dynamic group
    const levelGroup = new THREE.Group();
    scene.add(levelGroup);

    // Hero composite rover
    const rover = buildCompositeRover();
    scene.add(rover.root);

    // References to animated level props
    let crystalEntries: { key: string; group: THREE.Group; gem: THREE.Mesh; halo: THREE.Mesh }[] = [];
    let gateEntries: { id: string; beams: THREE.Group; indicatorMat: THREE.MeshStandardMaterial }[] = [];
    let portalRef: { ringOuter: THREE.Mesh; ringInner: THREE.Mesh; ringMat: THREE.MeshStandardMaterial } | null = null;
    let boardCenterX = 0;
    let boardCenterZ = 0;

    const gridToWorld = (gx: number, gz: number, lvl: LevelDefinition) => ({
      wx: (gx - (lvl.width - 1) / 2) * TILE_SIZE,
      wz: (gz - (lvl.height - 1) / 2) * TILE_SIZE,
    });

    const rebuildLevel = (lvl: LevelDefinition) => {
      // Clear previous level objects cleanly
      while (levelGroup.children.length > 0) {
        const child = levelGroup.children[0];
        levelGroup.remove(child);
      }
      crystalEntries = [];
      gateEntries = [];
      portalRef = null;

      boardCenterX = 0;
      boardCenterZ = 0;

      // Raised modular platform base plinth
      const plinthW = lvl.width * TILE_SIZE + 0.5;
      const plinthD = lvl.height * TILE_SIZE + 0.5;
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(plinthW, 0.16, plinthD),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.4 }),
      );
      plinth.position.set(0, -0.08, 0);
      plinth.receiveShadow = true;
      levelGroup.add(plinth);

      const wallSet = new Set(lvl.walls.map((w) => `${w.x},${w.z}`));
      const colorMap = new Map<string, TileColor>(lvl.colorTiles.map((c) => [`${c.x},${c.z}`, c.color]));

      const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.06, 0.04, TILE_SIZE - 0.06);
      const wallBaseGeo = new THREE.BoxGeometry(TILE_SIZE - 0.16, 0.72, TILE_SIZE - 0.16);
      const wallCapGeo = new THREE.BoxGeometry(TILE_SIZE - 0.08, 0.12, TILE_SIZE - 0.08);
      const wallBaseMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.25 });
      const wallCapMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.78 });

      for (let gx = 0; gx < lvl.width; gx++) {
        for (let gz = 0; gz < lvl.height; gz++) {
          const { wx, wz } = gridToWorld(gx, gz, lvl);
          const key = `${gx},${gz}`;
          const tColor = colorMap.get(key) ?? 'normal';
          const tileMat = new THREE.MeshStandardMaterial({
            map: tileTextures[tColor],
            roughness: 0.52,
            metalness: 0.08,
          });
          const tile = new THREE.Mesh(tileGeo, tileMat);
          tile.position.set(wx, 0.0, wz);
          tile.receiveShadow = true;
          levelGroup.add(tile);

          if (wallSet.has(key)) {
            const wallGroup = new THREE.Group();
            wallGroup.position.set(wx, 0.02, wz);
            const base = new THREE.Mesh(wallBaseGeo, wallBaseMat);
            base.position.y = 0.36;
            base.castShadow = true;
            base.receiveShadow = true;
            wallGroup.add(base);

            const cap = new THREE.Mesh(wallCapGeo, wallCapMat);
            cap.position.y = 0.78;
            cap.castShadow = true;
            wallGroup.add(cap);

            levelGroup.add(wallGroup);
          }
        }
      }

      // Energy crystals
      lvl.crystals.forEach((c) => {
        const { wx, wz } = gridToWorld(c.x, c.z, lvl);
        const built = buildCrystalMesh();
        built.group.position.set(wx, 0.02, wz);
        levelGroup.add(built.group);
        crystalEntries.push({ key: `${c.x},${c.z}`, ...built });
      });

      // Security laser gates
      lvl.gates.forEach((g) => {
        const { wx, wz } = gridToWorld(g.x, g.z, lvl);
        const built = buildGateMesh(g.orientation);
        built.group.position.set(wx, 0.02, wz);
        levelGroup.add(built.group);
        gateEntries.push({ id: g.id, beams: built.beams, indicatorMat: built.indicatorMat });
      });

      // Exit portal
      const goalWorld = gridToWorld(lvl.goal.x, lvl.goal.z, lvl);
      const portal = buildGoalPortal();
      portal.group.position.set(goalWorld.wx, 0.02, goalWorld.wz);
      levelGroup.add(portal.group);
      portalRef = portal;

      // Snap rover directly to start of new level
      const startWorld = gridToWorld(lvl.start.x, lvl.start.z, lvl);
      rover.root.position.set(startWorld.wx, 0.02, startWorld.wz);
      rover.root.rotation.y = dirToYaw(lvl.startDir);
    };

    rebuildLevelFnRef.current = rebuildLevel;
    rebuildLevel(levelRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ResizeObserver so canvas adapts smoothly to flex panel resizes
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation loop with software WebGL afterDraw pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const curLevel = levelRef.current;
      const curState = roverStateRef.current;

      // 1. Smoothly damp rover position & rotation
      const dest = gridToWorld(curState.x, curState.z, curLevel);
      _targetPos.set(dest.wx, 0.02, dest.wz);
      const distBefore = rover.root.position.distanceTo(_targetPos);

      rover.root.position.x = THREE.MathUtils.damp(rover.root.position.x, _targetPos.x, 9, dt);
      rover.root.position.z = THREE.MathUtils.damp(rover.root.position.z, _targetPos.z, 9, dt);
      rover.root.rotation.y = THREE.MathUtils.damp(rover.root.rotation.y, targetYawRef.current, 10, dt);

      // Spin wheels proportional to movement
      if (distBefore > 0.02) {
        rover.wheels.forEach((w) => {
          w.rotation.x -= dt * 10;
        });
      }

      // Action pulse animations (print antenna spin, bump shake)
      if (actionPulseRef.current.timer > 0) {
        actionPulseRef.current.timer = Math.max(0, actionPulseRef.current.timer - dt);
        if (actionPulseRef.current.type === 'print') {
          rover.antennaDish.rotation.y += dt * 11;
          rover.beaconMat.emissiveIntensity = 2.6;
        } else if (actionPulseRef.current.type === 'bump') {
          rover.root.position.y = 0.02 + Math.sin(actionPulseRef.current.timer * 35) * 0.06;
        }
      } else {
        rover.root.position.y = 0.02;
        rover.antennaDish.rotation.y += dt * 0.7;
        rover.beaconMat.emissiveIntensity = 0.8;
      }

      // 2. Animate crystals & hide collected ones smoothly
      crystalEntries.forEach((c, idx) => {
        const isCollected = curState.collectedCrystals.includes(c.key);
        const targetScale = isCollected ? 0.001 : 1;
        c.group.scale.setScalar(THREE.MathUtils.damp(c.group.scale.x, targetScale, 12, dt));
        c.group.visible = c.group.scale.x > 0.02;
        c.gem.rotation.y = elapsed * 1.6 + idx;
        c.gem.position.y = 0.56 + Math.sin(elapsed * 2.4 + idx) * 0.08;
        c.halo.rotation.z = -elapsed * 1.2;
      });

      // 3. Animate laser gates (retract smoothly when opened)
      gateEntries.forEach((g) => {
        const isOpen = curState.openedGates.includes(g.id);
        const targetBeamScale = isOpen ? 0.001 : 1;
        g.beams.scale.y = THREE.MathUtils.damp(g.beams.scale.y, targetBeamScale, 10, dt);
        g.beams.visible = g.beams.scale.y > 0.03;
        g.indicatorMat.color.setHex(isOpen ? 0x10b981 : 0xef4444);
        g.indicatorMat.emissive.setHex(isOpen ? 0x059669 : 0xdc2626);
      });

      // 4. Animate exit portal rings
      if (portalRef) {
        const allCollected = curState.collectedCrystals.length >= curLevel.crystals.length;
        portalRef.ringOuter.rotation.z = elapsed * (allCollected ? 1.8 : 0.7);
        portalRef.ringInner.rotation.z = -elapsed * (allCollected ? 2.4 : 1.0);
        portalRef.ringInner.position.y = 0.45 + Math.sin(elapsed * 2.6) * 0.06;
        portalRef.ringMat.color.setHex(allCollected ? 0x10b981 : 0x3b82f6);
        portalRef.ringMat.emissive.setHex(allCollected ? 0x059669 : 0x2563eb);
      }

      // 5. Smooth camera presets
      const span = Math.max(curLevel.width, curLevel.height);
      if (presetRef.current === 'follow') {
        _desiredCamTarget.set(rover.root.position.x, 0.5, rover.root.position.z);
        _desiredCamPos.set(rover.root.position.x + 4.4, 5.2, rover.root.position.z + 5.2);
        camera.position.lerp(_desiredCamPos, 1 - Math.exp(-5 * dt));
        controls.target.lerp(_desiredCamTarget, 1 - Math.exp(-6 * dt));
      } else if (cameraTransitionActiveRef.current) {
        if (presetRef.current === 'top') {
          _desiredCamTarget.set(boardCenterX, 0, boardCenterZ);
          _desiredCamPos.set(boardCenterX, span * 1.9 + 3.5, boardCenterZ + 0.01);
        } else {
          // Isometric preset scaled to board size
          _desiredCamTarget.set(boardCenterX, 0.2, boardCenterZ);
          _desiredCamPos.set(span * 0.95 + 2.8, span * 1.15 + 3.4, span * 1.15 + 3.2);
        }
        camera.position.lerp(_desiredCamPos, 1 - Math.exp(-6 * dt));
        controls.target.lerp(_desiredCamTarget, 1 - Math.exp(-6 * dt));
        if (
          camera.position.distanceTo(_desiredCamPos) < 0.06 &&
          controls.target.distanceTo(_desiredCamTarget) < 0.06
        ) {
          cameraTransitionActiveRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      Object.values(tileTextures).forEach((t) => t.dispose());
      apronTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  const crystalsLeft = level.crystals.length - roverState.collectedCrystals.length;

  return (
    <div className="relative w-full h-full min-h-[380px] bg-[#DBE6F2] overflow-hidden select-none">
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-100 p-6 text-center z-20">
          <p className="text-base font-semibold">3D görünüm başlatılamadı</p>
          <p className="text-sm text-slate-300 mt-1 max-w-sm">
            Tarayıcında WebGL desteğinin açık olduğundan emin ol ve sayfayı yenile.
          </p>
        </div>
      )}

      {/* Minimal Top-Left Scene Spec Header (No pill clutter, no backdrop-blur over WebGL) */}
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <div className="bg-white/95 border border-slate-200/90 rounded-xl px-3.5 py-2 shadow-sm">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <span>Seviye {level.id} / 20</span>
            <span aria-hidden="true">·</span>
            <span>{level.topicLabel}</span>
            <span aria-hidden="true">·</span>
            <span>~{level.estimatedMinutes} dk</span>
          </div>
          <div className="text-sm font-semibold text-slate-900 mt-0.5 flex items-center gap-3">
            <span>{level.title}</span>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              Kristal: {roverState.collectedCrystals.length}/{level.crystals.length}
              {crystalsLeft === 0 ? ' (Tamam)' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion, solid rgba backing without backdrop-filter) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[94%]">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="mb-1.5 px-3 py-1 rounded-t-lg rounded-b-md bg-slate-900/90 hover:bg-slate-900 text-slate-100 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={dockCollapsed ? 'Kamera kontrollerini göster' : 'Kamera kontrollerini gizle'}
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Kontrolleri Göster' : 'Kontrolleri Gizle'}</span>
        </button>

        {!dockCollapsed && (
          <div className="bg-slate-900/92 text-slate-100 border border-slate-700/80 rounded-xl px-2.5 py-2 shadow-lg flex items-center gap-2 flex-wrap justify-center">
            {/* Camera Presets */}
            <div className="flex items-center gap-1 bg-slate-800/90 p-0.5 rounded-lg">
              {(
                [
                  { id: 'isometric', label: 'İzometrik' },
                  { id: 'follow', label: 'Takip' },
                  { id: 'top', label: 'Üstten' },
                ] as { id: CameraPreset; label: string }[]
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setCameraPreset(preset.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    cameraPreset === preset.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/70'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="h-5 w-px bg-slate-700 hidden sm:block" />

            {/* Speed Toggle */}
            <div className="flex items-center gap-1 bg-slate-800/90 p-0.5 rounded-lg">
              {([1, 2] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onPlaybackSpeedChange(spd)}
                  className={`px-2.5 py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    playbackSpeed === spd
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/70'
                  }`}
                >
                  {spd}x Hız
                </button>
              ))}
            </div>

            <div className="h-5 w-px bg-slate-700 hidden sm:block" />

            {/* Reset Camera & Audio */}
            <button
              type="button"
              onClick={resetCamera}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Kamerayı sıfırla"
            >
              <Camera className="w-3.5 h-3.5" />
              <RotateCcw className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={toggleSound}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={soundOn ? 'Sesi kapat' : 'Sesi aç'}
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
              <span className="hidden sm:inline">{soundOn ? 'Ses Açık' : 'Sessiz'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
