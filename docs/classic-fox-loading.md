# Classic: initial fox model download

The lobby, companion gallery and match renderer need only `GLB/animal_fox.glb` from the existing CC0 sample. On a range-capable host they can retrieve its 507,216-byte DEFLATE member instead of the 4,655,836-byte archive (4,148,620 fewer bytes, 89.1%). The decoded 940,392-byte GLB is byte-for-byte identical. No art, animation, companion behavior, reward or Evolution file changed.

The fast path validates the archive size in Content-Range, member length, CRC and decoded GLB header. The existing full-archive parser remains the fallback if a host or older browser cannot serve the shortcut. A host that returns the complete archive to the range request doesn't download it a second time.

Regression coverage: `node --test tests/classic-fox-loading.test.mjs` verifies exact model bytes, cache reuse and malformed/missing range fallback. `node tests/classic-pet-gallery-browser.cjs` checks the miniature renders in Chromium on 320×568, 390×720 and 1280×800, including the real download size and gallery transitions. `node tests/classic-pet-loot-browser.cjs` covers the existing full-response path and coin collection in a rendered match. These checks do not measure load time on a physical phone.
