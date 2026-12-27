# Dale Haul

A Fun Dale Games fan game inspired by Dale Charman. Drive a fictional Charman Haulage rigid lorry on British country roads. Deliver Daletris blocks, Dale Dice sets and Squishy Dale toys.

Open **index.html** in a modern browser with WebGL enabled. Everything loads locally. No install, build step, account or internet connection is needed. The game is silent.

## Your first shift

Choose **Valley Freight**. Steer through every bend yourself. Releasing steering straightens the front wheels and leaves the lorry free to cross the verge.

Keep left. Slow down before the 60 m bay sign and steer into the green bay at Mill Farm. Use the overhead camera to line the front of your cab up with the centre stripe. Brake to a complete stop within 8 metres of the stripe and 1.52 metres of the bay's centre across its width. Press E and wait three seconds. Steer right to rejoin the road.

| Key | Control |
| --- | --- |
| W / S or ↑ / ↓ | Accelerate in the selected direction or brake |
| A / D or ← / → | Steer |
| R | Switch drive and reverse while stopped |
| Q / F | Toggle left or right indicator |
| Space | Handbrake |
| E | Unload cargo |
| X | Return to the road for a 75-point deduction |
| C | Cycle chase, overhead and cab views. The cab monitor shows the rear camera in reverse. |
| P or Escape | Pause or resume |

Touch controls are on screen. Each delivery is worth up to 1,000 points. Precise parking helps. Collisions, speeding and driving on the verge cost points. Each route has its own best score when browser storage is available.

## Development

Run `node tests/drive.test.js` and `node tests/interface.test.js` from this directory. The first suite drives all three routes under manual control and tests reverse, parking, persistent crashes, traffic queues, recovery and timed inputs at 30, 60 and 120 Hz. The second loads the scripts in page order with a simulated DOM and renderer. It checks the Three.js scene graph, controls and saved results. It does not exercise browser layout or GPU rendering.

Route data and mission logic live in `src/drive.js`. The 26-tonne rigid lorry and traffic use `src/physics.js`. Distances are in metres, internal speeds in metres per second and posted limits in mph. `src/route.js` builds the road and bays. `src/vehicle.js` builds the lorry and traffic. The browser interface is in `src/game.js`.

Three.js r94 is bundled in `assets/three.js` with its MIT notice, sourced from WebKit's Web Inspector distribution without OrbitControls. Ubuntu and Ubuntu Mono are bundled under `assets/Ubuntu-LICENCE`.

## Cab and graphics

Press C to reach the cab. Drag to look around or use M for pointer lock where supported. H or double-click recentres. Escape releases mouse capture or pauses. L toggles headlights. Open Controls or pause to change field of view, sensitivity, motion, mirror quality and the graphics preset. Reload after a preset change for context-level antialiasing.

## Terrain and rendering

Run `node --test tests/*.test.js` to include asset and terrain checks. See [asset sources and licences](assets/SOURCES.md) for the adapted Poly Haven models and texture tiles.

The route corridor stays level. Outside it, layered value noise and ridges form hills with a continuous triangular surface across streamed tiles. `src/terrain.js` supplies the grid and prop positions. `src/land.js` builds the terrain, instanced hybrid trees, rocks and fallen trunks. `src/surfaces.js` generates material tiles with tangent normals and packed ambient occlusion, roughness, metalness and height. Cavity shading is texture-based.

The WebGL renderer stays on Three.js r94. `src/sky.js` and `src/effects.js` implement a fitted ACES display transform, Fresnel reflections, clearcoat flakes, thin-leaf transmission, height fog and the following quality options.

| Preset | Effects |
| --- | --- |
| Low | Single soft sun shadow, prefiltered sky reflections and height fog |
| Medium | Two overlapping directional shadow cascades, shadow-sampled sun shafts, close-range parallax occlusion, ray-marched chimney smoke and planar water reflections |
| High | Higher-resolution reflections and shadows, a moving six-face reflection probe and optional object motion blur |

Use Controls or Pause to change quality. High updates one cube face per capture. Motion blur uses per-mesh velocities and the scene depth buffer. Its checkbox defaults off for reduced motion. Without depth textures the game skips blur. Limited varying or texture budgets reduce shadows to one cascade. The leaf shader approximates subsurface scattering through a thin surface. Puddles use a shared horizontal plane, so uneven ground and raised surfaces are approximate. Additional passes increase draw calls and shader compilation time.

[Current scene renders](docs/environment.jpg) were captured through Three.js using a software GLES adapter. The adapter substitutes Cairo for canvas text and excludes the HTML interface. The [older comparison](docs/comparison.jpg) predates this terrain update. Browser layout, actual pointer lock and GPU performance still need hardware testing.

The planar rigid-body solver uses oriented boxes, yaw impulses and speed-dependent substeps. Suspension is approximate. There is no full 3D rollover, exact continuous collision detection or articulated trailer. Major obstacles have collision shapes, but some decorative props are passable. Impacted cars stay in the simulation. X is explicit player recovery.

## Render check

All three routes and all three presets rendered through the r94 renderer and a Mesa software GLES adapter without reported GL errors. An 800×450 High chase-view check with moving traffic on the Highland route took a median 250 ms per frame over ten synchronised frames, with 326–444 draw calls per frame. Both games were tested concurrently on the CPU. Shader compilation caused longer stalls on preset changes. These numbers do not estimate hardware GPU speed. A velocity-buffer readback found 933 pixels with motion above the test threshold.
