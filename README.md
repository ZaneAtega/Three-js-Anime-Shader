I wanted an anime-style shader that runs on the web but couldn't find one anywhere... So I wrote my own :P

Note: Assets are downloaded on the first visit. Once cached, pages load in just 1–2 seconds on PC.

<p align="center"><img width="882" height="496" alt="" src="https://github.com/user-attachments/assets/f130fcb9-19da-4e39-a179-4a10cef8371f" /></p>
<p align="center"><img width="882" height="496" alt="Anime-Style Shading of 3D Models (Three.js / GLSL)" src="https://github.com/user-attachments/assets/bbe37d8e-e136-4959-802f-5cad2b658180" /></p>
<p align="center"><img width="882" height="496" alt="" src="https://github.com/user-attachments/assets/1d1d01bc-e15c-4098-b6d7-9811f6119798" /></p>
<p align="center"><img width="882" height="496" alt="Anime-Style Shading of 3D Models (Three.js / GLSL)" src="https://github.com/user-attachments/assets/b3c0a442-f0d2-4413-adcc-02201e57c9e7" /></p>
<p align="center"><img width="882" height="496" alt="Denia's Black Hole Effect (Three.js / GLSL Anime Shader)" src="https://github.com/user-attachments/assets/51107041-0962-47af-8751-780d2c8cc874" /></p>
<details>
<summary>Clothing Toggles</summary>
<p align="center"><img width="882" height="496" alt="Anime-Style Shading of 3D Models (Three.js / GLSL)" src="https://github.com/user-attachments/assets/b69c2b48-67ce-4981-bf3c-b047fc601fab" /></p>
</details>
<details>
<summary>Shorekeeper's Blue "Flaming" Butterfly</summary>
<p align="center"><img width="882" height="496" alt="Shorekeeper's Butterfly (Three.js / GLSL Anime Shader" src="https://github.com/user-attachments/assets/8d5698de-22f2-431a-915c-6a80ad2f88d4" /></p>
</details>
<details>
<summary>Denia's Arms and Legs</summary>
<p align="center"><img width="882" height="498" alt="Denia's Legs (Three.js Anime Shader)" src="https://github.com/user-attachments/assets/b17b7b0a-abbd-4a22-87bd-8d53109a879a" /></p>
</details>

## Characters
These links are just shortcuts. You can freely switch between characters and outfits anytime.
- [Aemeath](https://zaneatega.github.io/Three-js-Anime-Shader?char=aemeath)
- [Anna](https://zaneatega.github.io/Three-js-Anime-Shader?char=anna)
    - [Default Outfit](https://zaneatega.github.io/Three-js-Anime-Shader?char=anna)
    - Eclipse Phantom
- [Augusta](https://zaneatega.github.io/Three-js-Anime-Shader?char=augusta)
- [Denia](https://zaneatega.github.io/Three-js-Anime-Shader?char=denia)
    - [Default Outfit](https://zaneatega.github.io/Three-js-Anime-Shader?char=denia)
    - [Breakdown Form](https://zaneatega.github.io/Three-js-Anime-Shader?char=denia_2)
    - [Solar5 Outfit](https://zaneatega.github.io/Three-js-Anime-Shader?char=denia_3)
    - [White Dress](https://zaneatega.github.io/Three-js-Anime-Shader?char=denia_4)
- [Galbrena](https://galbrena.vercel.app)
    - [Default Outfit](https://galbrena.vercel.app)
    - Angel
- [Iuno](https://zaneatega.github.io/Three-js-Anime-Shader?char=iuno)
- [Shorekeeper](https://zaneatega.github.io/Three-js-Anime-Shader?char=shorekeeper)

## Shader Features

- **Nov. 9, 2025** (Initial commit):
    - Inverted Hull Outlines (see **12/17/26** for the current implementation)
    - SDF-Based Anime Face Shadows (see **12/20/26** for the current implementation)
    - Blinn-Phong Specular
    - Fresnel
    - Rim Lighting
    - Time-of-Day Palettes: separate tints for light, rim, ambient, and shadow, with adjustable strength
    - GT Tonemapping
    - Post-processing Bloom using `UnrealBloomPass`
- **05/29/26:** Stylized metallic matcap lookup using combined view and light reflection vectors instead of view-space normals
- **11/11/26:**
    - **Shadows:** A smoothstep over half-Lambert, where the main texture's alpha enforces baked occlusion and multiplies in solid shadows, with `SolidShadowProcess` controlling how much alpha is needed to reach full shadow and `SolidShadowWidth` controlling the transition.
    - **Hair Shading:** A smoothstep over half-Lambert, where WuWa's `ShadowProcess` and `ShadowWidth` set position and transition width, with HM.g and shadow offset parameters shifting the shadow edge.
    - **Hair Highlights:** Three bands positioned by HN.g and shifted by camera pitch and grazing angle, with colors from a ramp.
        - Masking: HM.r or HM.b and rim, with strength blending from `HighlightColorIntensity` in light and `_Dark` in shadow
        - `ScaleArea` makes the bands wider and softer or narrower and sharper depending on viewing angle, never going below `Scale`.
        - To break up a band's uniform appearance, two noise layers sampled along HN.r distort its boundary, with separate offsets above and below its center.
        - Older character models simply use HM.r attenuated by shadow and modulated by `NdotV`
- **11/12/26:**
    - Eye depth using view-dependent, EM-masked UV displacement
    - Subsurface Scattering: A light-to-shadow transition band with separate colors for skin and non-skin regions
- **11/13/26:** Replace Fresnel-based rim lighting with screen-space rim lighting
- **11/29/26:** View-driven see-through bangs by rendering the face to a buffer and sampling in screen space; HET textures are used to control facial region visibility
- **12/05/26:** Allow materials to use transparency based on WuWa's `UseMainTexA` flag
- **12/16/26:** Bangs shadows using screen-space offset along light direction, then depth comparison
- **12/17/26:** Revamped Outlines
    - Extrudes along the normalized XY of the view-space normal instead of the full 3D normal
    - Width: `OutlineWidth`, `MinWidth`, vertex color G channel, distance scaling
    - Blends WuWa's `OutlineColor` and `OutlineColorTint` with my Color Burn approach
    - Note: This is my own take, not derived from however WuWa does it
- **12/19/26:**
    - Hats and other headwear use screen-space ray marching to cast shadows
    - Multiple shadow contributions accumulate to produce deeper shadows where they overlap (e.g., face, bangs, and hat shadows)
- **12/20/26:** Face shadows use an SDF texture, mirroring UVs and blending between the R and A channels based on the light direction relative to the head's right and forward axes
- **12/30/26:** Fur Shells and Fins
- **Character-Specific Effects:** Aemeath's Heart, Denia's Arms and Legs, Denia's Black Hole, Denia's Hair Sparkles, Shorekeeper's Blue "Flaming" Butterfly

## Usage
Refer to `src/` and `shaders/` for implementation details

## License
Just show me what you're making with it! (credits appreciated)

## References
- [Mayacoda](https://www.maya-ndljk.com/blog/threejs-basic-toon-shader) - Vertex & Fragment Shaders Foundation
- [LoBeyJon - Anime Face Shadow in Unity URP](https://www.youtube.com/watch?v=LKR1ITdOeKM)
- [encore.moe](https://encore.moe/)
    - Hair Shading
    - Depth-Based Edge Detection
    - Fur
    - Helped me figure out how some textures are meant to be used
- [Phoebe Face Lab](https://phoebe-face-lab.vercel.app/) - See-Through Bangs
- [Jonn](https://wheresjonn.gumroad.com/) - Went over his shader in Blender to get a general idea of how Denia's arms and legs worked
- [丁不是三分仪](https://www.aplaybox.com/details/model/rkhv9hm79ei0) - I used their Aemeath Blender project as a reference for the heart's Parallax Occlusion Mapping
- Claude
    - Shorekeeper's Butterfly
    - [Denia's Black Hole](https://github.com/ZaneAtega/Denia-Black-Hole)
- Game Assets: HoyoToon, sentination1999, encore.moe, & startorch.academy - Saved me quite a bit of time compared to digging through game files in FModel
