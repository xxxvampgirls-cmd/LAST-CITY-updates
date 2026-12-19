# Classic: first-match readability

The Sakura first-match flow was exercised from a fresh profile through the real lobby and loading screen, then with touch movement in a rendered Babylon/WebGL 5×5 at 844×390. The guide card covered its own first lane marker: original card y=53–161, marker y=91–128. Starting the match still worked, but the written instruction “move toward the marker” asked the player to find something invisible.

The marker now stays attached to its real target whenever clear. Where the card would hide it, a direction arrow and label sit clear of the card and point back to the real position. The target, route, tutorial rules, interactions and World coordinates are unchanged. Card measurements refresh only after size or guide updates, not at frame rate.

- [Before and after, actual frames](classic-checks/guide-marker-before-after.webp).
- Regression covers a visible target, a card-hidden target and a far-off target in Node, then forces a card-hidden target in the actual desktop and touch tutorial browser flow.
- Onboarding observations: the portrait lobby clearly features the hero, map and first match, but the battle opening has more simultaneous focal points than the lobby. Next: make combat reactions, wind-ups and consequences visible without moving the controls. The cloud browser and touch emulation are not physical phone, input-latency or GPU measurements.
