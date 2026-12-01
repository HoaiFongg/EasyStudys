export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Point2D {
  x: number;
  z: number;
}

export type SolidKind =
  | 'cube'
  | 'box'
  | 'tri-prism'
  | 'square-pyramid'
  | 'tri-pyramid'
  | 'cylinder'
  | 'cone'
  | 'sphere';

export interface SolidDimensions {
  a: number;
  b: number;
  h: number;
  r: number;
}

export interface MeshFace {
  id: string;
  vertices: Vec3[];
  fillRole: 'base' | 'top' | 'lateral' | 'section';
  smoothGroup?: string;
}

export interface AuxiliarySegment3D {
  a: Vec3;
  b: Vec3;
  label?: string;
  style: 'height' | 'slant' | 'diagonal' | 'radius';
}

export interface VertexLabel3D {
  label: string;
  pos: Vec3;
}

export interface EdgeCallout3D {
  a: Vec3;
  b: Vec3;
  text: string;
  style: AuxiliarySegment3D['style'] | 'edge';
}

export interface SolidGeometryBuild {
  faces: MeshFace[];
  vertexLabels: VertexLabel3D[];
  auxiliaries: AuxiliarySegment3D[];
  callouts?: EdgeCallout3D[];
  centroid: Vec3;
  closedAtFold: boolean;
  isCurved?: boolean;
}

export interface Camera3D {
  yaw: number;
  pitch: number;
  zoom: number;
  width: number;
  height: number;
}

export interface ProjectedPolygon {
  id: string;
  points: Array<{ x: number; y: number }>;
  fillRole: MeshFace['fillRole'];
  depth: number;
  frontFacing: boolean;
  lightIntensity: number;
}

export interface ProjectedEdge {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  depth: number;
  hidden: boolean;
  kind: 'structural' | 'silhouette';
}

export interface ProjectedAuxiliary {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  midX: number;
  midY: number;
  label?: string;
  style: AuxiliarySegment3D['style'];
}

export interface ProjectedLabel {
  label: string;
  x: number;
  y: number;
  depth: number;
}

export interface ProjectedCallout {
  x: number;
  y: number;
  text: string;
  style: EdgeCallout3D['style'];
}

export interface ProjectedScene3D {
  polygons: ProjectedPolygon[];
  edges: ProjectedEdge[];
  auxiliaries: ProjectedAuxiliary[];
  labels: ProjectedLabel[];
  callouts: ProjectedCallout[];
}

export const vec3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
export const add3 = (p: Vec3, q: Vec3): Vec3 => ({ x: p.x + q.x, y: p.y + q.y, z: p.z + q.z });
export const sub3 = (p: Vec3, q: Vec3): Vec3 => ({ x: p.x - q.x, y: p.y - q.y, z: p.z - q.z });
export const scale3 = (p: Vec3, s: number): Vec3 => ({ x: p.x * s, y: p.y * s, z: p.z * s });
export const dot3 = (p: Vec3, q: Vec3): number => p.x * q.x + p.y * q.y + p.z * q.z;
export const cross3 = (p: Vec3, q: Vec3): Vec3 => ({
  x: p.y * q.z - p.z * q.y,
  y: p.z * q.x - p.x * q.z,
  z: p.x * q.y - p.y * q.x,
});
export const norm3 = (p: Vec3): number => Math.hypot(p.x, p.y, p.z);
export const normalize3 = (p: Vec3): Vec3 => {
  const n = norm3(p);
  return n > 1e-9 ? scale3(p, 1 / n) : vec3(0, 1, 0);
};

/** Exact Rodrigues axis-angle rotation of point `p` around ray `(origin, axis)`. */
export function rotatePointAroundAxis(p: Vec3, origin: Vec3, axis: Vec3, angleRad: number): Vec3 {
  const u = normalize3(axis);
  const v = sub3(p, origin);
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const uxv = cross3(u, v);
  const udotv = dot3(u, v);
  const rot = add3(
    add3(scale3(v, c), scale3(uxv, s)),
    scale3(u, udotv * (1 - c))
  );
  return add3(origin, rot);
}

/** Orbit camera transform: rotates world point into camera coordinates (+Y up, +Z toward viewer). */
export function rotateCamera(p: Vec3, yaw: number, pitch: number): Vec3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x1 = p.x * cy + p.z * sy;
  const z1 = -p.x * sy + p.z * cy;
  const y1 = p.y;

  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const y2 = y1 * cp - z1 * sp;
  const z2 = y1 * sp + z1 * cp;
  return { x: x1, y: y2, z: z2 };
}

/** Inverse orbit rotation from camera space back to world coordinates. */
export function inverseRotateCamera(pCam: Vec3, yaw: number, pitch: number): Vec3 {
  const cp = Math.cos(-pitch);
  const sp = Math.sin(-pitch);
  const y1 = pCam.y * cp - pCam.z * sp;
  const z1 = pCam.y * sp + pCam.z * cp;
  const x1 = pCam.x;

  const cy = Math.cos(-yaw);
  const sy = Math.sin(-yaw);
  return {
    x: x1 * cy + z1 * sy,
    y: y1,
    z: -x1 * sy + z1 * cy,
  };
}

/** Raycast a screen point (mx, my) onto horizontal world plane y = planeY. */
export function screenToGroundPlaneXZ(
  mx: number,
  my: number,
  camera: Camera3D,
  planeY = 0,
  camDist = 15
): Point2D | null {
  const baseUnit = Math.min(camera.width, camera.height) * 0.145 * camera.zoom;
  if (baseUnit <= 1e-6) return null;
  const kX = (mx - camera.width * 0.5) / (camDist * baseUnit);
  const kY = -(my - camera.height * 0.52) / (camDist * baseUnit);

  const originWorld = inverseRotateCamera(vec3(0, 0, camDist), camera.yaw, camera.pitch);
  const dirWorld = inverseRotateCamera(vec3(kX, kY, -1), camera.yaw, camera.pitch);
  if (Math.abs(dirWorld.y) < 1e-4) return null;

  const tHit = (planeY - originWorld.y) / dirWorld.y;
  if (tHit <= 0.1) return null;
  return {
    x: originWorld.x + tHit * dirWorld.x,
    z: originWorld.z + tHit * dirWorld.z,
  };
}

/** Perspective projection from camera space to SVG pixel space. */
export function projectPoint(
  pCam: Vec3,
  camera: Camera3D,
  camDist = 15
): { x: number; y: number; depth: number; scale: number } {
  const baseUnit = Math.min(camera.width, camera.height) * 0.145 * camera.zoom;
  const dist = Math.max(1.2, camDist - pCam.z);
  const persp = (camDist * baseUnit) / dist;
  return {
    x: camera.width * 0.5 + pCam.x * persp,
    y: camera.height * 0.52 - pCam.y * persp,
    depth: pCam.z,
    scale: persp,
  };
}

/** Rotate a 2D vector (x, z) CCW when viewed from +Y looking down (note +Z goes down on XZ screen). */
function perpOutwardXZ(edgeDirXZ: Point2D): Point2D {
  const len = Math.hypot(edgeDirXZ.x, edgeDirXZ.z) || 1;
  // For CCW polygon in right-handed (X right, Y up, Z toward viewer),
  // edge e = (ex, 0, ez) has downward normal n_y = (0, -1, 0), so cross(e, (0,1,0)) = (-ez, 0, ex) points outward!
  return { x: -edgeDirXZ.z / len, z: edgeDirXZ.x / len };
}

/** Signed shoelace area of polygon in XZ plane (>0 means CCW when viewed from +Y). */
export function polygonSignedAreaXZ(poly: Point2D[]): number {
  if (poly.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    // Viewed from +Y (X right, Z down), CCW traversal gives positive (a.z*b.x - a.x*b.z)
    sum += a.z * b.x - a.x * b.z;
  }
  return sum * 0.5;
}

/** Ensure polygon vertices are ordered CCW when viewed from +Y so bottom face normal points -Y and side folds fold +Y. */
export function ensurePolygonCCW(poly: Point2D[]): Point2D[] {
  if (poly.length < 3) return poly;
  return polygonSignedAreaXZ(poly) >= 0 ? [...poly] : [...poly].reverse();
}

export function polygonPerimeterXZ(poly: Point2D[]): number {
  if (poly.length < 2) return 0;
  let p = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    p += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return p;
}

interface HingedRectSpec {
  id: string;
  p0: Point2D;
  p1: Point2D;
  outLen: number;
  fillRole: MeshFace['fillRole'];
  foldAngle: number;
}

function buildFlatRectOnEdge(p0: Point2D, p1: Point2D, outLen: number): Vec3[] {
  const dir = { x: p1.x - p0.x, z: p1.z - p0.z };
  const out = perpOutwardXZ(dir);
  const q1 = vec3(p1.x + out.x * outLen, 0, p1.z + out.z * outLen);
  const q0 = vec3(p0.x + out.x * outLen, 0, p0.z + out.z * outLen);
  // Outward winding when folded up: p0 -> p1 -> q1 -> q0 gives outward normal after -90 deg fold around (p0->p1)
  return [vec3(p0.x, 0, p0.z), vec3(p1.x, 0, p1.z), q1, q0];
}

function foldVertices(verts: Vec3[], p0: Vec3, p1: Vec3, angle: number): Vec3[] {
  const axis = sub3(p1, p0);
  return verts.map((v) => rotatePointAroundAxis(v, p0, axis, angle));
}

function centerFacesAndCollectCentroid(faces: MeshFace[]): Vec3 {
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const f of faces) {
    for (const v of f.vertices) {
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
      if (v.z < minZ) minZ = v.z;
      if (v.z > maxZ) maxZ = v.z;
    }
  }
  return vec3((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
}

function shiftBuildToOrigin(build: SolidGeometryBuild): SolidGeometryBuild {
  const c = centerFacesAndCollectCentroid(build.faces);
  const shift = (p: Vec3) => sub3(p, c);
  return {
    ...build,
    faces: build.faces.map((f) => ({ ...f, vertices: f.vertices.map(shift) })),
    vertexLabels: build.vertexLabels.map((l) => ({ ...l, pos: shift(l.pos) })),
    auxiliaries: build.auxiliaries.map((ax) => ({ ...ax, a: shift(ax.a), b: shift(ax.b) })),
    callouts: (build.callouts || []).map((co) => ({ ...co, a: shift(co.a), b: shift(co.b) })),
    centroid: vec3(0, 0, 0),
  };
}

const fmtDim = (n: number) => Number(n.toFixed(2)).toString();

/**
 * Uniformly normalize arbitrary positive user dimensions (e.g. a=15, b=8, h=10)
 * so the 3D shape fits comfortably inside the viewport while preserving exact aspect ratios.
 */
export function normalizeDimsForDisplay(
  kind: SolidKind,
  dims: SolidDimensions
): { visualDims: SolidDimensions; scaleFactor: number } {
  const safe = {
    a: Math.max(0.2, dims.a),
    b: Math.max(0.2, dims.b),
    h: Math.max(0.2, dims.h),
    r: Math.max(0.2, dims.r),
  };

  let maxActive: number;
  switch (kind) {
    case 'cube':
      maxActive = safe.a;
      break;
    case 'box':
    case 'tri-prism':
      maxActive = Math.max(safe.a, safe.b, safe.h);
      break;
    case 'square-pyramid':
    case 'tri-pyramid':
      maxActive = Math.max(safe.a, safe.h);
      break;
    case 'cylinder':
    case 'cone':
      maxActive = Math.max(safe.r * 2, safe.h);
      break;
    case 'sphere':
      maxActive = safe.r * 2;
      break;
  }

  const scaleFactor = maxActive >= 1.4 && maxActive <= 4.2 ? 1 : 3.1 / Math.max(0.2, maxActive);
  return {
    scaleFactor,
    visualDims: {
      a: safe.a * scaleFactor,
      b: safe.b * scaleFactor,
      h: safe.h * scaleFactor,
      r: safe.r * scaleFactor,
    },
  };
}

/** Build a custom polygon prism or pyramid from 2D ground points at fold in [0, 1]. */
export function buildCustomPolygonSolid(
  rawPoly: Point2D[],
  customType: 'prism' | 'pyramid',
  height: number,
  fold = 1,
  calloutMeta?: { baseEdgeText?: string; heightText?: string; slantText?: string }
): SolidGeometryBuild {
  const t = Math.max(0, Math.min(1, fold));
  const poly = ensurePolygonCCW(rawPoly);
  const h = Math.max(0.4, height);
  const n = poly.length;

  // Center raw polygon around XZ origin
  const cx = poly.reduce((s, p) => s + p.x, 0) / Math.max(1, n);
  const cz = poly.reduce((s, p) => s + p.z, 0) / Math.max(1, n);
  const centered = poly.map((p) => ({ x: p.x - cx, z: p.z - cz }));

  // Base face: clockwise viewed from +Y => normal points -Y (outward bottom)
  const baseVerts = [...centered].reverse().map((p) => vec3(p.x, 0, p.z));
  const faces: MeshFace[] = [{ id: 'base', vertices: baseVerts, fillRole: 'base' }];
  const vertexLabels: VertexLabel3D[] = centered.map((p, i) => ({
    label: String.fromCharCode(65 + (i % 26)),
    pos: vec3(p.x, 0, p.z),
  }));
  const auxiliaries: AuxiliarySegment3D[] = [];
  const callouts: EdgeCallout3D[] = [];
  if (centered.length >= 2 && calloutMeta?.baseEdgeText) {
    callouts.push({
      a: vec3(centered[0].x, 0, centered[0].z),
      b: vec3(centered[1].x, 0, centered[1].z),
      text: calloutMeta.baseEdgeText,
      style: 'edge',
    });
  }

  if (customType === 'prism') {
    for (let i = 0; i < n; i++) {
      const p0 = centered[i];
      const p1 = centered[(i + 1) % n];
      const flat = buildFlatRectOnEdge(p0, p1, h);
      const folded = foldVertices(flat, vec3(p0.x, 0, p0.z), vec3(p1.x, 0, p1.z), -t * (Math.PI / 2));
      faces.push({ id: `side-${i}`, vertices: folded, fillRole: 'lateral' });

      // Attach top lid onto edge 0 (p0 -> p1)
      if (i === 0) {
        const edge0Origin = vec3(p0.x, 0, p0.z);
        const edge0End = vec3(p1.x, 0, p1.z);
        const out0 = perpOutwardXZ({ x: p1.x - p0.x, z: p1.z - p0.z });
        const flapOrigin = vec3(p0.x + out0.x * h, 0, p0.z + out0.z * h);
        const flapEnd = vec3(p1.x + out0.x * h, 0, p1.z + out0.z * h);
        // Reflect base across edge0 into outward side, then displace by out0 * h
        // Exact geometric fold: place top polygon flat attached to (q0 -> q1), which is reflected across edge0 midpoint
        const topFlatVerts = centered.map((pt) => {
          // Reflect across edge (p0 -> p1) then shift along out0 by h? Wait: folding p0->p1 by -90 leaves q0->q1 at y=h.
          // Mirroring across line (p0 -> p1) maps inward polygon to outward flap!
          const ex = p1.x - p0.x;
          const ez = p1.z - p0.z;
          const elen2 = ex * ex + ez * ez || 1;
          const dx = pt.x - p0.x;
          const dz = pt.z - p0.z;
          const proj = (dx * ex + dz * ez) / elen2;
          const px = p0.x + proj * ex;
          const pz = p0.z + proj * ez;
          const rx = 2 * px - pt.x + out0.x * h;
          const rz = 2 * pz - pt.z + out0.z * h;
          return vec3(rx, 0, rz);
        });
        // Mirroring across edge0 gives CW in flat XZ; two -90 deg folds around edge0-parallel axis orient it +Y outward
        const step1 = foldVertices(topFlatVerts, flapOrigin, flapEnd, -t * (Math.PI / 2));
        const step2 = foldVertices(step1, edge0Origin, edge0End, -t * (Math.PI / 2));
        faces.push({ id: 'top', vertices: step2, fillRole: 'top' });
      }

      if (t > 0.95) {
        vertexLabels.push({
          label: `${String.fromCharCode(65 + (i % 26))}'`,
          pos: vec3(p0.x, h, p0.z),
        });
      }
    }
    if (t > 0.95) {
      auxiliaries.push({ a: vec3(centered[0].x, 0, centered[0].z), b: vec3(centered[0].x, h, centered[0].z), label: 'h', style: 'height' });
      if (calloutMeta?.heightText) {
        callouts.push({
          a: vec3(centered[1 % n].x, 0, centered[1 % n].z),
          b: vec3(centered[1 % n].x, h, centered[1 % n].z),
          text: calloutMeta.heightText,
          style: 'height',
        });
      }
    }
  } else {
    // Custom Pyramid with apex above centroid (0, h, 0)
    const apex3D = vec3(0, h, 0);
    for (let i = 0; i < n; i++) {
      const p0 = centered[i];
      const p1 = centered[(i + 1) % n];
      const v0 = vec3(p0.x, 0, p0.z);
      const v1 = vec3(p1.x, 0, p1.z);
      const edgeMid = vec3((p0.x + p1.x) * 0.5, 0, (p0.z + p1.z) * 0.5);
      const slantVec = sub3(apex3D, edgeMid);
      const slantLen = norm3(slantVec);
      const out = perpOutwardXZ({ x: p1.x - p0.x, z: p1.z - p0.z });
      // Project apex onto edge (p0 -> p1) in XZ to get exact oblique net triangle apex!
      const ex = p1.x - p0.x;
      const ez = p1.z - p0.z;
      const eLen = Math.hypot(ex, ez) || 1;
      const ux = ex / eLen;
      const uz = ez / eLen;
      const along = (apex3D.x - p0.x) * ux + (apex3D.z - p0.z) * uz;
      const perpToEdge3D = sub3(apex3D, vec3(p0.x + along * ux, 0, p0.z + along * uz));
      const radius3D = norm3(perpToEdge3D);
      const flatApex = vec3(
        p0.x + along * ux + out.x * radius3D,
        0,
        p0.z + along * uz + out.z * radius3D
      );
      // Dihedral angle between outward flat direction and perpToEdge3D vector!
      const flatOutDir = vec3(out.x, 0, out.z);
      const targetDir = normalize3(perpToEdge3D);
      const cosPhi = Math.max(-1, Math.min(1, dot3(flatOutDir, targetDir)));
      const phi = Math.acos(cosPhi);
      // Flat face lies outside; folding up around (p0->p1) uses negative angle `-t * phi`!
      const triVerts = [v0, v1, flatApex];
      const foldedTri = foldVertices(triVerts, v0, v1, -t * phi);
      faces.push({ id: `lat-${i}`, vertices: foldedTri, fillRole: 'lateral' });

      if (i === 0 && t > 0.95) {
        auxiliaries.push({ a: edgeMid, b: apex3D, label: 'd', style: 'slant' });
        if (calloutMeta?.slantText) {
          callouts.push({ a: edgeMid, b: apex3D, text: calloutMeta.slantText, style: 'slant' });
        }
      }
      void slantLen;
    }
    if (t > 0.9) {
      vertexLabels.push({ label: 'S', pos: apex3D });
      vertexLabels.push({ label: 'O', pos: vec3(0, 0, 0) });
      auxiliaries.push({ a: vec3(0, 0, 0), b: apex3D, label: 'h', style: 'height' });
      if (calloutMeta?.heightText) {
        callouts.push({ a: vec3(0, 0, 0), b: apex3D, text: calloutMeta.heightText, style: 'height' });
      }
    }
  }

  return shiftBuildToOrigin({
    faces,
    vertexLabels,
    auxiliaries,
    callouts,
    centroid: vec3(0, 0, 0),
    closedAtFold: t >= 0.95,
  });
}

function buildBoxLikeSolid(
  a: number,
  b: number,
  h: number,
  fold: number,
  isCube: boolean,
  labelDims?: SolidDimensions,
  unit = ''
): SolidGeometryBuild {
  const t = Math.max(0, Math.min(1, fold));
  const hx = a * 0.5;
  const hz = b * 0.5;
  // Base corners CCW from +Y looking down: A(-hx, +hz) -> B(+hx, +hz) -> C(+hx, -hz) -> D(-hx, -hz)
  const A2 = { x: -hx, z: hz };
  const B2 = { x: hx, z: hz };
  const C2 = { x: hx, z: -hz };
  const D2 = { x: -hx, z: -hz };

  const A = vec3(A2.x, 0, A2.z);
  const B = vec3(B2.x, 0, B2.z);
  const C = vec3(C2.x, 0, C2.z);
  const D = vec3(D2.x, 0, D2.z);

  const faces: MeshFace[] = [
    { id: 'base', vertices: [D, C, B, A], fillRole: 'base' },
  ];

  const wallSpecs: HingedRectSpec[] = [
    { id: 'front', p0: A2, p1: B2, outLen: h, fillRole: 'lateral', foldAngle: -t * (Math.PI / 2) },
    { id: 'right', p0: B2, p1: C2, outLen: h, fillRole: 'lateral', foldAngle: -t * (Math.PI / 2) },
    { id: 'back', p0: C2, p1: D2, outLen: h, fillRole: 'lateral', foldAngle: -t * (Math.PI / 2) },
    { id: 'left', p0: D2, p1: A2, outLen: h, fillRole: 'lateral', foldAngle: -t * (Math.PI / 2) },
  ];

  for (const w of wallSpecs) {
    const flat = buildFlatRectOnEdge(w.p0, w.p1, w.outLen);
    faces.push({
      id: w.id,
      vertices: foldVertices(flat, vec3(w.p0.x, 0, w.p0.z), vec3(w.p1.x, 0, w.p1.z), w.foldAngle),
      fillRole: w.fillRole,
    });
  }

  // Top face hinged to back wall outer edge (C -> D shifted outward to z = -hz - h)
  const topOrigin = vec3(-hx, 0, -hz - h);
  const topEnd = vec3(hx, 0, -hz - h);
  const topFlat = [
    vec3(-hx, 0, -hz - h),
    vec3(-hx, 0, -hz - h - b),
    vec3(hx, 0, -hz - h - b),
    vec3(hx, 0, -hz - h),
  ];
  const topAfterWallFold = foldVertices(topFlat, topEnd, topOrigin, -t * (Math.PI / 2));
  const topFinal = foldVertices(topAfterWallFold, C, D, -t * (Math.PI / 2));
  faces.push({ id: 'top', vertices: topFinal, fillRole: 'top' });

  const labels: VertexLabel3D[] = [
    { label: 'A', pos: A },
    { label: 'B', pos: B },
    { label: 'C', pos: C },
    { label: 'D', pos: D },
  ];
  const auxiliaries: AuxiliarySegment3D[] = [];
  const uSuffix = unit ? ` ${unit}` : '';
  const da = fmtDim(labelDims?.a ?? a);
  const db = fmtDim(labelDims?.b ?? b);
  const dh = fmtDim(labelDims?.h ?? h);
  const callouts: EdgeCallout3D[] = [
    { a: A, b: B, text: `a=${da}${uSuffix}`, style: 'edge' },
  ];
  if (!isCube) {
    callouts.push({ a: B, b: C, text: `b=${db}${uSuffix}`, style: 'edge' });
  }

  if (t > 0.95) {
    labels.push(
      { label: "A'", pos: vec3(-hx, h, hz) },
      { label: "B'", pos: vec3(hx, h, hz) },
      { label: "C'", pos: vec3(hx, h, -hz) },
      { label: "D'", pos: vec3(-hx, h, -hz) }
    );
    auxiliaries.push(
      { a: A, b: vec3(hx, h, -hz), label: isCube ? 'a√3' : 'd', style: 'diagonal' },
      { a: vec3(0, 0, 0), b: vec3(0, h, 0), label: 'h', style: 'height' }
    );
    callouts.push({
      a: B,
      b: vec3(hx, h, hz),
      text: `${isCube ? 'a' : 'h'}=${isCube ? da : dh}${uSuffix}`,
      style: 'height',
    });
  }

  return shiftBuildToOrigin({
    faces,
    vertexLabels: labels,
    auxiliaries,
    callouts,
    centroid: vec3(0, 0, 0),
    closedAtFold: t >= 0.95,
  });
}

function buildCylinderSolid(
  R: number,
  h: number,
  fold: number,
  labelR?: number,
  labelH?: number,
  unit = ''
): SolidGeometryBuild {
  const t = Math.max(0, Math.min(1, fold));
  const N = 24;
  const faces: MeshFace[] = [];
  const halfH = h * 0.5;
  const maxTheta = Math.PI * t;
  const uprightRot = -t * (Math.PI / 2); // tilts horizontal Z-cylinder into upright +Y cylinder

  const toUpright = (p: Vec3): Vec3 => {
    // Shift cylinder center along Y by -R * t while standing up so centroid stays balanced
    const rotated = rotatePointAroundAxis(p, vec3(0, 0, 0), vec3(1, 0, 0), uprightRot);
    return rotated;
  };

  for (let i = 0; i < N; i++) {
    const s0 = -1 + (2 * i) / N;
    const s1 = -1 + (2 * (i + 1)) / N;

    const arcPt = (s: number, zVal: number): Vec3 => {
      if (t < 1e-4) {
        return vec3(s * Math.PI * R, 0, zVal);
      }
      const alpha = s * maxTheta;
      const rEff = R / t;
      return vec3(rEff * Math.sin(alpha), rEff * (1 - Math.cos(alpha)), zVal);
    };

    const p00 = toUpright(arcPt(s0, -halfH));
    const p10 = toUpright(arcPt(s1, -halfH));
    const p11 = toUpright(arcPt(s1, halfH));
    const p01 = toUpright(arcPt(s0, halfH));
    // Winding: (p00 -> p10 -> p11 -> p01) gives outward radial normal!
    faces.push({
      id: `cyl-lat-${i}`,
      vertices: [p00, p10, p11, p01],
      fillRole: 'lateral',
      smoothGroup: 'cyl',
    });
  }

  // Bottom & Top circular caps (hinged at middle point (0, 0, +-halfH), vertices aligned with rim s0..s1!)
  const capRadius = R;
  const topCapFlat: Vec3[] = [];
  const botCapFlat: Vec3[] = [];
  for (let i = 0; i < N; i++) {
    const s = -1 + (2 * i) / N;
    const ang = s * Math.PI;
    // Top cap hinged along z = -halfH, center at (0, 0, -halfH - R), folds UP (+Y) with +t*PI/2 around +X
    topCapFlat.push(
      vec3(capRadius * Math.sin(ang), 0, -halfH - capRadius + capRadius * Math.cos(ang))
    );
    // Bottom cap hinged along z = +halfH, center at (0, 0, +halfH + R), folds UP (+Y) with -t*PI/2 around +X
    botCapFlat.push(
      vec3(capRadius * Math.sin(ang), 0, halfH + capRadius - capRadius * Math.cos(ang))
    );
  }

  const topCapHinged = foldVertices(topCapFlat, vec3(0, 0, -halfH), vec3(1, 0, -halfH), t * (Math.PI / 2)).map(toUpright);
  const botCapHinged = foldVertices(botCapFlat, vec3(0, 0, halfH), vec3(1, 0, halfH), -t * (Math.PI / 2)).map(toUpright);

  faces.push({ id: 'cyl-top', vertices: [...topCapHinged].reverse(), fillRole: 'top' });
  faces.push({ id: 'cyl-base', vertices: botCapHinged, fillRole: 'base' });

  const labels: VertexLabel3D[] = [];
  const auxiliaries: AuxiliarySegment3D[] = [];
  const callouts: EdgeCallout3D[] = [];
  const uSuffix = unit ? ` ${unit}` : '';
  if (t > 0.95) {
    const oBot = toUpright(vec3(0, R, halfH));
    const oTop = toUpright(vec3(0, R, -halfH));
    const edgePt = toUpright(vec3(R, R, halfH));
    labels.push({ label: 'O', pos: oBot }, { label: "O'", pos: oTop }, { label: 'A', pos: edgePt });
    auxiliaries.push(
      { a: oBot, b: oTop, label: 'h', style: 'height' },
      { a: oBot, b: edgePt, label: 'R', style: 'radius' }
    );
    callouts.push(
      { a: oBot, b: oTop, text: `h=${fmtDim(labelH ?? h)}${uSuffix}`, style: 'height' },
      { a: oBot, b: edgePt, text: `R=${fmtDim(labelR ?? R)}${uSuffix}`, style: 'radius' }
    );
  }

  return shiftBuildToOrigin({
    faces,
    vertexLabels: labels,
    auxiliaries,
    callouts,
    centroid: vec3(0, 0, 0),
    closedAtFold: t >= 0.95,
    isCurved: true,
  });
}

function buildConeSolid(
  R: number,
  h: number,
  fold: number,
  labelR?: number,
  labelH?: number,
  unit = ''
): SolidGeometryBuild {
  const t = Math.max(0, Math.min(1, fold));
  const N = 24;
  const l = Math.hypot(R, h);
  const faces: MeshFace[] = [];

  // Isometric bending: cone half-angle psi goes from PI/2 (flat sector) to asin(R / l) (closed cone)
  const psiClosed = Math.asin(Math.min(0.999, R / l));
  const psi = (1 - t) * (Math.PI * 0.5) + t * psiClosed;
  const sinPsi = Math.sin(psi);
  const cosPsi = Math.cos(psi);
  const thetaMax = (Math.PI * R) / (l * sinPsi);

  // Tilt cone so at t=0 sector sits in Y=0 plane and at t=1 apex points +Y upright
  const uprightTilt = t * (Math.PI * 0.5);
  const coneApexLocal = vec3(0, 0, -l * 0.4);
  const transformConePt = (pLocal: Vec3): Vec3 => {
    const shifted = add3(pLocal, coneApexLocal);
    return rotatePointAroundAxis(shifted, vec3(0, 0, 0), vec3(1, 0, 0), -uprightTilt);
  };

  // At t=0: psi=PI/2, generator points along (sin(theta), 0, cos(theta)) -> flat in Y=0!
  // At t=1: psi=psiClosed, cone axis is +Z local -> rotated by -PI/2 around X makes +Z become +Y! Wait: rotatePointAroundAxis((0,0,1), origin, (1,0,0), -PI/2) = (0, +1, 0)!
  // Let's make cone open toward +Z when local so apex is at +Z or base at +Z:
  // If apex is at (0, 0, l*cosPsi) and base rim is at z=0 in rotated frame:
  const conePt = (s: number, frac: number): Vec3 => {
    const theta = s * thetaMax;
    const dist = frac * l;
    // Generator from apex: at local coords, apex at z = l * cosPsi (wait: when upright by -PI/2 around X, +Z -> +Y?
    // Let's check cross((1,0,0), (0,0,1)) = (0,-1,0); * sin(-PI/2) = (0, +1, 0)! Yes! +Z becomes +Y!)
    const r = dist * sinPsi;
    const yCurl = (l - dist) * cosPsi + dist * cosPsi * 0; // simpler: base rim sits at y = 0 at s=0?
    // Let's keep middle generator (s=0) resting on local plane y=0 when t=0, curling upward +Y around Z!
    const px = r * Math.sin(theta);
    const pz = dist * cosPsi * Math.cos(0) - r * Math.cos(theta) * 0 + dist * Math.cos(theta) * sinPsi;
    void yCurl;
    // Exact cone parameterization: cone axis = direction (0, 1 - cosPsi? No, exact axis tilt!):
    // Generator s=0 always lies along (0, 0, +1) in flat frame!
    // Rotated by `psi - PI/2` around X? Wait: when axis is tilted upward by (PI/2 - psi) around X:
    // Axis vector A_dir = (0, sin(PI/2 - psi), cos(PI/2 - psi))? At t=0 (psi=PI/2), A_dir = (0, +1, 0) vertical!
    // Then s=0 generator is perpendicular to A_dir rotated by psi... wait: axis tilts by `psi` from s=0 generator!
    const axUnit = vec3(0, cosPsi, -sinPsi); // perpendicular? Wait: dot((0,0,1), (0, sinPsi, cosPsi)) = cosPsi!
    // And in orthogonal plane to axUnit: e1 = (1, 0, 0), e2 = normalize(cross(axUnit, e1))
    const e1 = vec3(1, 0, 0);
    const e2 = vec3(0, -cosPsi, sinPsi); // wait: at psi=PI/2, axUnit=(0,1,0), e2=(0,0,1)! Check dot=0, norm=1!
    // Verify s=0 at theta=0: dir = cosPsi * axUnit + sinPsi * e2 = (0, cosPsi*sinPsi - cosPsi*sinPsi, ...)!
    // Wait: let axUnit = (0, cosPsi, sinPsi)?? Let's solve carefully:
    // At t=0 (psi=PI/2): flat sheet lies in Y=0 (`y = 0`), s=0 generator is (0, 0, +1).
    // At t=1 (psi=psiClosed): closed cone stands upright with axis +Y, apex at (0, h, 0), base rim in Y=0!
    // Let axis direction at any fold `psi` be `axisDir`: at `t=0`, `axisDir = (0, cos(PI/2)=0? No, axis is (0, 1, 0) +Y when psi=PI/2 too!!)`.
    void px; void pz; void axUnit; void e1; void e2;
    return vec3(0, 0, 0);
  };
  void conePt; void transformConePt;

  // CLEANEST EXACT CONE MATH:
  // Apex is ALWAYS at A = (0, yApex, 0)!Wait: at psi = PI/2 (t=0), yApex = 0 (flat in Y=0 plane!!).
  // Wait: then `rBase`? In 3D space at psi in [psiClosed, PI/2], let `axUnit` be the unit axis pointing from Apex TOWARD Base center!
  // Let the s=0 middle generator ALWAYS lie flat on the ground plane in direction (0, 0, +1) when rotated, OR simply:
  // Tilt the cone's axis vector `A` from `(0, +1, 0)` (at t=0, flat!) to `(0, -cos(psiClosed)... wait`:
  // Wait: if s=0 generator lies on (0, 0, +1) at t=0 AND when standing upright (`t=1`), let's rotate the whole assembly at the end by `tilt = -t * (PI/2 - psiClosed)` around X!
  // Check THAT!!
  // Step 1 (Local frame where s=0 generator ALWAYS lies on `(0, 0, +l)` in Y=0!!):
  // Angle from s=0 generator to cone axis = `alphaAxis = PI/2 - psi`! Wait: a cone's axis makes angle `psi` with EVERY generator, including s=0!
  // So cone axis unit vector (pointing apex -> base) is `K = (0, sin(PI/2 - ...))`? Let's write in terms of `psi`:
  // `K = (0, sin(PI/2 - psi)?` Wait: dot((0,0,1), (0, sin(psi), cos(psi))) = cos(psi)! We want dot = `cos(psi)` -> `K = (0, sin(psi), cos(psi))`!! Wait: when `psi = PI/2`, `K = (0, +1, 0)` (straight UP!), so the orthogonal radial plane to `K` is `Y = 0` (completely flat on the ground!), and `e2 = (0, -cos(psi), sin(psi))` -> at `psi = PI/2`, `e2 = (0, 0, +1)`!!
  // Check `gen(0)` when `gen(theta) = l * (cos(psi) * K + sin(psi) * (sin(theta)*e1 + cos(theta)*e2))`:
  // Evaluate `gen(0)`:
  //   `y = cos(psi)*sin(psi) + sin(psi)*(-cos(psi)) = 0` IDENTICALLY for ALL `psi`!!
  //   `z = cos^2(psi) + sin^2(psi) = 1` IDENTICALLY for ALL `psi`!!
  //   `x = 0` IDENTICALLY for ALL `psi`!!
  // OH!! Look at that miracle identity:
  // `gen(0) = (0, 0, l)` ALWAYS stays pinned flat along `+Z` for EVERY `psi`!
  // AND check `||gen(theta)||`: since `K`, `e1`, `e2` are orthonormal, `||gen(theta)|| = l * sqrt(cos^2(psi) + sin^2(psi)) = l` IDENTICALLY!
  // AND check `t = 0` (`psi = PI/2`): `K = (0,1,0), e2 = (0,0,1)` -> `gen(theta) = l * (sin(theta), 0, cos(theta))` -> completely flat circular sector in `Y = 0`!
  // AND check `t = 1` (`psi = psiClosed`): rotate the whole assembly around `(0,0,0)` X-axis by `+(PI/2 - psiClosed)`?
  // Wait: currently `K = (0, sin(psiClosed), cos(psiClosed))` points from apex to base! We want `K` to point straight DOWN `(0, -1, 0)` when `t = 1` (apex at top `+Y`, base at bottom `y = 0`)!
  // Rotating `K = (0, sin(psi), cos(psi))` around `X` by `rotX` gives:
  //   `Ky' = sin(psi)*cos(rotX) - cos(psi)*sin(rotX) = sin(psi - rotX)`
  //   `Kz' = sin(psi)*sin(rotX) + cos(psi)*cos(rotX) = cos(psi - rotX)`
  // To make `(Ky', Kz') = (0, 1)` -> wait we want `K = (0, -1, 0)` (pointing DOWN so apex is at TOP `+Y` and base is at BOTTOM):
  // That needs `psi - rotX = -PI/2` => `rotX = psi + PI/2`? Wait: at `t=0`, `rotX = 0` (completely flat on `Y=0`!); at `t=1`, `rotX = psiClosed + PI/2`! Wait: check `rotX = t * (psiClosed + PI/2)` at `t=1`: `Ky' = sin(-PI/2) = -1`, `Kz' = cos(-PI/2) = 0`!! Apex at top, circular base lying flat in horizontal XZ plane!

  const K = vec3(0, sinPsi, cosPsi);
  const e1 = vec3(1, 0, 0);
  const e2 = vec3(0, -cosPsi, sinPsi);
  const rotX = t * (psiClosed + Math.PI * 0.5);

  const orientCone = (p: Vec3): Vec3 => rotatePointAroundAxis(p, vec3(0, 0, 0), vec3(1, 0, 0), rotX);

  const rimPt = (s: number): Vec3 => {
    const theta = s * thetaMax;
    const radial = add3(scale3(e1, Math.sin(theta)), scale3(e2, Math.cos(theta)));
    return scale3(add3(scale3(K, cosPsi), scale3(radial, sinPsi)), l);
  };

  const apexWorld = orientCone(vec3(0, 0, 0));
  for (let i = 0; i < N; i++) {
    const s0 = -1 + (2 * i) / N;
    const s1 = -1 + (2 * (i + 1)) / N;
    const p0 = orientCone(rimPt(s0));
    const p1 = orientCone(rimPt(s1));
    // Winding: apex -> p0 -> p1 gives outward normal!
    faces.push({
      id: `cone-lat-${i}`,
      vertices: [apexWorld, p1, p0],
      fillRole: 'lateral',
      smoothGroup: 'cone',
    });
  }

  const hingePt = rimPt(0);
  const baseHingeAngle = -t * (Math.PI * 0.5 + psiClosed);
  const flatBasePts: Vec3[] = [];
  for (let i = 0; i < N; i++) {
    const s = -1 + (2 * i) / N;
    const ang = s * Math.PI;
    const pt = vec3(R * Math.sin(ang), hingePt.y, hingePt.z + R - R * Math.cos(ang));
    const rotatedLocal = rotatePointAroundAxis(pt, hingePt, vec3(1, 0, 0), baseHingeAngle);
    flatBasePts.push(orientCone(rotatedLocal));
  }
  faces.push({ id: 'cone-base', vertices: flatBasePts, fillRole: 'base' });

  const labels: VertexLabel3D[] = [];
  const auxiliaries: AuxiliarySegment3D[] = [];
  const callouts: EdgeCallout3D[] = [];
  const uSuffix = unit ? ` ${unit}` : '';
  const shownR = labelR ?? R;
  const shownH = labelH ?? h;
  const shownL = Math.hypot(shownR, shownH);
  if (t > 0.95) {
    const oBase = orientCone(scale3(K, l * cosPsi));
    const rimA = orientCone(rimPt(0));
    labels.push({ label: 'S', pos: apexWorld }, { label: 'O', pos: oBase }, { label: 'A', pos: rimA });
    auxiliaries.push(
      { a: apexWorld, b: oBase, label: 'h', style: 'height' },
      { a: oBase, b: rimA, label: 'R', style: 'radius' },
      { a: apexWorld, b: rimA, label: 'l', style: 'slant' }
    );
    callouts.push(
      { a: apexWorld, b: oBase, text: `h=${fmtDim(shownH)}${uSuffix}`, style: 'height' },
      { a: oBase, b: rimA, text: `R=${fmtDim(shownR)}${uSuffix}`, style: 'radius' },
      { a: apexWorld, b: rimA, text: `l≈${fmtDim(shownL)}${uSuffix}`, style: 'slant' }
    );
  }

  return shiftBuildToOrigin({
    faces,
    vertexLabels: labels,
    auxiliaries,
    callouts,
    centroid: vec3(0, 0, 0),
    closedAtFold: t >= 0.95,
    isCurved: true,
  });
}

function buildSphereSolid(R: number, fold: number, labelR?: number, unit = ''): SolidGeometryBuild {
  const t = Math.max(0, Math.min(1, fold));
  const latSteps = 10;
  const lonSteps = 20;
  const faces: MeshFace[] = [];

  // When fold < 1, sphere opens into 4 quadrant gores peeling outward symmetrically
  const peelAngle = (1 - t) * 0.72;

  for (let q = 0; q < 4; q++) {
    const quadCenterLon = (q * Math.PI) / 2 + Math.PI / 4;
    const pivot = vec3(
      R * 0.45 * Math.sin(quadCenterLon),
      -R * 0.6,
      R * 0.45 * Math.cos(quadCenterLon)
    );
    const tangentAxis = vec3(Math.cos(quadCenterLon), 0, -Math.sin(quadCenterLon));
    const lonCount = lonSteps / 4;

    for (let i = 0; i < latSteps; i++) {
      const phi0 = -Math.PI / 2 + (Math.PI * i) / latSteps;
      const phi1 = -Math.PI / 2 + (Math.PI * (i + 1)) / latSteps;
      for (let j = 0; j < lonCount; j++) {
        const th0 = q * (Math.PI / 2) + (j * (Math.PI / 2)) / lonCount;
        const th1 = q * (Math.PI / 2) + ((j + 1) * (Math.PI / 2)) / lonCount;

        const sp = (phi: number, th: number): Vec3 => {
          const raw = vec3(
            R * Math.cos(phi) * Math.sin(th),
            R * Math.sin(phi),
            R * Math.cos(phi) * Math.cos(th)
          );
          return peelAngle > 1e-4
            ? rotatePointAroundAxis(raw, pivot, tangentAxis, peelAngle)
            : raw;
        };

        const p00 = sp(phi0, th0);
        const p10 = sp(phi1, th0);
        const p11 = sp(phi1, th1);
        const p01 = sp(phi0, th1);
        const verts =
          i === 0
            ? [p00, p11, p10]
            : i === latSteps - 1
            ? [p00, p01, p10]
            : [p00, p01, p11, p10];
        faces.push({
          id: `sph-${q}-${i}-${j}`,
          vertices: verts,
          fillRole: 'lateral',
          smoothGroup: `sph-${q}`,
        });
      }
    }
  }

  const labels: VertexLabel3D[] = [
    { label: 'O', pos: vec3(0, 0, 0) },
    { label: 'A', pos: vec3(R, 0, 0) },
  ];
  const auxiliaries: AuxiliarySegment3D[] = [
    { a: vec3(0, 0, 0), b: vec3(R, 0, 0), label: 'R', style: 'radius' },
  ];
  const uSuffix = unit ? ` ${unit}` : '';
  const callouts: EdgeCallout3D[] = [
    { a: vec3(0, 0, 0), b: vec3(R, 0, 0), text: `R=${fmtDim(labelR ?? R)}${uSuffix}`, style: 'radius' },
  ];

  return {
    faces,
    vertexLabels: labels,
    auxiliaries,
    callouts,
    centroid: vec3(0, 0, 0),
    closedAtFold: t >= 0.95,
    isCurved: true,
  };
}

/** Build any standard solid at fold ratio `t` in [0, 1] with automatic viewport normalization & exact dimension labels. */
export function buildSolidAtFold(
  kind: SolidKind,
  dims: SolidDimensions,
  fold = 1,
  unit = ''
): SolidGeometryBuild {
  const { visualDims } = normalizeDimsForDisplay(kind, dims);
  const a = Math.max(0.3, visualDims.a);
  const b = Math.max(0.3, visualDims.b);
  const h = Math.max(0.3, visualDims.h);
  const r = Math.max(0.25, visualDims.r);
  const uSuffix = unit ? ` ${unit}` : '';

  switch (kind) {
    case 'cube':
      return buildBoxLikeSolid(a, a, a, fold, true, dims, unit);
    case 'box':
      return buildBoxLikeSolid(a, b, h, fold, false, dims, unit);
    case 'tri-prism': {
      const poly: Point2D[] = [
        { x: -a * 0.5, z: b * 0.45 },
        { x: a * 0.5, z: b * 0.45 },
        { x: 0, z: -b * 0.55 },
      ];
      return buildCustomPolygonSolid(poly, 'prism', h, fold, {
        baseEdgeText: `a=${fmtDim(dims.a)}${uSuffix}`,
        heightText: `h=${fmtDim(dims.h)}${uSuffix}`,
      });
    }
    case 'square-pyramid': {
      const hx = a * 0.5;
      const poly: Point2D[] = [
        { x: -hx, z: hx },
        { x: hx, z: hx },
        { x: hx, z: -hx },
        { x: -hx, z: -hx },
      ];
      const apothem = Math.hypot(dims.a * 0.5, dims.h);
      return buildCustomPolygonSolid(poly, 'pyramid', h, fold, {
        baseEdgeText: `a=${fmtDim(dims.a)}${uSuffix}`,
        heightText: `h=${fmtDim(dims.h)}${uSuffix}`,
        slantText: `d≈${fmtDim(apothem)}${uSuffix}`,
      });
    }
    case 'tri-pyramid': {
      const rCirc = a / Math.sqrt(3);
      const poly: Point2D[] = [0, 1, 2].map((i) => {
        const ang = (Math.PI * 2 * i) / 3 + Math.PI / 6;
        return { x: rCirc * Math.cos(ang), z: rCirc * Math.sin(ang) };
      });
      const apothem = Math.hypot(dims.a / (2 * Math.sqrt(3)), dims.h);
      return buildCustomPolygonSolid(poly, 'pyramid', h, fold, {
        baseEdgeText: `a=${fmtDim(dims.a)}${uSuffix}`,
        heightText: `h=${fmtDim(dims.h)}${uSuffix}`,
        slantText: `d≈${fmtDim(apothem)}${uSuffix}`,
      });
    }
    case 'cylinder':
      return buildCylinderSolid(r, h, fold, dims.r, dims.h, unit);
    case 'cone':
      return buildConeSolid(r, h, fold, dims.r, dims.h, unit);
    case 'sphere':
      return buildSphereSolid(r, fold, dims.r, unit);
  }
}

function quantKey(p: Vec3): string {
  return `${Math.round(p.x * 500)}_${Math.round(p.y * 500)}_${Math.round(p.z * 500)}`;
}

/**
 * Transform a 3D build into camera/screen space with exact topological hidden-line classification
 * and smooth silhouette contour extraction.
 */
export function projectGeometryScene(
  build: SolidGeometryBuild,
  camera: Camera3D
): ProjectedScene3D {
  const camDist = 15;
  const camPos = vec3(0, 0, camDist);
  const lightDir = normalize3(vec3(-0.45, 0.72, 0.53));

  interface EdgeAccum {
    aCam: Vec3;
    bCam: Vec3;
    adjacentFront: boolean[];
    smoothGroups: Set<string>;
    nonSmooth: boolean;
  }
  const edgeMap = new Map<string, EdgeAccum>();

  const polygons: ProjectedPolygon[] = [];

  for (const face of build.faces) {
    if (face.vertices.length < 3) continue;
    const camVerts = face.vertices.map((v) => rotateCamera(v, camera.yaw, camera.pitch));

    let cx = 0, cy = 0, cz = 0;
    for (const v of camVerts) {
      cx += v.x;
      cy += v.y;
      cz += v.z;
    }
    const center = scale3(vec3(cx, cy, cz), 1 / camVerts.length);
    const e1 = sub3(camVerts[1], camVerts[0]);
    const e2 = sub3(camVerts[2], camVerts[0]);
    const normal = normalize3(cross3(e1, e2));
    const toCam = sub3(camPos, center);
    const frontFacing = dot3(normal, toCam) > 0;
    const lightIntensity = Math.max(0.25, Math.min(1, 0.5 + 0.5 * dot3(normal, lightDir)));

    const projPts = camVerts.map((v) => {
      const p = projectPoint(v, camera, camDist);
      return { x: p.x, y: p.y };
    });

    polygons.push({
      id: face.id,
      points: projPts,
      fillRole: face.fillRole,
      depth: center.z,
      frontFacing,
      lightIntensity,
    });

    // Accumulate topological edges using world-space quantized endpoint keys
    for (let i = 0; i < face.vertices.length; i++) {
      const wa = face.vertices[i];
      const wb = face.vertices[(i + 1) % face.vertices.length];
      const ka = quantKey(wa);
      const kb = quantKey(wb);
      if (ka === kb) continue;
      const eKey = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      const existing = edgeMap.get(eKey);
      if (existing) {
        existing.adjacentFront.push(frontFacing);
        if (face.smoothGroup) existing.smoothGroups.add(face.smoothGroup);
        else existing.nonSmooth = true;
      } else {
        const smoothGroups = new Set<string>();
        if (face.smoothGroup) smoothGroups.add(face.smoothGroup);
        edgeMap.set(eKey, {
          aCam: camVerts[i],
          bCam: camVerts[(i + 1) % camVerts.length],
          adjacentFront: [frontFacing],
          smoothGroups,
          nonSmooth: !face.smoothGroup,
        });
      }
    }
  }

  // Sort back-to-front for clean SVG painter rendering
  polygons.sort((a, b) => a.depth - b.depth);

  const edges: ProjectedEdge[] = [];
  for (const edge of edgeMap.values()) {
    const anyFront = edge.adjacentFront.some(Boolean);
    const allFront = edge.adjacentFront.every(Boolean);
    const allBack = edge.adjacentFront.every((f) => !f);
    const isSmoothInterior =
      edge.smoothGroups.size === 1 && !edge.nonSmooth && edge.adjacentFront.length >= 2;

    if (isSmoothInterior) {
      // On smooth curved surfaces (cylinder/cone/sphere), only draw true silhouette edges!
      const isSilhouette = anyFront && !allFront;
      if (!isSilhouette) continue;
      const pa = projectPoint(edge.aCam, camera, camDist);
      const pb = projectPoint(edge.bCam, camera, camDist);
      edges.push({
        ax: pa.x,
        ay: pa.y,
        bx: pb.x,
        by: pb.y,
        depth: (pa.depth + pb.depth) * 0.5,
        hidden: false,
        kind: 'silhouette',
      });
      continue;
    }

    const pa = projectPoint(edge.aCam, camera, camDist);
    const pb = projectPoint(edge.bCam, camera, camDist);
    const hidden = build.closedAtFold && edge.adjacentFront.length >= 2 && allBack;
    edges.push({
      ax: pa.x,
      ay: pa.y,
      bx: pb.x,
      by: pb.y,
      depth: (pa.depth + pb.depth) * 0.5,
      hidden,
      kind: 'structural',
    });
  }

  // Hidden dashed lines render first, solid visible edges render crisply on top
  edges.sort((a, b) => Number(b.hidden) - Number(a.hidden) || a.depth - b.depth);

  const auxiliaries: ProjectedAuxiliary[] = build.auxiliaries.map((ax) => {
    const ca = rotateCamera(ax.a, camera.yaw, camera.pitch);
    const cb = rotateCamera(ax.b, camera.yaw, camera.pitch);
    const pa = projectPoint(ca, camera, camDist);
    const pb = projectPoint(cb, camera, camDist);
    return {
      ax: pa.x,
      ay: pa.y,
      bx: pb.x,
      by: pb.y,
      midX: (pa.x + pb.x) * 0.5,
      midY: (pa.y + pb.y) * 0.5,
      label: ax.label,
      style: ax.style,
    };
  });

  const labels: ProjectedLabel[] = build.vertexLabels.map((lbl) => {
    const c = rotateCamera(lbl.pos, camera.yaw, camera.pitch);
    const p = projectPoint(c, camera, camDist);
    return { label: lbl.label, x: p.x, y: p.y, depth: p.depth };
  });

  const callouts: ProjectedCallout[] = (build.callouts || []).map((co) => {
    const mid = scale3(add3(co.a, co.b), 0.5);
    const c = rotateCamera(mid, camera.yaw, camera.pitch);
    const p = projectPoint(c, camera, camDist);
    return { x: p.x, y: p.y, text: co.text, style: co.style };
  });

  return { polygons, edges, auxiliaries, labels, callouts };
}

/** Exact metric summary for any standard 3D solid. */
export function computeSolidMetrics(
  kind: SolidKind,
  dims: SolidDimensions
): { lateralArea: number; baseArea: number; totalArea: number; volume: number; slantHeight?: number } {
  const { a, b, h, r } = dims;
  switch (kind) {
    case 'cube': {
      const baseArea = a * a;
      return { lateralArea: 4 * a * a, baseArea, totalArea: 6 * a * a, volume: a * a * a };
    }
    case 'box': {
      const baseArea = a * b;
      const lateralArea = 2 * (a + b) * h;
      return { lateralArea, baseArea, totalArea: lateralArea + 2 * baseArea, volume: a * b * h };
    }
    case 'tri-prism': {
      const baseArea = 0.5 * a * b;
      const sideEdge = Math.hypot(a * 0.5, b);
      const perim = a + 2 * sideEdge;
      const lateralArea = perim * h;
      return { lateralArea, baseArea, totalArea: lateralArea + 2 * baseArea, volume: baseArea * h };
    }
    case 'square-pyramid': {
      const baseArea = a * a;
      const apothem = Math.hypot(a * 0.5, h);
      const lateralArea = 2 * a * apothem;
      return {
        lateralArea,
        baseArea,
        totalArea: lateralArea + baseArea,
        volume: (baseArea * h) / 3,
        slantHeight: apothem,
      };
    }
    case 'tri-pyramid': {
      const baseArea = (Math.sqrt(3) / 4) * a * a;
      const inradius = a / (2 * Math.sqrt(3));
      const apothem = Math.hypot(inradius, h);
      const lateralArea = 1.5 * a * apothem;
      return {
        lateralArea,
        baseArea,
        totalArea: lateralArea + baseArea,
        volume: (baseArea * h) / 3,
        slantHeight: apothem,
      };
    }
    case 'cylinder': {
      const baseArea = Math.PI * r * r;
      const lateralArea = 2 * Math.PI * r * h;
      return { lateralArea, baseArea, totalArea: lateralArea + 2 * baseArea, volume: baseArea * h };
    }
    case 'cone': {
      const baseArea = Math.PI * r * r;
      const l = Math.hypot(r, h);
      const lateralArea = Math.PI * r * l;
      return {
        lateralArea,
        baseArea,
        totalArea: lateralArea + baseArea,
        volume: (baseArea * h) / 3,
        slantHeight: l,
      };
    }
    case 'sphere': {
      const totalArea = 4 * Math.PI * r * r;
      const volume = (4 / 3) * Math.PI * r * r * r;
      return { lateralArea: totalArea, baseArea: Math.PI * r * r, totalArea, volume };
    }
  }
}
