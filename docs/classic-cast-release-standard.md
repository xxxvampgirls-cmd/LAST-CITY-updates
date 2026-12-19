# LAST CITY Classic character release standard

Use for every replacement hero, neutral creature, boss, companion, and the original minion family. A working older model remains the fallback until the replacement passes all relevant gates. Evolution is not in scope.

## Art gate

- Compare the candidate and two finished roster neighbors under the same light, selected scale and frame; do not certify from a standalone beauty shot alone.
- Inspect front, three-quarter, side and back at neutral stance and ordinary battle zoom. Close inspection of eyes, face silhouette, hair/ear shape, hands, soles and weapon/attachment is required.
- Coherent shape language, readable silhouette without the palette, then material contrast and important accents. No floating decorations, caps through clothes, angular eye artifacts or poorly concealed clipping.
- Portrait/selection tile and live model must portray the same version. Character menu must load the production asset, not a simplified fallback or concept image.
- Record all asset provenance. No paid assets or internet geometry without recognized distribution rights. No character, costume or art ripped from another game.

## Animation and gameplay gate

- Confirm blending and contacts for idle, locomotion, turning, attacks, hit and death, plus respawn and creature-specific motions where relevant.
- Evaluate animated mesh, not only bones. Check skin weight normalization, knee and elbow transition, weapon sockets and hand/foot contact during reviewed actions. Confirm both hands match a two-hand grip where expected.
- Preserve authentic gameplay sockets, hit timing, collision footprint and unit stats unless a separate design approval exists.
- Visually exercise actual gameplay in Babylon, with distinctly identified player and other units; don't present offline pose samples as an in-game test.

## Performance gate

- Record draw primitives, rig size, triangles, compressed transfer, textures and scene GPU/CPU cost where measurable; compare the same map/camera/build/settings.
- Use representative landscape phone dimensions and on-device measurements when reachable. Record 1% lows and frame-time distribution. 120 FPS is a target, not a claim without measured hardware.
- No release if visual or performance audit demonstrates unacceptable regression. Publish only a verified exact commit; verify production model bytes and ensure Evolution and unrelated files remain unchanged.
