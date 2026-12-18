# Classic audio · first integration checkpoint

## What is live in the candidate

One Web Audio context, four independent buses (music, ambience, effects and UI), one master compressor, and a soft output ceiling. Existing effects and music volume values keep their original storage keys. Muting takes down all four buses. Existing hit, economy, UI, egg and neutral-event hooks remain in Classic. The direct-play fallback of the neutral sound helpers is maintained for older stand-alone callers; Classic and Audio Studio explicitly supply their mixer output.

Player footfalls now follow distance travelled. Six cached stereo-panned variations per surface use an original transient/noise design: stone, grass, sand, snow, wood and water. River/bridge and lane surface checks read the live map. The robot and interface event library is rate-limited. Footfall and hit nodes have finite voice budgets; backgrounds use one fading loop instead of per-frame sources. All material profiles are available for isolated listening in Audio Studio. No synthesized speech, dialogue or announcer is present.

The menu music source stays alive across hero/map selection, fades over two seconds on Play, then pauses and resumes on return. Match music uses quiet original five-map motifs. The exact project file `arena/dance_free.mp3` is not present at the base commit: no substitute is shipped. The browser test serves its own memory-only finite waveform to exercise HTML audio routing, continuity and timing; nothing from that fixture is published. No licensed or paid sound assets were added.

This is a first audio integration, not the completion of Premium Sound Design. Individual weapon and ultimate recordings, every remaining monster/companion/tower sound, hardware listening tests and long 120 FPS measurement remain open. Graphics, navigation, animation assets, combat values and Evolution are out of scope.

## Test gates

- `node --test tests/classic-premium-mixer.cjs`: independent buses, master mute, compressor/ceiling topology, no direct runtime output/voice, single settings declaration.
- `node tests/classic-premium-browser.cjs`: real WebGL Classic lobby and matches at desktop and touch widths, all ten rigs, distance-triggered audible sample dispatch, shared Audio Studio preview and 32-voice OfflineAudioContext overload peak without clipping.
- Existing Classic map/coin/respawn/hero controls and match regressions remain in the GitHub Actions browser gate.

Technical references: [Web Audio DynamicsCompressorNode](https://www.w3.org/TR/webaudio-1.1/#DynamicsCompressorNode), [media element routing](https://www.w3.org/TR/webaudio-1.1/#dom-audiocontext-createmediaelementsource).
