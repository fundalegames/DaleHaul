# Environment assets

The following [Poly Haven assets](https://polyhaven.com/license) are distributed under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Asset | Author | Local use in `scans.js` |
| --- | --- | --- |
| [Boulder 01](https://polyhaven.com/a/boulder_01) | Rico Cilliers | 590-triangle stone with baked vertex colours |
| [Tree Stump 01](https://polyhaven.com/a/tree_stump_01) | Rob Tuytel | 379-triangle stump and exposed roots at the foot of nearby trees |
| [Dead Tree Trunk 02](https://polyhaven.com/a/dead_tree_trunk_02) | Jenelle van Heerden and Rico Cilliers | 630-triangle fallen trunk |
| [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Rico Cilliers | Cropped colour, trunk normal and leaf textures |

The source glTF buffers and 1K diffuse maps were obtained from the [Poly Haven asset copies in MMORPG](https://github.com/alvaro19jnl/MMORPG/tree/main/assets/polyhaven). Tree Small 02 textures came from [driVR](https://github.com/einhar1/driVR/tree/main/assets/environment/tree). Only the listed assets are used.

Meshes were welded and reduced with quadric decimation. The arrays contain millimetre positions, sRGB vertex colours and triangle indices. The three texture tiles are base64 RGB8, unpacked into local data textures for offline use. The leaf cutout is derived from the foliage texture. Living tree trunks, branches and crowns are generated in `src/land.js` and assembled with these parts. They are hybrid trees, not full photogrammetry captures of standing trees.

The bundled Three.js r94 library carries the MIT notice in `three.js`. Ubuntu fonts are covered by `Ubuntu-LICENCE`.

## Astra materials

Rebuild with Python, Pillow, NumPy, OpenCV and curl using `python3 tools/bake.py`. Exact inputs and SHA-256 digests are in [the manifest](../tools/inputs.json). The processed archives load offline. [ambientCG CC0](https://docs.ambientcg.com/license/) materials are [Grass004](https://ambientcg.com/view?id=Grass004) and [Asphalt026C](https://ambientcg.com/view?id=Asphalt026C). The following assets use the [Poly Haven CC0 licence](https://polyhaven.com/license).

- [farm_field](https://polyhaven.com/a/farm_field) by Dimitrios Savva, Jarod Guest
- [farm_field_puresky](https://polyhaven.com/a/farm_field_puresky) by Dimitrios Savva, Jarod Guest
- [kloofendal_48d_partly_cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy) by Greg Zaal
- [kloofendal_48d_partly_cloudy_puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) by Greg Zaal, Jarod Guest
- [wasteland_clouds](https://polyhaven.com/a/wasteland_clouds) by Sergej Majboroda
- [wasteland_clouds_puresky](https://polyhaven.com/a/wasteland_clouds_puresky) by Jarod Guest, Sergej Majboroda
- [aerial_asphalt_01](https://polyhaven.com/a/aerial_asphalt_01) by Rob Tuytel
- [aerial_grass_rock](https://polyhaven.com/a/aerial_grass_rock) by Rob Tuytel
- [asphalt_04](https://polyhaven.com/a/asphalt_04) by Jenelle van Heerden, Sergej Majboroda
- [castle_wall_slates](https://polyhaven.com/a/castle_wall_slates) by Rob Tuytel
- [gravel](https://polyhaven.com/a/gravel) by Dimitrios Savva
- [gravel_floor](https://polyhaven.com/a/gravel_floor) by Jenelle van Heerden, Matterfield
- [gravel_floor_04](https://polyhaven.com/a/gravel_floor_04) by Charlotte Baglioni
- [jolcham_oak_bark_01](https://polyhaven.com/a/jolcham_oak_bark_01) by Charlotte Baglioni
- [painted_plaster_wall](https://polyhaven.com/a/painted_plaster_wall) by Amal Kumar
- [red_bricks_04](https://polyhaven.com/a/red_bricks_04) by Rob Tuytel
- [roof_slates_03](https://polyhaven.com/a/roof_slates_03) by Rob Tuytel
- [rough_wood](https://polyhaven.com/a/rough_wood) by Rob Tuytel
- [fir_tree_01](https://polyhaven.com/a/fir_tree_01) by Rob Tuytel, Rico Cilliers
- [grass_medium_01](https://polyhaven.com/a/grass_medium_01) by Rob Tuytel, Rico Cilliers
- [nettle_plant](https://polyhaven.com/a/nettle_plant) by Rob Tuytel, Rico Cilliers
- [shrub_01](https://polyhaven.com/a/shrub_01) by Rico Cilliers
- [shrub_04](https://polyhaven.com/a/shrub_04) by Rico Cilliers
