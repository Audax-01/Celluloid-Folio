import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { MediaWork, SoundMode } from '../types/cinema';
import { REAL_MEDIA } from '../data/realMedia';
import { soundEngine } from '../audio/soundEngine';
import { MusicWaveToggle } from './MusicWaveToggle';

interface CinemaCameraLandingProps {
  totalWorks: number;
  featuredWorks: MediaWork[];
  theme: 'light' | 'dark';
  soundMode: SoundMode;
  playingWorkId: string | null;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onPreviewTheme: (work: MediaWork) => void;
  onStopAudio: () => void;
  onStartRoll: () => void;
  onEntered: (openWork?: MediaWork) => void;
}

type LandingPhase = 'idle' | 'recording' | 'fading';

// Module-scope reusable math temporaries (zero per-frame GC allocation)
const _pos = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _norm = new THREE.Vector3();
const _binorm = new THREE.Vector3();
const _upRef = new THREE.Vector3(0, 1, 0);
const _rotMat = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _matPosTmp = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

/**
 * Generates procedural glossy obsidian 35mm celluloid ribbon textures
 * with crisp sprocket cutout holes and amber film-stock markings.
 */
function createCelluloidTextures(maxAnisotropy: number) {
  const w = 1024;
  const h = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cctx = colorCanvas.getContext('2d');

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = w;
  alphaCanvas.height = h;
  const actx = alphaCanvas.getContext('2d');

  if (cctx && actx) {
    // Rich obsidian 35mm acetate stock
    const grad = cctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1d1d24');
    grad.addColorStop(0.14, '#0c0c10');
    grad.addColorStop(0.5, '#07070a');
    grad.addColorStop(0.86, '#0c0c10');
    grad.addColorStop(1, '#1d1d24');
    cctx.fillStyle = grad;
    cctx.fillRect(0, 0, w, h);

    // Metallic bevel edge rails
    cctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    cctx.fillRect(0, 0, w, 3.5);
    cctx.fillRect(0, h - 3.5, w, 3.5);

    // Fine gate framing hairlines
    cctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    cctx.fillRect(0, 56, w, 1.5);
    cctx.fillRect(0, h - 57.5, w, 1.5);

    // Amber Kodak-style edge stock code repeating along margins
    cctx.fillStyle = 'rgba(251, 191, 36, 0.8)';
    cctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
    for (let x = 28; x < w; x += 256) {
      cctx.fillText('VISION3  5219  500T', x, 70);
      cctx.fillText('35MM  ▸  24.00 FPS', x + 16, h - 56);
    }

    // Opaque base & punched 35mm sprocket cutouts
    actx.fillStyle = '#ffffff';
    actx.fillRect(0, 0, w, h);
    actx.fillStyle = '#000000';

    const holeCount = 16;
    const pitch = w / holeCount;
    const holeW = 26;
    const holeH = 22;
    const topY = 15;
    const botY = h - 15 - holeH;

    cctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    cctx.lineWidth = 2;

    for (let i = 0; i < holeCount; i++) {
      const hx = i * pitch + (pitch - holeW) / 2;
      actx.beginPath();
      actx.roundRect(hx, topY, holeW, holeH, 5);
      actx.fill();

      actx.beginPath();
      actx.roundRect(hx, botY, holeW, holeH, 5);
      actx.fill();

      cctx.beginPath();
      cctx.roundRect(hx, topY, holeW, holeH, 5);
      cctx.stroke();

      cctx.beginPath();
      cctx.roundRect(hx, botY, holeW, holeH, 5);
      cctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(7, 1);
  map.anisotropy = maxAnisotropy;

  const alphaMap = new THREE.CanvasTexture(alphaCanvas);
  alphaMap.wrapS = THREE.RepeatWrapping;
  alphaMap.wrapT = THREE.ClampToEdgeWrapping;
  alphaMap.repeat.set(7, 1);
  alphaMap.anisotropy = maxAnisotropy;

  return { map, alphaMap };
}

/**
 * Evaluates a sweeping diagonal & twisting 3D celluloid film spline in world units.
 */
function evaluateFilmSpline(
  s: number,
  phaseScroll: number,
  ampY: number,
  ampZ: number,
  outPos: THREE.Vector3,
  outTan: THREE.Vector3,
  outNorm: THREE.Vector3,
  outBinorm: THREE.Vector3
) {
  const sampleAt = (u: number, target: THREE.Vector3) => {
    const wave = u * 0.0024 + phaseScroll * 2.2;
    const x = u;
    const y = u * 0.24 + Math.sin(wave) * ampY;
    const z = Math.cos(wave * 0.85) * ampZ - Math.abs(u) * 0.09;
    target.set(x, y, z);
  };

  sampleAt(s, outPos);
  const eps = 2.5;
  sampleAt(s + eps, _matPosTmp);
  outTan.copy(_matPosTmp).sub(outPos).normalize();

  outBinorm.crossVectors(outTan, _upRef);
  if (outBinorm.lengthSq() < 1e-5) {
    outBinorm.set(0, 0, 1);
  } else {
    outBinorm.normalize();
  }
  outNorm.crossVectors(outBinorm, outTan).normalize();

  if (outBinorm.z < 0) {
    outBinorm.negate();
    outNorm.negate();
  }

  const twist = Math.sin(s * 0.002 + phaseScroll * 1.4) * 0.34 - 0.12;
  const cosT = Math.cos(twist);
  const sinT = Math.sin(twist);

  const nx = outNorm.x * cosT + outBinorm.x * sinT;
  const ny = outNorm.y * cosT + outBinorm.y * sinT;
  const nz = outNorm.z * cosT + outBinorm.z * sinT;

  const bx = -outNorm.x * sinT + outBinorm.x * cosT;
  const by = -outNorm.y * sinT + outBinorm.y * cosT;
  const bz = -outNorm.z * sinT + outBinorm.z * cosT;

  outNorm.set(nx, ny, nz).normalize();
  outBinorm.set(bx, by, bz).normalize();
}

export const CinemaCameraLanding: React.FC<CinemaCameraLandingProps> = ({
  totalWorks,
  featuredWorks,
  soundMode,
  playingWorkId,
  onToggleSound,
  onStartRoll,
  onEntered,
}) => {
  const prefersReducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
    []
  );

  const [phase, setPhase] = useState<LandingPhase>('idle');
  const [rollProgressPct, setRollProgressPct] = useState(0);
  const [currentFrameLabel, setCurrentFrameLabel] = useState('01A');
  const [recFrames, setRecFrames] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const webglMountRef = useRef<HTMLDivElement | null>(null);
  const cssMountRef = useRef<HTMLDivElement | null>(null);
  const projectorGlowRef = useRef<HTMLDivElement | null>(null);
  const dustOverlayRef = useRef<HTMLDivElement | null>(null);

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const kineticEnergyRef = useRef(0);
  const lastSoundFrameRef = useRef(-1);
  const pointerXRef = useRef(0);
  const pointerYRef = useRef(0);
  const smoothPointerXRef = useRef(0);
  const smoothPointerYRef = useRef(0);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartYRef = useRef(0);
  const dragStartProgressRef = useRef(0);
  const hasTriggeredEntryRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const hasStartedScrollRef = useRef(false);
  const soundModeRef = useRef(soundMode);
  soundModeRef.current = soundMode;

  const beginInitialScrollAudio = () => {
    if (!hasStartedScrollRef.current) {
      hasStartedScrollRef.current = true;
    }
    if (soundModeRef.current === 'on') {
      soundEngine.unlock();
      soundEngine.startProjectorHum('on');
    }
  };

  // Randomized 30-film roll per visit (zero blank leader rectangles)
  const rollFrames = useMemo(() => {
    const pool = [...featuredWorks];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 30);
  }, [featuredWorks]);
  const totalSlots = rollFrames.length;

  useEffect(() => {
    return () => {
      soundEngine.stopFilmRollSound();
      soundEngine.stopProjectorHum();
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    if (soundMode === 'off') {
      soundEngine.stopFilmRollSound();
      soundEngine.stopProjectorHum();
    } else if (soundMode === 'on' && hasStartedScrollRef.current && phase === 'idle') {
      soundEngine.startProjectorHum('on');
    }
  }, [soundMode, phase]);

  const triggerCameraRoll = (instant = false) => {
    if (hasTriggeredEntryRef.current) return;
    hasTriggeredEntryRef.current = true;
    soundEngine.stopFilmRollSound();
    onStartRoll();

    if (instant || prefersReducedMotion) {
      soundEngine.stopProjectorHum();
      setPhase('fading');
      const t = window.setTimeout(
        () => onEntered(),
        prefersReducedMotion ? 40 : 240
      );
      timersRef.current.push(t);
      return;
    }

    // Authentic 1-second REC camera viewfinder blackout slate before entering archive
    setPhase('recording');
    const t1 = window.setTimeout(() => {
      soundEngine.stopProjectorHum();
      setPhase('fading');
    }, 980);
    const t2 = window.setTimeout(() => {
      onEntered();
    }, 1360);
    timersRef.current.push(t1, t2);
  };

  // 24fps timecode counter during the 1-second REC viewfinder screen
  useEffect(() => {
    if (phase !== 'recording' && phase !== 'fading') return;
    setRecFrames(1);
    const interval = window.setInterval(() => {
      setRecFrames((f) => f + 1);
    }, 42);
    return () => clearInterval(interval);
  }, [phase]);

  // Three.js WebGL Curved Ribbon + Synchronized CSS3DRenderer 240px Plates
  useEffect(() => {
    const stageEl = stageRef.current;
    const webglMount = webglMountRef.current;
    const cssMount = cssMountRef.current;
    if (!stageEl || !webglMount || !cssMount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = stageEl.clientWidth || window.innerWidth;
    const height = stageEl.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const cssScene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 10, 4500);
    camera.position.set(0, 0, 960);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    webglMount.appendChild(renderer.domElement);

    const cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(width, height);
    cssRenderer.domElement.style.position = 'absolute';
    cssRenderer.domElement.style.inset = '0';
    cssRenderer.domElement.style.pointerEvents = 'none';
    cssMount.appendChild(cssRenderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const keyLight = new THREE.DirectionalLight(0xfff4e2, 2.35);
    keyLight.position.set(320, 460, 640);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe2e8f0, 1.35);
    rimLight.position.set(-420, -240, 420);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x27272a, 1.0);
    scene.add(hemiLight);

    const ribbonSegments = 96;
    const vertexCount = (ribbonSegments + 1) * 2;
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const indices: number[] = [];

    for (let i = 0; i <= ribbonSegments; i++) {
      const t = i / ribbonSegments;
      uvs[i * 4 + 0] = t;
      uvs[i * 4 + 1] = 0;
      uvs[i * 4 + 2] = t;
      uvs[i * 4 + 3] = 1;

      if (i < ribbonSegments) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const ribbonGeo = new THREE.BufferGeometry();
    ribbonGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    ribbonGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    ribbonGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    ribbonGeo.setIndex(indices);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const { map: filmMap, alphaMap } = createCelluloidTextures(maxAniso);

    const ribbonMat = new THREE.MeshPhysicalMaterial({
      map: filmMap,
      alphaMap,
      alphaTest: 0.45,
      transparent: false,
      roughness: 0.24,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.11,
      envMapIntensity: 1.25,
      side: THREE.DoubleSide,
    });

    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbonMesh.frustumCulled = false;
    scene.add(ribbonMesh);

    // 30 Passive 240x160 landscape CSS3DObject cinema frames at 35% optical blur
    const plateObjects: {
      obj: CSS3DObject;
      blurEl: HTMLDivElement;
      rootEl: HTMLDivElement;
    }[] = [];

    for (let i = 0; i < totalSlots; i++) {
      const work = rollFrames[i];
      const media = work ? REAL_MEDIA[work.id] : undefined;
      const frameCode = `${String(i + 1).padStart(2, '0')}A`;

      const rootEl = document.createElement('div');
      rootEl.style.width = '240px';
      rootEl.style.height = '160px';
      rootEl.style.pointerEvents = 'none';
      rootEl.style.userSelect = 'none';
      rootEl.style.overflow = 'hidden';
      rootEl.style.borderRadius = '3px';
      rootEl.style.backgroundColor = '#0c0c10';
      rootEl.style.boxShadow = '0 0 0 1px rgba(255,255,255,0.16)';
      rootEl.style.backfaceVisibility = 'hidden';
      rootEl.style.position = 'relative';

      const blurEl = document.createElement('div');
      blurEl.style.width = '100%';
      blurEl.style.height = '100%';
      blurEl.style.transform = 'scale(1.08)';
      blurEl.style.filter = 'blur(4.0px) contrast(1.04) saturate(1.06)';
      blurEl.style.willChange = 'filter';

      if (work && media?.posterUrl) {
        const img = document.createElement('img');
        img.src = media.posterUrl;
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.loading = 'eager';
        img.decoding = 'async';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.style.display = 'block';
        blurEl.appendChild(img);
      }

      const veil = document.createElement('div');
      veil.style.position = 'absolute';
      veil.style.inset = '0';
      veil.style.background =
        'radial-gradient(circle at center, transparent 42%, rgba(5,5,8,0.32) 100%)';

      const codeTag = document.createElement('span');
      codeTag.style.position = 'absolute';
      codeTag.style.bottom = '6px';
      codeTag.style.right = '8px';
      codeTag.style.fontFamily = 'ui-monospace, SFMono-Regular, monospace';
      codeTag.style.fontSize = '9px';
      codeTag.style.letterSpacing = '0.18em';
      codeTag.style.color = 'rgba(253, 224, 130, 0.85)';
      codeTag.textContent = frameCode;

      rootEl.appendChild(blurEl);
      rootEl.appendChild(veil);
      rootEl.appendChild(codeTag);

      const cssObj = new CSS3DObject(rootEl);
      cssScene.add(cssObj);
      plateObjects.push({ obj: cssObj, blurEl, rootEl });
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!stageEl) return;
      const w = stageEl.clientWidth || window.innerWidth;
      const h = stageEl.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      cssRenderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let lastUiSync = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const prevP = smoothProgressRef.current;
      smoothProgressRef.current = THREE.MathUtils.damp(
        smoothProgressRef.current,
        targetProgressRef.current,
        9.0,
        dt
      );
      const p = Math.max(0, Math.min(1, smoothProgressRef.current));

      // Velocity-driven kinetic motion-trail energy & continuous film-rolling sound
      const velocityDelta = (p - prevP) / Math.max(0.008, dt);
      const instantEnergy = Math.min(1, Math.abs(velocityDelta) * 1.85);
      kineticEnergyRef.current = THREE.MathUtils.damp(
        kineticEnergyRef.current,
        instantEnergy,
        8.5,
        dt
      );
      const kinetic = kineticEnergyRef.current;
      const scrollDir = velocityDelta >= 0 ? 1 : -1;

      if (!hasTriggeredEntryRef.current) {
        soundEngine.updateFilmRollSound(kinetic, soundModeRef.current);
      }

      // 24fps vintage projector flicker when scrolling
      const flicker =
        !prefersReducedMotion && kinetic > 0.015
          ? 1 + Math.sin(now * 0.15) * 0.065 * kinetic
          : 1;

      hemiLight.intensity = 1.02 * flicker;
      keyLight.intensity = 2.35 * flicker;
      rimLight.intensity = 1.35 * flicker;

      if (projectorGlowRef.current) {
        projectorGlowRef.current.style.opacity = (0.08 + kinetic * 0.24).toFixed(3);
      }
      if (dustOverlayRef.current) {
        dustOverlayRef.current.style.opacity = (0.35 + kinetic * 0.45).toFixed(3);
      }

      smoothPointerXRef.current = THREE.MathUtils.damp(
        smoothPointerXRef.current,
        pointerXRef.current,
        5,
        dt
      );
      smoothPointerYRef.current = THREE.MathUtils.damp(
        smoothPointerYRef.current,
        pointerYRef.current,
        5,
        dt
      );

      const viewW = stageEl.clientWidth || 1280;
      const isCompact = viewW < 640;
      camera.position.x = smoothPointerXRef.current * 40;
      camera.position.y = smoothPointerYRef.current * -26;
      camera.position.z = isCompact ? 1180 : 960;
      camera.lookAt(0, 0, 0);

      // Span across all 30 randomized frames so every visible filmstrip slot stays filled edge-to-edge
      const frameStride = 264;
      const startScrollU = frameStride * 3;
      const endScrollU = (totalSlots - 4) * frameStride;
      const scrollU = startScrollU + p * (endScrollU - startScrollU);

      const activeFrameIdx = Math.floor(scrollU / frameStride);
      if (activeFrameIdx !== lastSoundFrameRef.current && kinetic > 0.05) {
        lastSoundFrameRef.current = activeFrameIdx;
        soundEngine.playSprocketTick(soundModeRef.current);
      }

      const ribbonHalfLength = isCompact ? 1450 : 1950;
      const halfBandWidth = 114;
      const ampY = prefersReducedMotion ? 0 : isCompact ? 95 : 145;
      const ampZ = prefersReducedMotion ? 0 : isCompact ? 130 : 210;

      const totalRibbonSpan = ribbonHalfLength * 2;
      const texOffset = (scrollU / totalRibbonSpan) * filmMap.repeat.x;
      filmMap.offset.x = texOffset;
      alphaMap.offset.x = texOffset;

      const posAttr = ribbonGeo.attributes.position as THREE.BufferAttribute;
      const normAttr = ribbonGeo.attributes.normal as THREE.BufferAttribute;

      for (let i = 0; i <= ribbonSegments; i++) {
        const frac = i / ribbonSegments;
        const s = -ribbonHalfLength + frac * totalRibbonSpan;
        evaluateFilmSpline(s, p, ampY, ampZ, _pos, _tan, _norm, _binorm);

        const idxTop = i * 2;
        const idxBot = i * 2 + 1;

        posAttr.setXYZ(
          idxTop,
          _pos.x + _norm.x * halfBandWidth,
          _pos.y + _norm.y * halfBandWidth,
          _pos.z + _norm.z * halfBandWidth
        );
        posAttr.setXYZ(
          idxBot,
          _pos.x - _norm.x * halfBandWidth,
          _pos.y - _norm.y * halfBandWidth,
          _pos.z - _norm.z * halfBandWidth
        );
        normAttr.setXYZ(idxTop, _binorm.x, _binorm.y, _binorm.z);
        normAttr.setXYZ(idxBot, _binorm.x, _binorm.y, _binorm.z);
      }
      posAttr.needsUpdate = true;
      normAttr.needsUpdate = true;

      const trailShadowX = (-scrollDir * kinetic * 26).toFixed(1);
      const trailGlowAlpha = (kinetic * 0.25).toFixed(2);

      // Keep every mounted frame strictly inside the curved filmstrip bounds (no stray end frame)
      const frameClipBound = ribbonHalfLength - 140;

      for (let i = 0; i < totalSlots; i++) {
        const entry = plateObjects[i];
        const s = i * frameStride - scrollU;
        const inRange = Math.abs(s) <= frameClipBound;
        entry.rootEl.style.display = inRange ? 'block' : 'none';
        if (!inRange) continue;

        evaluateFilmSpline(s, p, ampY, ampZ, _pos, _tan, _norm, _binorm);

        entry.obj.position.set(
          _pos.x + _binorm.x * 3,
          _pos.y + _binorm.y * 3,
          _pos.z + _binorm.z * 3
        );

        _rotMat.makeBasis(_tan, _norm, _binorm);
        _quat.setFromRotationMatrix(_rotMat);
        entry.obj.quaternion.copy(_quat);

        const distNorm = Math.min(1, Math.abs(s) / ribbonHalfLength);
        entry.rootEl.style.opacity = String(Math.max(0.24, 1 - distNorm * 0.68));
        entry.rootEl.style.boxShadow =
          kinetic > 0.03
            ? `0 0 0 1px rgba(255,255,255,0.16), ${trailShadowX}px 0 22px rgba(253, 224, 130, ${trailGlowAlpha})`
            : '0 0 0 1px rgba(255,255,255,0.16)';

        // 35% optical soft-focus blur + subtle kinetic velocity trail
        const blurPx = 3.8 + distNorm * 2.5 + kinetic * 2.0;
        entry.blurEl.style.filter = `blur(${blurPx.toFixed(1)}px) contrast(1.04) saturate(1.06)`;
      }

      renderer.render(scene, camera);
      cssRenderer.render(cssScene, camera);

      if (now - lastUiSync > 50) {
        lastUiSync = now;
        setRollProgressPct(Math.round(p * 100));
        const frameNum = Math.min(
          totalSlots,
          Math.max(1, Math.round(p * (totalSlots - 1)) + 1)
        );
        setCurrentFrameLabel(`${String(frameNum).padStart(2, '0')}A`);
      }

      if (p >= 0.992 && targetProgressRef.current >= 0.992 && !hasTriggeredEntryRef.current) {
        triggerCameraRoll(false);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      ribbonGeo.dispose();
      ribbonMat.dispose();
      filmMap.dispose();
      alphaMap.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === webglMount) {
        webglMount.removeChild(renderer.domElement);
      }
      if (cssRenderer.domElement.parentNode === cssMount) {
        cssMount.removeChild(cssRenderer.domElement);
      }
    };
  }, [rollFrames, totalSlots, prefersReducedMotion]);

  const phaseRef = useRef<LandingPhase>(phase);
  phaseRef.current = phase;

  // Keyboard scroll & Escape bypass
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerCameraRoll(true);
      } else if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowRight' ||
        e.key === 'PageDown' ||
        e.key === ' '
      ) {
        if (phaseRef.current !== 'idle') return;
        beginInitialScrollAudio();
        e.preventDefault();
        targetProgressRef.current = Math.min(1, targetProgressRef.current + 0.11);
      } else if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowLeft' ||
        e.key === 'PageUp'
      ) {
        if (phaseRef.current !== 'idle') return;
        beginInitialScrollAudio();
        e.preventDefault();
        targetProgressRef.current = Math.max(0, targetProgressRef.current - 0.11);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prefersReducedMotion]);

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (phase !== 'idle') return;
    const rawDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(rawDelta) < 0.5) return;
    beginInitialScrollAudio();
    targetProgressRef.current = Math.max(
      0,
      Math.min(1, targetProgressRef.current + rawDelta / 1650)
    );
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'idle') return;
    if ((e.target as HTMLElement).closest('button, header')) return;
    if (soundModeRef.current === 'on') {
      soundEngine.unlock();
    }
    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragStartProgressRef.current = targetProgressRef.current;
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (rect) {
      pointerXRef.current = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      pointerYRef.current = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    }
    if (!isDraggingRef.current || phase !== 'idle') return;
    const dx = dragStartXRef.current - e.clientX;
    const dy = dragStartYRef.current - e.clientY;
    const dominant = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
    if (Math.abs(dominant) > 2) {
      beginInitialScrollAudio();
    }
    targetProgressRef.current = Math.max(
      0,
      Math.min(1, dragStartProgressRef.current + dominant / 920)
    );
  };

  const handleStagePointerUp = () => {
    isDraggingRef.current = false;
  };

  const secondsPart = String(Math.floor(recFrames / 24)).padStart(2, '0');
  const framesPart = String(recFrames % 24).padStart(2, '0');
  const timecode = `01:00:${secondsPart}:${framesPart}`;
  const isRecOverlayVisible = phase === 'recording' || phase === 'fading';

  return (
    <section
      aria-label="Celluloid Folio 3D Film Roll Entrance"
      onWheel={handleStageWheel}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onMouseLeave={handleStagePointerUp}
      className={`fixed inset-0 z-50 flex flex-col justify-between bg-[#F5F5F4] text-[#171717] overflow-hidden select-none touch-none transition-opacity duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Backlit Projector Beam Halo */}
      <div
        ref={projectorGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_72%_46%_at_50%_48%,rgba(255,255,255,0.9)_0%,transparent_75%)] transition-opacity duration-150"
        style={{ opacity: 0.08 }}
      />

      {/* WebGL + Synchronized CSS3D Stage */}
      <div
        ref={stageRef}
        className="absolute inset-0 cursor-ns-resize"
      >
        <div ref={webglMountRef} className="absolute inset-0 z-0" />
        <div ref={cssMountRef} className="pointer-events-none absolute inset-0 z-10" />
      </div>

      {/* Subtle Vintage 35mm Dust & Hairline Scratches Overlay Across Film Roll */}
      <div
        ref={dustOverlayRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[15] overflow-hidden transition-opacity duration-150"
        style={{ opacity: 0.35 }}
      >
        <div className="absolute inset-0 film-scratches-layer" />
        <div className="absolute inset-0 film-dust-layer" />
      </div>

      {/* Minimal Floating Top Corner Wordmark & Sound/Skip Controls (No Theme Toggle) */}
      <header className="relative z-20 px-6 lg:px-10 pt-5 flex items-center justify-between gap-4 shrink-0">
        <div className="text-xs sm:text-sm uppercase tracking-[0.22em] font-medium whitespace-nowrap shrink-0">
          <span className="font-mono tabular-nums mr-2 text-[#BE123C]">
            {String(totalWorks).padStart(3, '0')}
          </span>
          <span>Celluloid Folio</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <MusicWaveToggle
            soundMode={soundMode}
            isPlaying={Boolean(playingWorkId || phase === 'recording')}
            onToggle={onToggleSound}
          />

          <button
            type="button"
            onClick={() => triggerCameraRoll(true)}
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-600 hover:text-[#BE123C] transition-colors whitespace-nowrap shrink-0 cursor-pointer px-1.5 py-1"
          >
            Skip
          </button>
        </div>
      </header>

      {/* Top-Left Minimal Archival Subtitle */}
      <div className="pointer-events-none relative z-20 px-6 lg:px-10 pt-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-neutral-500">
          35MM VISION3 · 1922–2027
        </p>
      </div>

      <div className="flex-1 pointer-events-none" />

      {/* Minimal Floating Bottom Scroll Progress */}
      <footer className="relative z-20 px-6 lg:px-10 pb-5 flex items-center justify-between gap-6 shrink-0">
        <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-neutral-600 tabular-nums">
          Scroll to unspool · {currentFrameLabel} / {String(totalSlots).padStart(2, '0')}A
        </span>

        <div className="flex items-center gap-3 shrink-0">
          <div className="w-28 sm:w-44 h-px bg-neutral-300 overflow-hidden">
            <div
              className="h-full bg-[#BE123C] transition-all duration-100"
              style={{ width: `${rollProgressPct}%` }}
            />
          </div>
          <span className="font-mono text-[10px] tabular-nums text-neutral-700 w-8 text-right">
            {rollProgressPct}%
          </span>
        </div>
      </footer>

      {/* Authentic 1-Second Black Camera REC Viewfinder With Heightened Dust & Scratches */}
      {isRecOverlayVisible && (
        <div
          aria-live="assertive"
          className="fixed inset-0 z-50 bg-black text-white flex flex-col justify-between p-6 sm:p-10 select-none backdrop-enter overflow-hidden"
        >
          {/* Heightened Vintage Projector Dust & Scratches Flicker Overlay */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-70">
            <div className="absolute inset-0 film-scratches-layer--viewfinder" />
            <div className="absolute inset-0 film-dust-layer--viewfinder" />
          </div>

          <div className="relative z-10 flex-1 border border-white/15 flex flex-col justify-between p-5 sm:p-8">
            <span aria-hidden="true" className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-white/75" />
            <span aria-hidden="true" className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-white/75" />
            <span aria-hidden="true" className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-white/75" />
            <span aria-hidden="true" className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-white/75" />

            <div className="flex items-center justify-between gap-4 font-mono text-xs sm:text-sm tracking-widest">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#BE123C] text-white font-semibold">
                  <span className="w-2 h-2 rounded-full bg-white" />
                  REC
                </span>
                <span className="tabular-nums text-white/90">{timecode}</span>
              </div>

              <div className="hidden sm:flex items-center gap-4 text-white/75 tabular-nums">
                <span>24.00 FPS</span>
                <span>·</span>
                <span>180.0°</span>
                <span>·</span>
                <span>50MM T1.4</span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center text-center space-y-3">
              <div className="relative w-16 h-16 flex items-center justify-center">
                <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px bg-white/40" />
                <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-white/40" />
                <span aria-hidden="true" className="w-5 h-5 border border-white/60 rounded-full" />
              </div>
              <p className="font-mono text-xs uppercase tracking-[0.28em] text-white/80">
                ROLL END · ENTERING ARCHIVE
              </p>
              <p className="font-serif italic text-lg sm:text-xl text-white/75">
                Threading {totalWorks} Archival Plates…
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 font-mono text-[11px] sm:text-xs text-white/65 tracking-wider tabular-nums">
              <span>VISION3 5219 · 500T</span>
              <span className="text-[#FB7185]">SOUND SYNC · LOCKED</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
