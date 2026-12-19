# Classic: Tanuki scout finish

Playable Tanuki (slot 4, original `iskra.glb`) is separate from any neutral creature. The original mesh, rig rules, combat and desktop diffuse map are unchanged.

The goggles use two hand-targeted UV islands: glossy glass and a restrained cyan fill. Matte cloth, warm trim and brass use a separate roughness/metallic texture. No extra lights, particles or meshes are required. The finish runs in the lobby and in the Classic match only.

The compact mobile file decimates the original 30,000-triangle shell to 18,900 triangles, locks texture seams, keeps the original UVs and normal attributes, and replaces only the embedded mobile atlas with a 1,250-pixel copy. The mobile source is still auto-skinned by Classic. The full original remains the fallback.

Rebuild with `tests/paint-tanuki.py` (Pillow and NumPy) and `tests/optimize-tanuki.mjs` (meshoptimizer and glTF Transform Core). The mobile atlas is the original embedded JPEG resized to 1250×1250 with Lanczos and encoded at JPEG quality 87.
