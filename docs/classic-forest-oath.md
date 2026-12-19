# Classic playable Forest Golem: Oath of the Grove

Original Forest Golem artwork, emblem, silhouette and hand/foot landmarks are preserved. The new diffuse-independent finish isolates the golden chest crest, eyes and wrist engravings. Stone remains matte while bright leaves and brass use an authored roughness/metalness atlas. No dynamic light, tick, shadow caster, shader plug-in, third-party geometry or new source image.

Only hero ID 2 receives the two textures. The desktop and lobby retain the original 30,000-triangle GLB. On the existing compact mobile match path the Forest Golem uses 18,899 triangles, 20,495 vertices and a 961,020-byte compressed model. The legacy mobile GLB preserves the full 30,000 triangles; it remains the safe fallback. The 1024-pixel mobile diffuse is from the existing mobile atlas, not a redraw. UV mapping, player role, combat timings, world art, cameras, music and Evolution are untouched. No measured 120 FPS or physical-device claim.

To rebuild, use the existing repository assets, Pillow/NumPy, Node and @gltf-transform/core and @gltf-transform/functions 4.2.1 with meshoptimizer 0.24.0. The art masks use front-facing mesh coordinates and a warm pigment threshold; they exclude branches or flowers.

1. Run tests/build-forest-oath.py with the original desktop GLB, a scratch out path, and --dump-maps /tmp/forest-oath. Save emission/surface PNGs to WebP at quality 93/89 (Pillow method 6).
2. For mobile diffuse extract the existing mobile GLB image, resize to 1024 Lanczos, JPEG quality 88, subsampling 0, optimize; use tests/build-forest-mobile.mjs with mobile input GLB, prepared JPEG, scratch output GLB and error/ratio options 0.004 0.63. Pack with gzip -n -9.
3. Review real Babylon desktop and mobile variants from front, three quarters, side and back and run the actual 5×5 mobile path. No release without exact green CI and checked production bytes.
