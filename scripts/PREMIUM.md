# LAST CITY · Premium graphics proof for DOT

Isolated Studio pass over #228. No arena code, production endpoints or protected art were changed. Source inspiration was the published [Starglade project](https://github.com/kevintngo/starglade-astra), its [WebGL bundle](https://github.com/kevintngo/starglade-astra/blob/main/assets/game-D4p1ukqj.js) and [dependency notice](https://github.com/kevintngo/starglade-astra/blob/main/third-party.txt). The design comparison covered material channels, light accents, pooled effects and weapon trails. All implementations here are original Babylon code. No reference asset or shader is imported.

## Existing Studio workflow

From the repository root use the private model export produced by studio-gallery.py in #228. Use Node 22+, Chrome, Playwright, Babylon.js plus loaders, Python 3.10+. Local render checks used Node 26.13.1, Chrome SwiftShader and Babylon.js 9.40.0. Set CHROME_PATH if necessary. The optional silent clip uses FFmpeg.

```sh
python scripts/studio-premium.py --state "$STUDIO_STATE" --models "$PRIVATE_EXPORT" --arena arena --world --movie
```

Run on changed inputs. The wrapper shares the Studio renderer lease, checks measured frames and forwards them to the private review inbox. The optional --local-game switch is for an existing local Classic fixture with an offline vendor substitution. Never pass its files off as an immutable source capture. Use the normal PLAYER SPY CLI with the current DOT manifest for the actual published LAB. Private evidence remains in the local workspace.

## What to integrate and measure

- premium-materials.mjs owns a dedicated review scene. Use the existing sky, sun, lantern and ability lights when adapting the material preparation to LAB. Do not add a second set. Environment illumination uses a generated sky cube, not screen-space reflections. Respect the original Ronin normal and metal/roughness maps. New procedural UVs are only for the static split-face Classic candidates. Mesh types sharing a recipe reuse the same material. The Temple1 window inserts are model-specific.
- premium-effects.mjs has one preallocated additive buffer and shader. Sample FX_BladeBase and FX_BladeTip after updating the skeleton. Reset on interruption. For live hits supply real elapsed seconds and a fixed hit point. The preview sweeps an authored clip and stages a contact cue for inspection. It never applies damage. Shield and sparks are cosmetic. Keep the game’s visibility checks when attaching effects to actors.
- LOCAL_ONLY is real gameplay on the local 172-dev snapshot. The browser entered play, moved via touch and tapped attack. The UI indicated no nearby target. No confirmed hit, full match, premium integration or LAB acceptance follows from these screenshots. PLAYER SPY now stages native screenshots with their context and private filenames in the shared inbox. No change to the trusted acceptance path.
- The 49 independent day/night world tests are not a full-map performance sample. The premium scene uses 119 calls per frame including 48 more calls than the earlier pass without projected shadows. Shader observations cover the tested camera only. The texture estimate counts the generated relief, roughness and sky mip chains only. It excludes source textures, the depth map, duplicated texture bindings, framebuffers, loader and driver memory. The local asset load timer includes browser transfer and warmup.
- Keep actual mobile frame pacing, memory, camera switching, shadow cost, gameplay readability and art acceptance on HOLD. Preserve Classic 181.1. Evidence in premium-evidence.json lists local hashes only.
