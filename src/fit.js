export function boundingRect(poly) {
  const us = poly.map((p) => p.u), vs = poly.map((p) => p.v);
  return { u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) };
}

const rectAt = (cu, cv, h, aspect) => ({
  u0: cu - (h * aspect) / 2, u1: cu + (h * aspect) / 2, v0: cv - h / 2, v1: cv + h / 2,
});

/** Smallest rectangle of the given aspect (width / height) that contains the polygon. */
export function enclosingRect(poly, aspect) {
  const { u0, u1, v0, v1 } = boundingRect(poly);
  return rectAt((u0 + u1) / 2, (v0 + v1) / 2, Math.max(v1 - v0, (u1 - u0) / aspect), aspect);
}

const det3 = (a, b, c) =>
  a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);

/**
 * Largest rectangle of the given aspect inside a convex, counter-clockwise polygon [{u, v}].
 * Unknowns are the centre (cu, cv) and height h. Each edge says "the rectangle's farthest corner
 * stays inside", which is linear, so the best h sits where three of those limits meet.
 * When the rectangle can still slide (several equally good spots) we take the middle one.
 */
export function inscribedRect(poly, aspect) {
  const limits = []; // [a, b, k, d]  meaning  a·cu + b·cv + k·h <= d
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const len = Math.hypot(q.u - p.u, q.v - p.v);
    if (len < 1e-9) continue;
    const a = (q.v - p.v) / len, b = -(q.u - p.u) / len; // outward normal
    limits.push([a, b, (Math.abs(a) * aspect + Math.abs(b)) / 2, a * p.u + b * p.v]);
  }

  const found = [];
  for (let i = 0; i < limits.length; i++) {
    for (let j = i + 1; j < limits.length; j++) {
      for (let k = j + 1; k < limits.length; k++) {
        const rows = [limits[i], limits[j], limits[k]];
        const m = rows.map((r) => [r[0], r[1], r[2]]);
        const det = det3(...m);
        if (Math.abs(det) < 1e-9) continue;
        const [cu, cv, h] = [0, 1, 2].map(
          (col) => det3(...m.map((row, n) => row.map((x, c) => (c === col ? rows[n][3] : x)))) / det,
        );
        if (h > 0 && limits.every((r) => r[0] * cu + r[1] * cv + r[2] * h <= r[3] + 1e-7)) found.push({ cu, cv, h });
      }
    }
  }
  if (!found.length) return rectAt(poly[0].u, poly[0].v, 0, aspect);

  const h = Math.max(...found.map((f) => f.h));
  const best = found.filter((f) => f.h > h - 1e-6);
  const mid = (key) => (Math.min(...best.map((f) => f[key])) + Math.max(...best.map((f) => f[key]))) / 2;
  return rectAt(mid('cu'), mid('cv'), h, aspect);
}
