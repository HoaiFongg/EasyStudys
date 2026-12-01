import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  buildCustomPolygonSolid,
  buildSolidAtFold,
  computeSolidMetrics,
  cross3,
  dot3,
  ensurePolygonCCW,
  normalizeDimsForDisplay,
  polygonSignedAreaXZ,
  projectGeometryScene,
  projectPoint,
  rotateCamera,
  rotatePointAroundAxis,
  screenToGroundPlaneXZ,
  SolidKind,
  sub3,
  vec3,
} from './geometry3d';
import { SOLID_CATALOG } from './geometryFormulas';

describe('3D Geometry & Unfolding Net Engine', () => {
  const defaultDims = { a: 2.8, b: 2.2, h: 2.6, r: 1.4 };

  it('Rodrigues rotation preserves exact vector norm and edge lengths', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -5, max: 5, noNaN: true }),
        fc.double({ min: -5, max: 5, noNaN: true }),
        fc.double({ min: -5, max: 5, noNaN: true }),
        fc.double({ min: -Math.PI, max: Math.PI, noNaN: true }),
        (x, y, z, angle) => {
          const p = vec3(x, y, z);
          const origin = vec3(1, 0, -1);
          const axis = vec3(0, 1, 1);
          const rotated = rotatePointAroundAxis(p, origin, axis, angle);
          const dBefore = Math.hypot(p.x - origin.x, p.y - origin.y, p.z - origin.z);
          const dAfter = Math.hypot(rotated.x - origin.x, rotated.y - origin.y, rotated.z - origin.z);
          expect(Math.abs(dAfter - dBefore)).toBeLessThan(1e-7);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('produces outward face normals and bounded vertex coordinates for all 8 solids at fold=1 and fold=0', () => {
    const kinds: SolidKind[] = [
      'cube',
      'box',
      'tri-prism',
      'square-pyramid',
      'tri-pyramid',
      'cylinder',
      'cone',
      'sphere',
    ];

    for (const kind of kinds) {
      const folded = buildSolidAtFold(kind, defaultDims, 1);
      const net = buildSolidAtFold(kind, defaultDims, 0);

      expect(folded.faces.length).toBeGreaterThanOrEqual(4);
      expect(net.faces.length).toBeGreaterThanOrEqual(4);

      // Every face vertex is finite
      for (const f of [...folded.faces, ...net.faces]) {
        for (const v of f.vertices) {
          expect(Number.isFinite(v.x)).toBe(true);
          expect(Number.isFinite(v.y)).toBe(true);
          expect(Number.isFinite(v.z)).toBe(true);
        }
      }

      // Check outward normals on closed polyhedra/solids (dot(normal, center - centroid) > 0)
      for (const f of folded.faces) {
        const n = cross3(sub3(f.vertices[1], f.vertices[0]), sub3(f.vertices[2], f.vertices[0]));
        const faceCenter = f.vertices.reduce(
          (acc, v) => vec3(acc.x + v.x / f.vertices.length, acc.y + v.y / f.vertices.length, acc.z + v.z / f.vertices.length),
          vec3(0, 0, 0)
        );
        const d = dot3(n, sub3(faceCenter, folded.centroid));
        expect(d, `${kind}:${f.id}`).toBeGreaterThan(0);
      }

      // Unfolded net (except sphere gores) lies flat in a single horizontal plane (Y variation < 1e-6)
      if (kind !== 'sphere') {
        const ys = net.faces.flatMap((f) => f.vertices.map((v) => v.y));
        const spanY = Math.max(...ys) - Math.min(...ys);
        expect(spanY).toBeLessThan(1e-6);
      }
    }
  });

  it('classifies visible solid edges and dashed hidden edges dynamically as camera rotates', () => {
    const cube = buildSolidAtFold('cube', defaultDims, 1);
    const scene = projectGeometryScene(cube, { yaw: 0.65, pitch: 0.45, zoom: 1, width: 800, height: 600 });

    const visibleEdges = scene.edges.filter((e) => !e.hidden);
    const hiddenEdges = scene.edges.filter((e) => e.hidden);

    // From an isometric corner view of a cube, 9 edges are visible and 3 edges at the back corner are hidden!
    expect(visibleEdges.length).toBe(9);
    expect(hiddenEdges.length).toBe(3);

    // When unfolded flat (fold = 0), no interior hidden lines block faces
    const flatCube = buildSolidAtFold('cube', defaultDims, 0);
    const flatScene = projectGeometryScene(flatCube, { yaw: 0.65, pitch: 0.45, zoom: 1, width: 800, height: 600 });
    expect(flatScene.edges.filter((e) => e.hidden).length).toBe(0);

    // Cylinder generates 2 silhouette edges + circular rim hidden arcs
    const cyl = buildSolidAtFold('cylinder', defaultDims, 1);
    const cylScene = projectGeometryScene(cyl, { yaw: 0.5, pitch: 0.4, zoom: 1, width: 800, height: 600 });
    expect(cylScene.edges.filter((e) => e.kind === 'silhouette').length).toBe(2);
    expect(cylScene.edges.some((e) => e.hidden)).toBe(true);
  });

  it('custom clicked polygon prism & pyramid produce valid outward normals and flat unfolded nets', () => {
    const pentagon = [0, 1, 2, 3, 4].map((i) => ({
      x: 1.5 * Math.cos((2 * Math.PI * i) / 5),
      z: 1.5 * Math.sin((2 * Math.PI * i) / 5),
    }));
    // Ensure ensurePolygonCCW handles both CW and CCW inputs identically
    expect(polygonSignedAreaXZ(ensurePolygonCCW([...pentagon].reverse()))).toBeGreaterThan(0);

    for (const customType of ['prism', 'pyramid'] as const) {
      const solid = buildCustomPolygonSolid(pentagon, customType, 2.5, 1);
      for (const f of solid.faces) {
        const n = cross3(sub3(f.vertices[1], f.vertices[0]), sub3(f.vertices[2], f.vertices[0]));
        const c = f.vertices.reduce(
          (acc, v) => vec3(acc.x + v.x / f.vertices.length, acc.y + v.y / f.vertices.length, acc.z + v.z / f.vertices.length),
          vec3(0, 0, 0)
        );
        const d = dot3(n, sub3(c, solid.centroid));
        expect(d, `${customType}:${f.id}`).toBeGreaterThan(0);
      }

      const unfolded = buildCustomPolygonSolid(pentagon, customType, 2.5, 0);
      const ys = unfolded.faces.flatMap((f) => f.vertices.map((v) => v.y));
      expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(1e-6);
    }
  });

  it('computes positive finite metrics matching formula catalog entries', () => {
    for (const spec of SOLID_CATALOG) {
      const m = computeSolidMetrics(spec.id, spec.defaultDims);
      expect(m.totalArea).toBeGreaterThan(0);
      expect(m.volume).toBeGreaterThan(0);
      expect(Number(spec.formulas.volume.evaluate(spec.defaultDims))).toBeCloseTo(m.volume, 1);
    }
    const rot = rotateCamera(vec3(1, 2, 3), 0, 0);
    expect(rot).toEqual({ x: 1, y: 2, z: 3 });
  });

  it('screenToGroundPlaneXZ cleanly inverts projected ground plane coordinates', () => {
    const cam = { yaw: 0.62, pitch: 0.55, zoom: 1.1, width: 820, height: 500 };
    fc.assert(
      fc.property(
        fc.double({ min: -3, max: 3, noNaN: true }),
        fc.double({ min: -3, max: 3, noNaN: true }),
        (px, pz) => {
          const proj = projectPoint(rotateCamera(vec3(px, 0, pz), cam.yaw, cam.pitch), cam);
          const unproj = screenToGroundPlaneXZ(proj.x, proj.y, cam, 0);
          expect(unproj).not.toBeNull();
          expect(Math.abs(unproj!.x - px)).toBeLessThan(1e-5);
          expect(Math.abs(unproj!.z - pz)).toBeLessThan(1e-5);
        }
      ),
      { numRuns: 50 }
    );
  });

  it('normalizes large/small user dimensions proportionally and annotates exact labels onto the 3D shape', () => {
    const bigBox = { a: 24, b: 12, h: 16, r: 5 };
    const { visualDims } = normalizeDimsForDisplay('box', bigBox);
    expect(Math.max(visualDims.a, visualDims.b, visualDims.h)).toBeLessThanOrEqual(4.2);
    expect(visualDims.a / visualDims.b).toBeCloseTo(24 / 12, 6);
    expect(visualDims.a / visualDims.h).toBeCloseTo(24 / 16, 6);

    const built = buildSolidAtFold('box', bigBox, 1, 'cm');
    const texts = (built.callouts || []).map((c) => c.text);
    expect(texts).toContain('a=24 cm');
    expect(texts).toContain('b=12 cm');
    expect(texts).toContain('h=16 cm');
  });
});
