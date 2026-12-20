# Classic legacy jungle archive deadline

The optional legacy jungle archive is streamed independently of native monsters. A connection that starts but never returns the archive no longer leaves a match on the loading screen. Its range request, complete ZIP fallback, and decode/loading continuation share a 24-second preparation budget. Once the budget expires the request is aborted; native monsters and the Babylon match continue, and existing stand-ins remain visible for any missing legacy models. Geometry, stats, encounter rules and rewards are unchanged.

Cancellation still aborts the old match while a new renderer uses its own request. Healthy loads still use the existing range/fallback path. The limit is not applied to the engine, hero rigs or native Energy Golem. This does not make Classic playable without its required web assets.

Regression: `node --test tests/classic-jungle-deadline.test.mjs` and the existing `tests/classic-loader.cjs`. To check in a rendered browser, hold the first request to `LAST_CITY_anatomy_v2.zip` and confirm it is aborted and the match advances in Babylon with ten hero rigs. Also cancel during a held request and re-enter on a different map.

The network regression can be run with `TEST_CLASSIC_URL=<site-or-local-origin> node tests/classic-archive-budget-browser.cjs stall`. Modes `cancel`, `normal` and `fallback` exercise cancellation/re-entry, ordinary range, and HTTP 416 recovery. The stall test also re-enters the same arena using a healthy connection.
