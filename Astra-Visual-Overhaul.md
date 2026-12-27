# Photorealism pass for GPT-6.3 Astra in Codex

Perform a production-quality graphics overhaul of the existing project. Work directly in the repository, implement the changes, run the application, inspect rendered frames and iterate. I want a conspicuous improvement in ordinary gameplay at the default settings. Aim for the impression of a real place photographed by a real camera, including when the camera moves. Preserve the project's identity, layout, gameplay, controls, UI, save compatibility and supported platforms. Preserve any intentionally stylised subjects that the project explicitly requires.

You have latitude to replace weak visual implementations, build asset-processing tools, author shaders and substantially rebuild the scenery. Keep the current engine and use its strongest suitable native features. Where the engine lacks a needed feature, implement a targeted equivalent. Adapt the following to the actual scene. Do not introduce vehicles, weather, plants, grime or other content purely because an example mentions them.

## 1. Find what makes THIS scene look synthetic

Read relevant project instructions and inspect the active render path, quality defaults, scene construction, assets and build commands. Confirm which code actually draws the shipped view. Preserve unrelated work. Start the application before editing where possible.

Create a reproducible capture setup. Lock scene seed, simulation time, camera transform, FOV, lighting state, output resolution and render scale for comparisons. Capture at least three representative views, including the ordinary player view, a close surface at a grazing angle and a view showing depth. Include difficult lighting if present. Record a short repeatable camera move for temporal checks. Save baselines outside the shipping bundle.

Look at the actual pixels. Rank the five most obvious giveaways by screen area, contrast and time visible. Name the object or region, the defect, the likely cause and a concrete test for success. Check the image at thumbnail size for light and depth, then at 100% for surface scale, edges, contact, repetition and aliasing. Inspect the default view before any cinematic camera.

An existing PBR material, shadow map, reflection probe or tone mapper does not establish visual quality. Verify what supplies its data, what reaches the shader and how the result looks. If a large part of the frame is a uniform plane, repeated primitive or unconvincing silhouette, treat that as a primary task. Begin implementation immediately after diagnosis.

## 2. Rebuild one representative view to finished quality

Choose the ordinary view that exposes the most weaknesses. Improve it through the following passes. Capture and inspect intermediate results so you can distinguish changes in lighting, geometry, materials and post-processing. Implement reusable systems that work as the player moves.

### A. Establish a coherent lighting environment

- Choose a specific real lighting condition consistent with the scene. Establish the dominant light's direction, angular size, colour, relative intensity and exposure. Make the brightest visible source agree with the direction of cast shadows and specular reflections.
- Outdoors, unify sun, sky radiance, diffuse skylight, environmental specular, horizon and aerial perspective. Use a physically based atmosphere with Rayleigh and Mie scattering where suitable, or a matched HDR sky and calibrated haze. Give clouds lit volume, varied coverage and convincing scale. Cache scattering or amortise cloud evaluation when expensive.
- Indoors, identify how light enters through openings and practical fixtures. Use baked or dynamic indirect illumination, local probes, plausible bounce colours, occlusion and natural falloff. Avoid filling every dark region with a uniform ambient term. Preserve shadow detail without washing out the scene.
- Use linear lighting, correct texture colour spaces, adequate HDR precision, one intentional tone-mapping stage and one display conversion. Inspect highlights near light sources and detail inside shadows. Keep exposure stable through movement.
- Make shadows stable at the scale of the scene. For large worlds consider camera-relative, texel-snapped cascades with distance-appropriate filtering and bias. For small spaces spend resolution on visible contacts. Check moving objects, thin features and corners for detachment, acne and leaks. Add restrained contact occlusion primarily to indirect light. Avoid broad black halos.
- Establish foreground, middle distance and background through overlap, changing contrast, atmospheric depth and recognisable scale cues. Avoid uniform fog that hides unfinished scenery.

### B. Replace generic surfaces with convincing materials

- Inventory the surfaces occupying most of the screen. Obtain high-quality, locally bundled, appropriately licensed scanned materials where permitted. Check Poly Haven and ambientCG for suitable CC0 sets. Verify each source and record its licence. Use supplied assets where appropriate. If remote assets are unavailable, author local material maps with specific physical structure and inspect the result. No runtime dependency on an asset website.
- Build a repeatable import or baking step when useful. Handle base colour, tangent normals, roughness, occlusion, height and metalness according to their actual meanings. Validate normal orientation, channel packing, colour spaces, texture filtering and mipmaps. Use real-world dimensions for mapping. Remove baked directional light from albedo where needed.
- Give each dominant surface three scales. At metres to tens of metres, show construction, use, drainage, weathering or broad colour variation. At centimetres, show joints, fibres, chips, seams, grain or aggregate. At millimetres, use normals and roughness to break up grazing highlights. Adjust scales for the subject.
- Break tiling with compatible samples at different rotations and scales, stochastic mapping or macro masks. Respect directional grain, coursing and manufactured alignment. Use world or object-space projection on unwrapped geometry where appropriate. Keep textures anchored while objects move.
- Derive variation from causes. Put wear along actual travel paths, dust in sheltered recesses, fading on exposed faces, moisture in depressions and seams where parts were assembled. Correlate albedo, roughness and normal changes. Preserve clean areas. Random noise over everything looks synthetic.
- Treat boundaries as authored features. Show how surfaces meet, overlap, erode, collect debris, compress or terminate. Blend using shared masks for both geometry placement and material shading. Inspect transitions from eye height and at grazing angles.

### C. Fix geometry, density and scenery

- Replace conspicuous primitive silhouettes and cloned props. Add thickness, bevels that catch highlights, convincing junctions, supports, recesses and construction detail at the actual viewing distance. Use geometry where it affects silhouette, parallax or shadow. Bake detail that is too small to justify geometry.
- Populate near, middle and far distances with different levels of detail. Build coherent groups, gaps, focal points and local variations. Use deterministic placement constrained by slope, height, exposure, material, usage and clearance. Prevent floating, intersections, uniform spacing and obvious repeats. Keep gameplay geometry aligned.
- For vegetation, distinguish species and growth habit. Use tapered trunks, branching structure, scanned cutout leaf clusters, varied crown silhouettes, leaf transmission, shaded interiors and believable roots. Add a ground layer of blades, small plants or litter where appropriate. Share density and colour masks with the underlying terrain. Animate broad gusts and finer motion coherently. Preserve coverage in mipmaps and transition to cheaper distant forms without popping.
- For constructed environments, apply the same attention to panel depth, trims, door reveals, fittings, utilities, fasteners, furniture, soft furnishings and material joins. Let the use of the space determine what belongs there. Preserve visual hierarchy and clear paths.
- For the main subject, separate real material classes. Paint, bare metal, glass, rubber, fabric and plastic need different responses to the same light. Make reflective surfaces reveal the surrounding scene. Check silhouette and highlights under a moving light or camera.

### D. Make the environment respond

- Use local reflection captures, probes, planar reflections, screen-space techniques or ray tracing according to geometry and budget. Check that a nearby bright or coloured object appears where expected as the camera moves. Provide fallbacks for missing screen information. Exclude recursive captures and avoid self-reflection artefacts.
- Where wetness belongs, distinguish damp pores, a thin film and pooled water. Vary roughness, normal response and reflected detail by depth. Use the same spatial data for visible effects and interactions. Keep dry materials convincing in their own right.
- Tie secondary movement, particles and marks to actual events, light direction and surfaces. Integrate them with depth and atmospheric attenuation. Keep them local, short-lived where appropriate and proportionate to scale.

### E. Finish the image

Use restrained highlight roll-off, antialiasing, subtle grading and only motivated optical effects. Apply bloom to genuinely bright sources. Keep UI crisp. Avoid heavy depth of field, exaggerated saturation, crushed shadows, fake sharpness and global haze. Disable decorative post effects temporarily. The underlying scene must still have convincing light, geometry, material separation and depth.

## 3. Inspect, correct and propagate

Return to the identical baseline views. Compare side by side. For each original defect, identify the visible change and what still gives the scene away. Inspect a moving sequence for shimmering foliage, swimming textures, shadow crawl, temporal ghosting, reflection lag and LOD transitions. Move away from the chosen camera and inspect an unplanned angle.

Do at least one corrective implementation pass driven by the new frames. If the result is mainly a different colour grade, darker shadows or extra bloom, return to the dominant surfaces, geometry and lighting. If one region still reads as a prototype, identify why and fix it before polishing minor effects.

Propagate the finished systems across the other environments, times of day and quality settings. Give each location its own lighting and material choices. Preserve the quality of the default experience. Do not hide the improvement in a photo mode, an unused shader, a hand-picked camera or an impractical preset.

## 4. Keep it playable and prove the result

Measure comparable before/after frame times at a fixed resolution, route and quality setting. Record hardware and render scale. Check draw calls, memory, load time and CPU/GPU bottlenecks where available. Use instancing, culling, mipmaps, compressed maps, stable LODs, simplified secondary views, cached lighting, staggered probe updates and reduced-resolution passes as justified. Reduce invisible work first. Disclose any resolution or quality tradeoff.

Run the project's build and regression checks. Test a clean launch, scene changes and repeated restarts. Inspect logs for missing assets, shader failures and resource leaks. Verify the production build includes the new assets. Keep source and licence records and document how to regenerate processed assets.

Deliver the working changes, matched before/after captures, a short account of which changes made the largest visible difference, measured performance and remaining defects. If rendering is unavailable, implement every feasible improvement, supply reproducible capture commands and state which visual checks remain unverified. Never present generated concept art, a successful build or a list of techniques as proof of the final appearance.
