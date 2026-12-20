// Classic-only thin instance uploads. Keep the exact Float32 matrices Babylon consumes.
export function createPoseBatches(poses, height, bufferGrew) {
  let active = new Set(), used = new Set();
  const f32 = Math.fround, same = Object.is;
  const totals = {count: 0, triangles: 0};
  return function updatePoseBatches(entries) {
    for (const p of active) { p.count = 0; p.matrixChanged = false; }
    totals.count = totals.triangles = 0;
    for (const e of entries) {
      const p = poses.get(e.key);
      if (!p) continue;
      used.add(p);
      if (p.count * 16 >= p.matrices.length) {
        const a = new Float32Array(p.matrices.length * 2);
        a.set(p.matrices);
        bufferGrew(a.byteLength - p.matrices.byteLength);
        p.matrices = a;
        p.mesh.thinInstanceSetBuffer('matrix', a, 16, false);
      }
      const k = p.count++ * 16, a = p.matrices;
      const t = e.angle || 0, scale = e.scale || 1, s = f32(scale);
      const c = f32(Math.cos(t) * scale), n = f32(Math.sin(t) * scale);
      const x = f32(e.x), y = f32(e.y), z = f32((e.z || 0) + (e.floorY ?? height(e.x, e.y)));
      if (!same(a[k], c) || !same(a[k+2], n) || !same(a[k+5], s) || !same(a[k+8], -n) ||
          !same(a[k+10], c) || !same(a[k+12], x) || !same(a[k+13], z) ||
          !same(a[k+14], y) || a[k+15] !== 1) {
        // Other cells stay zero in these buffers; only this writer mutates them.
        a[k] = c; a[k+2] = n; a[k+5] = s; a[k+8] = -n; a[k+10] = c;
        a[k+12] = x; a[k+13] = z; a[k+14] = y; a[k+15] = 1;
        p.matrixChanged = true;
      }
      totals.count++;
      totals.triangles += p.triangles;
    }
    for (const p of active) if (!used.has(p)) {
      p.mesh.thinInstanceCount = 0;
      p.mesh.setEnabled(false);
    }
    for (const p of used) {
      const countChanged = p.mesh.thinInstanceCount !== p.count;
      p.mesh.setEnabled(true);
      p.mesh.thinInstanceCount = p.count;
      if (p.matrixChanged || countChanged) p.mesh.thinInstanceBufferUpdated('matrix');
    }
    active.clear();
    const tmp = active;
    active = used;
    used = tmp;
    return totals;
  };
}
