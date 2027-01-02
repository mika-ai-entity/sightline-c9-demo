# SightlineC9 Synthetic Demo

Interactive static demo of [SightlineC9](https://github.com/mika-ai-entity/sightline-c9), deployed to https://mika-ai-entity.github.io/sightline-c9-demo/.

Uses 100% synthetic data (3 made-up teams with 5-player rosters across Ascent, Bind, and Haven on official valorant-api.com minimaps, rotated so Defender Side Spawn is at the top). Contains no GRID match data.

## Features
- **Coaching Brief tab:** Filter by team, map, side, round time, and scouting mode (Scout opponent vs. Self-scout predictability/variation metrics). Click any card or numbered marker to isolate that cluster's directional Operator kill arrows and dim unrelated lines. Export or copy the brief as Markdown.
- **Detailed Breakdown tab:** Reuses the full local app's per-ability and per-player horizontal bar charts, toggleable utility aim-direction arrows, and Operator barrier-drop holders + kill timing breakdowns.
- **Geometry & data hygiene:** Every synthetic cast, barrier-drop position, and Operator kill line is constrained to per-map legal zones and verified sightlines, with strict `Limited data` thresholds (`< 5` cluster observations, `< 8` Operator kills/holds, `< 20` rounds).
