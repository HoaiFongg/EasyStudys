import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  buildCustomPolygonSolid,
  buildSolidAtFold,
  Camera3D,
  computeSolidMetrics,
  ensurePolygonCCW,
  normalizeDimsForDisplay,
  Point2D,
  polygonPerimeterXZ,
  polygonSignedAreaXZ,
  projectGeometryScene,
  projectPoint,
  rotateCamera,
  screenToGroundPlaneXZ,
  SolidDimensions,
  SolidKind,
  vec3,
} from '../../packages/domain/geometry3d';
import { SOLID_CATALOG } from '../../packages/domain/geometryFormulas';
import { useI18n } from '../i18nContext';
import { Button } from './ui';
import { MathText } from './MathText';
import { sound } from '../../packages/game-core/audio';
import {
  Box,
  Compass,
  Eye,
  EyeOff,
  FoldVertical,
  Hand,
  Layers,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Move3d,
  PlusCircle,
  RotateCcw,
  RotateCw,
  Ruler,
  Sparkles,
  Tag,
  Trash2,
  UnfoldVertical,
  ArrowLeft,
} from 'lucide-react';

interface Geometry3DLabProps {
  onBackToMath?: () => void;
}

type LabMode = 'explore' | 'drag-create' | 'click-build';
type SidebarTab = 'formulas' | 'proofs';

const fmtNum = (n: number) => Number(n.toFixed(2)).toString();
const snapHalf = (v: number) => Math.round(v * 2) / 2;

export const Geometry3DLab: React.FC<Geometry3DLabProps> = ({ onBackToMath }) => {
  const { language } = useI18n();
  const isEn = language === 'en';

  const [selectedKind, setSelectedKind] = useState<SolidKind>('cube');
  const spec = useMemo(
    () => SOLID_CATALOG.find((s) => s.id === selectedKind) || SOLID_CATALOG[0],
    [selectedKind]
  );

  const [dims, setDims] = useState<SolidDimensions>(spec.defaultDims);
  const [mode, setMode] = useState<LabMode>('explore');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('formulas');

  // Camera state
  const [yaw, setYaw] = useState(0.62);
  const [pitch, setPitch] = useState(0.42);
  const [zoom, setZoom] = useState(1.0);
  const [autoSpin, setAutoSpin] = useState(false);

  // Net fold animation state: 1 = closed 3D solid, 0 = unfolded 2D net
  const [fold, setFold] = useState(1);
  const [targetFold, setTargetFold] = useState(1);
  const foldRef = useRef(fold);
  foldRef.current = fold;
  const animRef = useRef<number | null>(null);

  // Visual overlays ("Vẽ nét khuất sẵn", vertex labels, height/slant, transparency, edge measurements)
  const [showHiddenLines, setShowHiddenLines] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showAux, setShowAux] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [xrayMode, setXrayMode] = useState(false);
  const [unit, setUnit] = useState<'cm' | 'dm' | 'm' | ''>('cm');
  const [draftInputs, setDraftInputs] = useState<Partial<Record<'a' | 'b' | 'h' | 'r', string>>>({});

  // Drag-create 3D state ("Kéo 1 cái là thành 1 hình 3D")
  const [dragStartScreen, setDragStartScreen] = useState<{ x: number; y: number } | null>(null);
  const [dragStartWorld, setDragStartWorld] = useState<Point2D | null>(null);
  const [isDragCreating, setIsDragCreating] = useState(false);
  const [dragHintShown, setDragHintShown] = useState(false);

  // Click-to-build custom polygon state ("Dựng hình với vài cú click")
  const [clickedVerts, setClickedVerts] = useState<Point2D[]>([]);
  const [customBuilt, setCustomBuilt] = useState<{
    poly: Point2D[];
    type: 'prism' | 'pyramid';
    height: number;
  } | null>(null);
  const [customHeight, setCustomHeight] = useState(2.8);

  // Viewport size & fullscreen state
  const svgRef = useRef<SVGSVGElement>(null);
  const [viewport, setViewport] = useState({ width: 820, height: 520 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const orbitDragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 120 && rect.height > 120) {
        setViewport({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isFullscreen]);

  // Mouse wheel zooms the 3D model ONLY while expanded to fullscreen; normal view lets page scroll freely
  useEffect(() => {
    if (!isFullscreen) return;
    const el = svgRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      setZoom((z) => Math.max(0.55, Math.min(2.4, Number((z + delta).toFixed(2)))));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
        setZoom(1);
      }
    };
    const prevOverflow = typeof document !== 'undefined' ? document.body.style.overflow : '';
    if (typeof document !== 'undefined') document.body.style.overflow = 'hidden';

    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      if (typeof document !== 'undefined') document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  // Single self-terminating animation loop strictly bounded in [0, 1]
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const cur = foldRef.current;
      const diff = targetFold - cur;
      if (Math.abs(diff) <= 0.005) {
        foldRef.current = targetFold;
        setFold(targetFold);
        animRef.current = null;
        return;
      }
      const next = Math.max(0, Math.min(1, cur + diff * Math.min(0.35, dt * 8.5)));
      foldRef.current = next;
      setFold(next);
      rafId = requestAnimationFrame(step);
      animRef.current = rafId;
    };

    if (Math.abs(targetFold - foldRef.current) > 0.005) {
      rafId = requestAnimationFrame(step);
      animRef.current = rafId;
    } else if (foldRef.current !== targetFold) {
      foldRef.current = targetFold;
      setFold(targetFold);
    }

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      animRef.current = null;
    };
  }, [targetFold]);

  // Smooth auto-spin toggle
  useEffect(() => {
    if (!autoSpin) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setYaw((y) => y + dt * 0.55);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [autoSpin]);

  const handleSelectSolid = (kind: SolidKind) => {
    sound.playClick();
    const nextSpec = SOLID_CATALOG.find((s) => s.id === kind) || SOLID_CATALOG[0];
    setSelectedKind(kind);
    setDims(nextSpec.defaultDims);
    setDraftInputs({});
    setCustomBuilt(null);
    foldRef.current = 1;
    setTargetFold(1);
    setFold(1);
    if (mode === 'click-build') setMode('explore');
  };

  const triggerFoldToggle = useCallback(() => {
    sound.playJump();
    setTargetFold((prev) => (prev > 0.5 ? 0 : 1));
  }, []);

  const triggerUnfoldDemo = useCallback(() => {
    sound.playJump();
    setTargetFold(0);
  }, []);

  const exitFullscreen = () => {
    sound.playClick();
    setIsFullscreen(false);
    setZoom(1);
  };

  const camera: Camera3D = useMemo(
    () => ({
      yaw,
      pitch,
      zoom,
      width: viewport.width,
      height: viewport.height,
    }),
    [yaw, pitch, zoom, viewport]
  );

  // Ground reference grid projected onto 3D viewport (tracks normalized display dims)
  const gridLines = useMemo(() => {
    const lines: Array<{ ax: number; ay: number; bx: number; by: number; major: boolean }> = [];
    const extent = 4;
    const { visualDims } = normalizeDimsForDisplay(selectedKind, dims);
    const baseY = customBuilt
      ? -customBuilt.height * 0.5
      : selectedKind === 'sphere'
      ? -visualDims.r
      : -(selectedKind === 'cube' ? visualDims.a : visualDims.h) * 0.5;
    const yPlane = fold < 0.25 ? 0 : baseY;

    for (let i = -extent; i <= extent; i++) {
      const p1 = projectPoint(rotateCamera(vec3(i, yPlane, -extent), yaw, pitch), camera);
      const p2 = projectPoint(rotateCamera(vec3(i, yPlane, extent), yaw, pitch), camera);
      lines.push({ ax: p1.x, ay: p1.y, bx: p2.x, by: p2.y, major: i === 0 });

      const q1 = projectPoint(rotateCamera(vec3(-extent, yPlane, i), yaw, pitch), camera);
      const q2 = projectPoint(rotateCamera(vec3(extent, yPlane, i), yaw, pitch), camera);
      lines.push({ ax: q1.x, ay: q1.y, bx: q2.x, by: q2.y, major: i === 0 });
    }
    return lines;
  }, [yaw, pitch, camera, dims, selectedKind, customBuilt, fold]);

  // Build active 3D mesh (normalized to fit viewport cleanly, labeled with exact user dimensions)
  const activeBuild = useMemo(() => {
    if (customBuilt && customBuilt.poly.length >= 3) {
      const ccw = ensurePolygonCCW(customBuilt.poly);
      const uSuffix = unit ? ` ${unit}` : '';
      return buildCustomPolygonSolid(ccw, customBuilt.type, customBuilt.height, fold, {
        heightText: `h=${fmtNum(customBuilt.height)}${uSuffix}`,
      });
    }
    return buildSolidAtFold(selectedKind, dims, fold, unit);
  }, [customBuilt, selectedKind, dims, fold, unit]);

  const scene = useMemo(() => projectGeometryScene(activeBuild, camera), [activeBuild, camera]);

  // Projected in-progress polygon clicks on the ground plane
  const clickedPreviewPts = useMemo(() => {
    if (mode !== 'click-build' || clickedVerts.length === 0) return [];
    return clickedVerts.map((pt, i) => {
      const proj = projectPoint(rotateCamera(vec3(pt.x, 0, pt.z), yaw, pitch), camera);
      return { x: proj.x, y: proj.y, label: String.fromCharCode(65 + i) };
    });
  }, [mode, clickedVerts, yaw, pitch, camera]);

  // Metrics for either custom built polygon or active solid catalog
  const customMetrics = useMemo(() => {
    if (!customBuilt || customBuilt.poly.length < 3) return null;
    const ccw = ensurePolygonCCW(customBuilt.poly);
    const baseArea = Math.abs(polygonSignedAreaXZ(ccw));
    const perim = polygonPerimeterXZ(ccw);
    const h = customBuilt.height;
    const volume = customBuilt.type === 'prism' ? baseArea * h : (baseArea * h) / 3;
    return { baseArea, perim, height: h, volume };
  }, [customBuilt]);

  const stdMetrics = useMemo(() => computeSolidMetrics(selectedKind, dims), [selectedKind, dims]);

  const getLocalSvgPoint = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getLocalSvgPoint(e);

    if (mode === 'click-build' && !customBuilt) {
      if (e.shiftKey || e.button === 2) {
        orbitDragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
        return;
      }
      const hit = screenToGroundPlaneXZ(pt.x, pt.y, camera, 0);
      if (hit) {
        const snapped = {
          x: Math.max(-3.5, Math.min(3.5, snapHalf(hit.x))),
          z: Math.max(-3.5, Math.min(3.5, snapHalf(hit.z))),
        };
        sound.playClick();
        setClickedVerts((prev) => {
          if (prev.some((v) => Math.hypot(v.x - snapped.x, v.z - snapped.z) < 0.25)) return prev;
          return prev.length < 8 ? [...prev, snapped] : prev;
        });
      }
      return;
    }

    if (mode === 'drag-create') {
      if (e.shiftKey || e.button === 2) {
        orbitDragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
        return;
      }
      const hit = screenToGroundPlaneXZ(pt.x, pt.y, camera, 0) || { x: 0, z: 0 };
      setCustomBuilt(null);
      foldRef.current = 1;
      setTargetFold(1);
      setFold(1);
      setDragStartScreen(pt);
      setDragStartWorld(hit);
      setIsDragCreating(true);
      setDragHintShown(true);
      return;
    }

    setAutoSpin(false);
    orbitDragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (orbitDragRef.current) {
      const dx = e.clientX - orbitDragRef.current.x;
      const dy = e.clientY - orbitDragRef.current.y;
      setYaw(orbitDragRef.current.yaw + dx * 0.0085);
      setPitch(Math.max(-1.42, Math.min(1.42, orbitDragRef.current.pitch + dy * 0.0085)));
      return;
    }

    if (isDragCreating && dragStartScreen) {
      const pt = getLocalSvgPoint(e);
      const hit = screenToGroundPlaneXZ(pt.x, pt.y, camera, 0);
      const dxPx = Math.abs(pt.x - dragStartScreen.x);
      const dyPx = dragStartScreen.y - pt.y;

      const spanWorld =
        hit && dragStartWorld
          ? Math.max(0.8, Math.min(4.2, Math.hypot(hit.x - dragStartWorld.x, hit.z - dragStartWorld.z) * 1.15))
          : Math.max(0.8, Math.min(4.2, 1.0 + dxPx / 65));

      const spanRounded = Math.max(0.8, snapHalf(spanWorld * 1.4));
      const heightRounded = Math.max(0.8, Math.min(4.2, Math.round((1.2 + Math.max(0, dyPx) / 55) * 2) / 2));

      setDraftInputs({});
      setDims((prev) => ({
        ...prev,
        a: Number(Math.max(1.0, Math.min(4.2, spanRounded)).toFixed(1)),
        b: Number(Math.max(1.0, Math.min(3.8, spanRounded * 0.8)).toFixed(1)),
        r: Number(Math.max(0.6, Math.min(2.4, spanRounded * 0.55)).toFixed(1)),
        h: Number((selectedKind === 'cube' ? Math.max(1.0, Math.min(4.2, spanRounded)) : heightRounded).toFixed(1)),
      }));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    if (isDragCreating) {
      sound.playCorrect();
      setIsDragCreating(false);
      setDragStartScreen(null);
      setDragStartWorld(null);
      setMode('explore');
    }
    orbitDragRef.current = null;
  };

  const handleExtrudeClickedPolygon = (kindChoice: 'prism' | 'pyramid') => {
    if (clickedVerts.length < 3) return;
    sound.playVictory();
    setCustomBuilt({
      poly: clickedVerts,
      type: kindChoice,
      height: customHeight,
    });
    foldRef.current = 1;
    setTargetFold(1);
    setFold(1);
  };

  const applyNumericDimension = (key: 'a' | 'b' | 'h' | 'r', rawValue: string) => {
    setDraftInputs((prev) => ({ ...prev, [key]: rawValue }));
    const parsed = Number.parseFloat(rawValue.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const clamped = Math.max(0.2, Math.min(1000, Number(parsed.toFixed(2))));
    setDims((prev) => ({
      ...prev,
      [key]: clamped,
      ...(selectedKind === 'cube' && key === 'a' ? { b: clamped, h: clamped } : {}),
    }));
  };

  const paramControls: Array<{ key: 'a' | 'b' | 'h' | 'r'; label: string; min: number; max: number }> = [
    { key: 'a', label: isEn ? 'Edge a' : 'Cạnh đáy a', min: 1.0, max: 12 },
    { key: 'b', label: isEn ? 'Width / Depth b' : 'Cạnh / Rộng b', min: 1.0, max: 12 },
    { key: 'h', label: isEn ? 'Height h' : 'Chiều cao h', min: 1.0, max: 12 },
    { key: 'r', label: isEn ? 'Radius R' : 'Bán kính R', min: 0.5, max: 8 },
  ];

  const faceFillColor = (role: string, light: number, front: boolean): string => {
    if (xrayMode) {
      return front ? 'rgba(99, 102, 241, 0.08)' : 'rgba(99, 102, 241, 0.03)';
    }
    const alpha = front ? 0.62 : 0.22;
    const tone = Math.round(light * 35);
    if (role === 'base') return `rgba(${16 + tone}, ${160 + Math.round(tone * 0.6)}, 129, ${alpha})`;
    if (role === 'top') return `rgba(${56 + tone}, ${189}, 248, ${alpha})`;
    return `rgba(${79 + tone}, ${70 + tone}, 229, ${alpha})`;
  };

  const areaUnitSuffix = unit ? ` ${unit}²` : '';
  const volUnitSuffix = unit ? ` ${unit}³` : '';
  const lenUnitSuffix = unit ? ` ${unit}` : '';

  const viewportPanel = (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[9999] bg-[var(--bg-surface)] text-[var(--text-primary)] flex flex-col'
          : 'xl:col-span-7 et-surface rounded-2xl overflow-hidden flex flex-col'
      }
    >
      {/* Canvas Top Action Bar */}
      <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            {
              active: showHiddenLines,
              onClick: () => setShowHiddenLines((v) => !v),
              Icon: showHiddenLines ? Eye : EyeOff,
              label: isEn ? 'Hidden lines' : 'Nét khuất',
            },
            {
              active: showLabels,
              onClick: () => setShowLabels((v) => !v),
              Icon: Tag,
              label: isEn ? 'Vertices' : 'Tên đỉnh',
            },
            {
              active: showDimensions,
              onClick: () => setShowDimensions((v) => !v),
              Icon: Ruler,
              label: isEn ? 'Dimensions' : 'Số đo trên hình',
            },
            {
              active: showAux,
              onClick: () => setShowAux((v) => !v),
              Icon: Compass,
              label: isEn ? 'Height / Slant' : 'Đường cao h',
            },
            {
              active: xrayMode,
              onClick: () => setXrayMode((v) => !v),
              Icon: Layers,
              label: isEn ? 'Wireframe' : 'Trong suốt',
            },
            {
              active: autoSpin,
              onClick: () => setAutoSpin((v) => !v),
              Icon: RotateCw,
              label: isEn ? 'Auto-spin' : 'Tự xoay',
            },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => {
                sound.playClick();
                btn.onClick();
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                btn.active
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
            >
              <btn.Icon size={12} /> {btn.label}
            </button>
          ))}
        </div>

        {/* Camera Angle Presets + Fullscreen / Minimize */}
        <div className="flex items-center gap-1 text-[11px]">
          {(
            [
              { lbl: '3D', y: 0.62, p: 0.42 },
              { lbl: isEn ? 'Front' : 'Trước', y: 0, p: 0.05 },
              { lbl: isEn ? 'Top' : 'Trên', y: 0, p: 1.4 },
            ] as const
          ).map((preset) => (
            <button
              key={preset.lbl}
              type="button"
              onClick={() => {
                sound.playClick();
                setAutoSpin(false);
                setYaw(preset.y);
                setPitch(preset.p);
                setZoom(1);
              }}
              className="px-2 py-1 rounded-md et-well hover:border-[var(--border-strong)] font-mono text-[10px] cursor-pointer"
            >
              {preset.lbl}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              if (isFullscreen) {
                exitFullscreen();
              } else {
                sound.playClick();
                setIsFullscreen(true);
              }
            }}
            title={
              isFullscreen
                ? isEn
                  ? 'Return to main screen'
                  : 'Thu nhỏ về màn hình chính'
                : isEn
                ? 'Fullscreen 3D view'
                : 'Phóng to toàn màn hình'
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border font-medium text-[11px] cursor-pointer transition-colors ml-1 ${
              isFullscreen
                ? 'bg-[var(--accent)] text-white border-[var(--accent-border)]'
                : 'et-well hover:border-[var(--accent-border)] text-[var(--text-primary)]'
            }`}
          >
            {isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
            <span>{isFullscreen ? (isEn ? 'Minimize' : 'Thu nhỏ') : (isEn ? 'Fullscreen' : 'Phóng to')}</span>
          </button>
        </div>
      </div>

      {/* Mode Guidance Ribbon */}
      {mode !== 'explore' && (
        <div className="px-4 py-2 bg-indigo-500/10 border-b border-indigo-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
          {mode === 'drag-create' ? (
            <span className="text-[var(--text-primary)] font-medium">
              {isEn
                ? 'Click and drag across the grid to size the base, drag upward to pull out the 3D height h!'
                : 'Nhấn giữ chuột và kéo 1 đường trên lưới để định đáy, kéo lên trên để dựng ngay chiều cao khối 3D!'}
              {dragHintShown && (
                <span className="ml-2 font-mono text-[var(--accent)]">
                  (a={dims.a}, b={dims.b}, h={dims.h}, R={dims.r})
                </span>
              )}
            </span>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <span className="text-[var(--text-primary)] font-medium">
                {isEn
                  ? `Click ${3 - Math.min(3, clickedVerts.length) > 0 ? 'at least 3' : clickedVerts.length} points on grid (${clickedVerts.length} placed) · Shift+drag to orbit`
                  : `Nhấp tối thiểu 3 điểm trên lưới để vẽ đáy (${clickedVerts.length} điểm) · Giữ Shift + kéo để xoay góc`}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <label className="text-[11px] font-mono flex items-center gap-1">
                  h={customHeight}
                  <input
                    type="range"
                    min={1}
                    max={4.2}
                    step={0.2}
                    value={customHeight}
                    onChange={(e) => {
                      const hVal = Number(e.target.value);
                      setCustomHeight(hVal);
                      if (customBuilt) setCustomBuilt({ ...customBuilt, height: hVal });
                    }}
                    className="w-16 accent-[var(--accent)]"
                  />
                </label>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={clickedVerts.length < 3}
                  onClick={() => handleExtrudeClickedPolygon('pyramid')}
                >
                  <PlusCircle size={13} /> {isEn ? 'Pyramid' : 'Dựng Chóp'}
                </Button>
                <Button
                  variant="blue"
                  size="sm"
                  disabled={clickedVerts.length < 3}
                  onClick={() => handleExtrudeClickedPolygon('prism')}
                >
                  <PlusCircle size={13} /> {isEn ? 'Prism' : 'Dựng Lăng trụ'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setClickedVerts([]);
                    setCustomBuilt(null);
                  }}
                >
                  <Trash2 size={13} /> {isEn ? 'Clear' : 'Xóa'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main 3D SVG Canvas */}
      <div
        className={`relative bg-gradient-to-b from-[var(--bg-surface)] to-[var(--bg-subtle)] select-none ${
          isFullscreen ? 'flex-1 min-h-0' : ''
        }`}
      >
        <svg
          ref={svgRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onContextMenu={(e) => e.preventDefault()}
          className={`w-full touch-none ${isFullscreen ? 'h-full' : 'h-[410px] sm:h-[470px]'} ${
            mode === 'explore' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
          }`}
        >
          {/* Perspective Ground Grid */}
          <g>
            {gridLines.map((ln, idx) => (
              <line
                key={idx}
                x1={ln.ax}
                y1={ln.ay}
                x2={ln.bx}
                y2={ln.by}
                stroke="currentColor"
                strokeOpacity={ln.major ? 0.22 : 0.08}
                strokeWidth={ln.major ? 1.2 : 0.8}
              />
            ))}
          </g>

          {/* Shaded Faces */}
          <g>
            {scene.polygons.map((poly) => (
              <polygon
                key={poly.id}
                points={poly.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                fill={faceFillColor(poly.fillRole, poly.lightIntensity, poly.frontFacing)}
                stroke="none"
              />
            ))}
          </g>

          {/* Hidden Dashed Edges + Visible Solid Edges */}
          <g>
            {scene.edges.map((edge, idx) => {
              if (edge.hidden && !showHiddenLines) return null;
              return (
                <line
                  key={idx}
                  x1={edge.ax}
                  y1={edge.ay}
                  x2={edge.bx}
                  y2={edge.by}
                  stroke={edge.hidden ? '#94a3b8' : 'currentColor'}
                  strokeOpacity={edge.hidden ? 0.72 : 0.92}
                  strokeWidth={edge.hidden ? 1.5 : 2.15}
                  strokeDasharray={edge.hidden ? '6 5' : undefined}
                  strokeLinecap="round"
                />
              );
            })}
          </g>

          {/* Auxiliary Lines */}
          {showAux && fold > 0.85 && (
            <g>
              {scene.auxiliaries.map((ax, idx) => {
                const color =
                  ax.style === 'height'
                    ? '#f43f5e'
                    : ax.style === 'radius'
                    ? '#0ea5e9'
                    : ax.style === 'slant'
                    ? '#f59e0b'
                    : '#a855f7';
                return (
                  <g key={idx}>
                    <line
                      x1={ax.ax}
                      y1={ax.ay}
                      x2={ax.bx}
                      y2={ax.by}
                      stroke={color}
                      strokeWidth={1.9}
                      strokeDasharray={ax.style === 'height' || ax.style === 'diagonal' ? '5 4' : undefined}
                    />
                    {ax.label && !showDimensions && (
                      <g transform={`translate(${ax.midX}, ${ax.midY})`}>
                        <circle r={9} fill="var(--bg-surface)" stroke={color} strokeWidth={1.2} />
                        <text
                          textAnchor="middle"
                          dy="3.5"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                          fill={color}
                        >
                          {ax.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Edge & Dimension Callouts directly on the 3D Shape */}
          {showDimensions && (
            <g>
              {scene.callouts.map((co, idx) => {
                const color =
                  co.style === 'height'
                    ? '#f43f5e'
                    : co.style === 'radius'
                    ? '#0ea5e9'
                    : co.style === 'slant'
                    ? '#f59e0b'
                    : 'var(--accent)';
                const boxW = Math.max(46, co.text.length * 7 + 12);
                return (
                  <g key={`${co.text}-${idx}`} transform={`translate(${co.x}, ${co.y})`}>
                    <rect
                      x={-boxW / 2}
                      y={-10}
                      width={boxW}
                      height={19}
                      rx={6}
                      fill="var(--bg-surface)"
                      fillOpacity={0.92}
                      stroke={color}
                      strokeWidth={1.2}
                    />
                    <text
                      textAnchor="middle"
                      dy="3"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                      fill={color}
                    >
                      {co.text}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Click-to-Build Base Preview Polygon */}
          {clickedPreviewPts.length > 0 && !customBuilt && (
            <g>
              {clickedPreviewPts.length >= 2 && (
                <polyline
                  points={[
                    ...clickedPreviewPts.map((p) => `${p.x},${p.y}`),
                    ...(clickedPreviewPts.length >= 3
                      ? [`${clickedPreviewPts[0].x},${clickedPreviewPts[0].y}`]
                      : []),
                  ].join(' ')}
                  fill="rgba(16, 185, 129, 0.16)"
                  stroke="#10b981"
                  strokeWidth={2.2}
                />
              )}
              {clickedPreviewPts.map((pt, idx) => (
                <g key={idx} transform={`translate(${pt.x}, ${pt.y})`}>
                  <circle r={5.5} fill="#10b981" stroke="#fff" strokeWidth={1.5} />
                  <text y={-10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#10b981">
                    {pt.label}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Vertex Labels */}
          {showLabels && (
            <g>
              {scene.labels.map((lbl, idx) => (
                <g key={`${lbl.label}-${idx}`} transform={`translate(${lbl.x}, ${lbl.y})`}>
                  <circle r={3} fill="var(--accent)" />
                  <text
                    x={6}
                    y={-5}
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                    fill="var(--text-primary)"
                    stroke="var(--bg-surface)"
                    strokeWidth={3}
                    paintOrder="stroke"
                  >
                    {lbl.label}
                  </text>
                </g>
              ))}
            </g>
          )}
        </svg>

        {/* Top-Left Legend Pill */}
        <div className="absolute top-3 left-3 pointer-events-none flex flex-wrap gap-1.5 text-[10px] font-mono">
          <span className="px-2 py-1 rounded-lg bg-[var(--bg-surface)]/85 border border-[var(--border-subtle)] backdrop-blur-sm">
            ── {isEn ? 'Visible edge' : 'Nét liền: thấy'}
          </span>
          {showHiddenLines && (
            <span className="px-2 py-1 rounded-lg bg-[var(--bg-surface)]/85 border border-[var(--border-subtle)] backdrop-blur-sm text-[var(--text-muted)]">
              - - - {isEn ? 'Hidden edge' : 'Nét đứt: khuất'}
            </span>
          )}
        </div>

        {/* Top-Right Orbit & Wheel Hint */}
        <div className="absolute top-3 right-3 pointer-events-none hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)]/85 border border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] backdrop-blur-sm">
          <Compass size={11} />
          <span>
            {isFullscreen
              ? isEn
                ? 'Drag to rotate · Wheel to zoom · Esc to minimize'
                : 'Kéo xoay 360° · Lăn chuột phóng to/thu nhỏ · Esc thu nhỏ'
              : isEn
              ? 'Drag to rotate · Expand fullscreen to wheel-zoom'
              : 'Kéo xoay 360° · Bấm Phóng to để lăn chuột'}
          </span>
        </div>
      </div>

      {/* 1-Click Unfold / Fold Control Bar */}
      <div className="px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Button variant="primary" size="md" onClick={triggerFoldToggle}>
            {targetFold > 0.5 ? (
              <>
                <UnfoldVertical size={15} /> {isEn ? 'Unfold Net (2D)' : 'Trải hình ra (1 bấm)'}
              </>
            ) : (
              <>
                <FoldVertical size={15} /> {isEn ? 'Fold into 3D' : 'Gấp hình lại (1 bấm)'}
              </>
            )}
          </Button>
          <span className="text-xs text-[var(--text-secondary)]">
            <MathText
              text={
                customBuilt
                  ? isEn
                    ? 'Custom 3D polygon net ready!'
                    : 'Đang trải/gấp hình tự dựng của bạn!'
                  : isEn
                  ? spec.unfoldNoteEn
                  : spec.unfoldNoteVi
              }
            />
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            {isEn ? 'Fold' : 'Độ gấp'}: {Math.max(0, Math.min(100, Math.round(fold * 100)))}%
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={Math.max(0, Math.min(1, fold))}
            onChange={(e) => {
              const val = Math.max(0, Math.min(1, Number(e.target.value)));
              foldRef.current = val;
              setTargetFold(val);
              setFold(val);
            }}
            aria-label="Fold ratio"
            className="w-28 sm:w-36 accent-[var(--accent)] cursor-pointer"
          />
          {isFullscreen && (
            <Button variant="ghost" size="sm" onClick={exitFullscreen}>
              <Minimize2 size={14} /> {isEn ? 'Minimize' : 'Thu nhỏ'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full max-w-[1600px] mx-auto flex flex-col gap-4 anim-fade-up pb-6">
      {/* Top Studio Header Bar */}
      <div className="et-surface rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            {onBackToMath && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onBackToMath();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg et-well text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
              >
                <ArrowLeft size={13} /> {isEn ? 'Back to Math' : 'Về môn Toán'}
              </button>
            )}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)]">
              <Box size={12} /> {isEn ? 'INTERACTIVE 3D GEOMETRY LAB' : 'PHÒNG THÍ NGHIỆM HÌNH HỌC KHÔNG GIAN 3D'}
            </span>
          </div>
          <h1 className="text-lg sm:text-2xl font-bold tracking-tight">
            {isEn
              ? 'Solid Geometry Workbench — Drag, Rotate, Hidden Lines & Unfolding Nets'
              : 'Xưởng Hình Học Không Gian Trực Quan — Kéo thành 3D · Nét khuất · Trải hình & Chứng minh công thức'}
          </h1>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl et-well shrink-0">
          {(
            [
              {
                id: 'explore' as const,
                Icon: Hand,
                label: isEn ? 'Rotate 3D' : 'Xoay cầm tay',
              },
              {
                id: 'drag-create' as const,
                Icon: Move3d,
                label: isEn ? 'Drag to Extrude 3D' : 'Kéo 1 cái thành 3D',
              },
              {
                id: 'click-build' as const,
                Icon: MousePointerClick,
                label: isEn ? 'Click Vertices to Build' : 'Chấm đỉnh dựng hình',
              },
            ] as const
          ).map(({ id, Icon, label }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setMode(id);
                  if (id === 'click-build') {
                    setAutoSpin(false);
                    foldRef.current = 1;
                    setTargetFold(1);
                    setFold(1);
                    setPitch(0.78);
                  } else if (id === 'drag-create') {
                    setAutoSpin(false);
                    setCustomBuilt(null);
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Solid Selector Strip (Clean shape names only) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {SOLID_CATALOG.map((item) => {
          const active = !customBuilt && selectedKind === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectSolid(item.id)}
              className={`shrink-0 px-3.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                active
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold shadow-sm'
                  : 'et-surface text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="text-xs font-semibold">{isEn ? item.nameEn : item.nameVi}</div>
            </button>
          );
        })}
      </div>

      {/* Main Split Workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {isFullscreen && typeof document !== 'undefined' ? (
          <>
            <div className="xl:col-span-7 et-surface rounded-2xl p-8 text-center text-xs text-[var(--text-muted)] flex flex-col items-center justify-center gap-3 min-h-[470px]">
              <span>{isEn ? '3D model is open in Fullscreen mode.' : 'Mô hình 3D đang mở ở chế độ Toàn màn hình.'}</span>
              <Button variant="primary" size="sm" onClick={exitFullscreen}>
                <Minimize2 size={14} /> {isEn ? 'Return to main screen' : 'Thu nhỏ về màn hình chính'}
              </Button>
            </div>
            {createPortal(viewportPanel, document.body)}
          </>
        ) : (
          viewportPanel
        )}

        {/* Right: Dimensions + Formulas + Derivations */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          {!customBuilt ? (
            <div className="et-surface rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-bold text-base">{isEn ? spec.nameEn : spec.nameVi}</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    <MathText text={isEn ? spec.summaryEn : spec.summaryVi} />
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="flex p-0.5 rounded-lg et-well text-[10px] font-mono">
                    {(['cm', 'dm', 'm', ''] as const).map((u) => (
                      <button
                        key={u || 'raw'}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setUnit(u);
                        }}
                        className={`px-1.5 py-0.5 rounded cursor-pointer ${
                          unit === u ? 'bg-[var(--accent)] text-white font-semibold' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {u || (isEn ? 'u' : 'đv')}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setDims(spec.defaultDims);
                      setDraftInputs({});
                    }}
                    title={isEn ? 'Reset dimensions' : 'Khôi phục kích thước mẫu'}
                    className="p-2 rounded-lg et-well hover:border-[var(--border-strong)] shrink-0 cursor-pointer"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {paramControls
                  .filter((pc) => spec.activeParams.includes(pc.key))
                  .map((pc) => {
                    const inputVal = draftInputs[pc.key] ?? String(dims[pc.key]);
                    return (
                      <div key={pc.key} className="et-well rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium">{pc.label}</span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0.2}
                              max={1000}
                              step="any"
                              value={inputVal}
                              onChange={(e) => applyNumericDimension(pc.key, e.target.value)}
                              onBlur={() => setDraftInputs((prev) => ({ ...prev, [pc.key]: undefined }))}
                              aria-label={pc.label}
                              className="et-input w-16 px-2 py-0.5 text-right font-mono text-xs font-bold text-[var(--accent)]"
                            />
                            {unit && <span className="text-[11px] font-mono text-[var(--text-muted)]">{unit}</span>}
                          </div>
                        </div>
                        <input
                          type="range"
                          min={pc.min}
                          max={Math.max(pc.max, Math.ceil(dims[pc.key]))}
                          step={0.1}
                          value={dims[pc.key]}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            setDraftInputs((prev) => ({ ...prev, [pc.key]: undefined }));
                            setDims((prev) => ({
                              ...prev,
                              [pc.key]: v,
                              ...(selectedKind === 'cube' && pc.key === 'a' ? { b: v, h: v } : {}),
                            }));
                          }}
                          className="w-full accent-[var(--accent)] cursor-pointer"
                        />
                      </div>
                    );
                  })}
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                {isEn
                  ? 'Type any dimension above to redraw the 3D shape proportionally with live labels.'
                  : 'Nhập số trực tiếp hoặc kéo thanh trượt — hình 3D tự vẽ đúng tỉ lệ và gắn ký hiệu số đo lên các cạnh.'}
              </p>
            </div>
          ) : (
            <div className="et-surface rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base">
                  {customBuilt.type === 'prism'
                    ? isEn
                      ? `Custom ${customBuilt.poly.length}-gon Prism`
                      : `Lăng trụ tự dựng (${customBuilt.poly.length} cạnh)`
                    : isEn
                    ? `Custom ${customBuilt.poly.length}-gon Pyramid`
                    : `Hình chóp tự dựng (${customBuilt.poly.length} cạnh)`}
                </h2>
                <Button variant="ghost" size="sm" onClick={() => setCustomBuilt(null)}>
                  {isEn ? 'Return to Library' : 'Về mẫu chuẩn'}
                </Button>
              </div>
              {customMetrics && (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="et-well rounded-xl p-3">
                    <div className="text-[var(--text-muted)]">{isEn ? 'Base Area' : 'Diện tích đáy S'}</div>
                    <div className="font-mono font-bold text-sm text-[var(--accent)]">
                      {fmtNum(customMetrics.baseArea)}
                      {areaUnitSuffix}
                    </div>
                  </div>
                  <div className="et-well rounded-xl p-3">
                    <div className="text-[var(--text-muted)]">{isEn ? 'Base Perimeter' : 'Chu vi đáy C'}</div>
                    <div className="font-mono font-bold text-sm">
                      {fmtNum(customMetrics.perim)}
                      {lenUnitSuffix}
                    </div>
                  </div>
                  <div className="et-well rounded-xl p-3">
                    <div className="text-[var(--text-muted)]">{isEn ? 'Height h' : 'Chiều cao h'}</div>
                    <div className="font-mono font-bold text-sm">
                      {fmtNum(customMetrics.height)}
                      {lenUnitSuffix}
                    </div>
                  </div>
                  <div className="et-well rounded-xl p-3">
                    <div className="text-[var(--text-muted)]">{isEn ? 'Volume V' : 'Thể tích V'}</div>
                    <div className="font-mono font-bold text-sm text-sky-500">
                      {fmtNum(customMetrics.volume)}
                      {volUnitSuffix}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Formulas vs Step-by-Step Proofs Tabs */}
          <div className="et-surface rounded-2xl overflow-hidden flex flex-col">
            <div className="flex border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1.5 gap-1.5">
              {(
                [
                  {
                    id: 'formulas' as const,
                    label: isEn ? 'Formulas & Live Results' : 'Công thức & Tính toán',
                  },
                  {
                    id: 'proofs' as const,
                    label: isEn ? 'How Formulas Are Derived' : 'Làm sao có công thức đó?',
                  },
                ] as const
              ).map((tItem) => (
                <button
                  key={tItem.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSidebarTab(tItem.id);
                  }}
                  className={`flex-1 py-2 px-3 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                    sidebarTab === tItem.id
                      ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-sm border border-[var(--accent-border)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tItem.label}
                </button>
              ))}
            </div>

            <div className="p-4 sm:p-5 space-y-3">
              {sidebarTab === 'formulas' ? (
                <>
                  {(
                    [
                      {
                        key: 'lateral',
                        entry: spec.formulas.lateral,
                        val: `${spec.formulas.lateral.evaluate(dims)}${areaUnitSuffix}`,
                        badge: 'S_xq',
                      },
                      {
                        key: 'total',
                        entry: spec.formulas.total,
                        val: `${spec.formulas.total.evaluate(dims)}${areaUnitSuffix}`,
                        badge: 'S_tp',
                      },
                      {
                        key: 'volume',
                        entry: spec.formulas.volume,
                        val: `${spec.formulas.volume.evaluate(dims)}${volUnitSuffix}`,
                        badge: 'V',
                      },
                    ] as const
                  ).map(({ key, entry, val, badge }) => (
                    <div key={key} className="et-well rounded-xl p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-secondary)]">
                          {isEn ? entry.labelEn : entry.labelVi}
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] font-bold">
                          ≈ {val}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-[var(--text-primary)]">
                        <MathText text={entry.formulaTex} />
                      </div>
                      <div className="text-[10px] font-mono text-[var(--text-muted)]">
                        {badge} {isEn ? 'live computed from entered dimensions' : 'tính tự động theo kích thước đã nhập'}
                      </div>
                    </div>
                  ))}
                  {stdMetrics.slantHeight !== undefined && (
                    <div className="text-xs text-[var(--text-muted)] font-mono px-1">
                      {isEn ? 'Slant apothem / generator' : 'Trung đoạn / Đường sinh'}:{' '}
                      <strong className="text-amber-500">
                        {fmtNum(stdMetrics.slantHeight)}
                        {lenUnitSuffix}
                      </strong>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  {spec.derivations.map((step, idx) => (
                    <div key={idx} className="et-well rounded-xl p-3.5 space-y-2 border border-[var(--border-subtle)]">
                      <div className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                          <MathText text={isEn ? step.titleEn : step.titleVi} />
                        </div>
                      </div>
                      <div className="text-xs leading-relaxed text-[var(--text-secondary)] pl-7">
                        <MathText text={isEn ? step.explanationEn : step.explanationVi} />
                      </div>
                      {step.recommendUnfold && (
                        <div className="pl-7 pt-1">
                          <Button variant="ghost" size="sm" onClick={triggerUnfoldDemo}>
                            <Sparkles size={12} className="text-amber-500" />
                            <span>{isEn ? 'Unfold 3D model to prove this' : 'Bấm trải hình kiểm chứng công thức'}</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
