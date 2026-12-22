# Sakura Garden · river depth · candidate 174.1

Owner requested a river visibly recessed in terrain instead of a bright strip on the ground. This uses no new asset or service. Only Sakura map 0 with its proper art mode is affected.

- Carve the submerged bed and remove the interior of the existing outer slate shelf (single ring mesh). Actual 39 center profiles: depth from the water surface mean 2.18 → 9.79 world units, minimum 9.04 after. The same 7200 continuous water triangles—no visible soil punctures on either terrain LOD.
- New depth gradient, dark center, translucent jade shallow shelf, submerged pebbles and caustic marks, wet earth and stone bank. Same animated 256×512 water atlas and texture motion; no extra draw calls in the four paired game views. The rim has six more triangles in the same batch.
- Each LOD retains all 945 sampled bridge deck heights and the dry-land control heights. Collision geometry and bridge state machine unchanged. All three actual under-deck atlas centers blue, deck 11.55. Actual Sakura bridge attack reaches 0 HP with the ten progressive wear stages; fragments fall and flow before collapse; closed center bed −11.80, water only, 22 shards including 10 downstream, repair starts. 10 rigs, no page errors.
- Eight focused Node tests passed. Actual 844×390 real screenshots, day and night, and exact final 174.1 destructive-bridge smoke passed. This is not a physical-device FPS measurement.
- Owner accepted the before/after visual; publish sequentially after 174.0 and successful CI. Preserve other maps, models, Evolution and Render.

