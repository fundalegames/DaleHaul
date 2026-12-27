# Astra visual overhaul play-test checkpoint

Open **index.html** directly in a WebGL browser with src, assets and style.css alongside it. No install or server. Choose Valley Freight and press W. C cycles the cameras. All changes are in the working tree. Physics, saves, missions and controls are unchanged.

Original and updated gameplay renders are paired in [review](review/). The ordinary chase camera guided the work. The five most persistent problems in order were flat lawn and exposed grass triangles, cloned trees and block houses, uniform road and paint, flat sky and distance haze, then blank truck surfaces. Check the verges, varied silhouettes, tyre tracks and edges, horizon depth, and rear door hardware in those pairs.

Implemented local HDR skies with matching illumination, filtered shadow cascades, layered asphalt, field and verge shading, scanned foliage clusters, woodland, fences, gates, cottage detailing, truck body and cab exterior, steering wheels, reflections and traffic. Fixed a WebGL feedback loop during view changes. Captured the original before edits under /tmp/dale-art/before and before-run. Original app is /tmp/dale-art/original. Re-run tools/capture.cjs with playwright-core, Chrome and WIDTH=1440 for chase grazing depth menu wet dusk cab. Use WIDTH=960 for bench motion. SwiftShader is software rendering. Original 32-frame median was 810 ms. Final profiling is pending.

Next session should prioritise the interior, grass card edges, distant tree transitions, road signs, shadow cost and hardware profiling. Check all presets, restart resource counts and motion. The user requested an early play-test handoff. This is a playable checkpoint, with further refinements outstanding.
