# Classic economy audio implementation plan

> **For agentic workers:** Follow the test-first steps below.

**Goal:** Short recognizable cues for owned coin pickup, successful purchases, egg crack/reveal, reward and level-up without speech or new requests.

**Architecture:** A small cached Web Audio bank in Classic only; it respects the existing UI/FX buses and never changes rewards, timings, models or physics. Audio Studio previews these same cues. Multiple near-simultaneous coins get one cue.

- [x] Test reusable signal envelopes, coin variations, voice/gap limits, mute and bus routing.
- [x] Integrate bank with the authoritative successful event hooks; remove conflicting legacy tones only for replaced events.
- [x] In actual Classic check player vs enemy coin pickup, valid vs rejected purchase and egg stages in the lobby. Verify the same samples through Audio Studio; rendering is checked separately by the main Chrome match suite.
- [x] Record browser evidence and protected asset checks, submit to CI before publication.
