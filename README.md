I wanted an anime-style shader that runs on the web but couldn't find one anywhere... So I wrote my own :P

Note: Assets are downloaded on the first visit. Once cached, pages load in just 1–2 seconds on PC.

<p><img width="1360" height="768" alt="Anime-Style Shading of 3D Models (Three.js / GLSL)" src="https://github.com/user-attachments/assets/6b6ed6ed-b955-47a1-b9fa-3dd66981dd4f" /></p>
<p><img width="1360" height="768" alt="Anime-Style Shading of 3D Models (Three.js / GLSL)" src="https://github.com/user-attachments/assets/758f01bf-4cb7-49e5-a978-b7e987a93543" /></p>
<p align="center"><img width="882" height="498" alt="Denia's Legs (Three.js Anime Shader)" src="https://github.com/user-attachments/assets/b17b7b0a-abbd-4a22-87bd-8d53109a879a" /></p>
<p align="center">Clothing Toggles</p>
<p align="center"><img width="882" height="498" alt="Anime-Style Shading of 3D Models (Three.js / GLSL)" src="https://github.com/user-attachments/assets/54e51c6a-b40d-4234-8ed9-182726b49d7e" /></p>
<details>
    <summary>Shorekeeper's Blue "Flaming" Butterfly</summary>
    <p align="center"><img width="882" height="498" alt="Shorekeeper's Butterfly (Three.js / GLSL Anime Shader)" src="https://github.com/user-attachments/assets/77ab581e-20fd-4057-b89e-83a7cda1fba7" /></p>
</details>

## Characters
These links are just shortcuts. You can freely switch between characters and outfits anytime.
- [Augusta](https://zaneatega.github.io/Three-js-Anime-Shader?char=augusta)
- [Denia](https://zaneatega.github.io/Three-js-Anime-Shader?char=denia)
    - [Default Outfit](https://zaneatega.github.io/Three-js-Anime-Shader?char=denia)
    - [Breakdown Form](https://zaneatega.github.io/Three-js-Anime-Shader?char=denia_2)
    - [Solar5 Outfit](https://zaneatega.github.io/Three-js-Anime-Shader?char=denia_3)
    - [White Dress](https://zaneatega.github.io/Three-js-Anime-Shader?char=denia_4)
- [Galbrena](https://zaneatega.github.io/Three-js-Anime-Shader?char=galbrena)
    - [Default Outfit](https://zaneatega.github.io/Three-js-Anime-Shader?char=galbrena)
    - Angel
- [Iuno](https://zaneatega.github.io/Three-js-Anime-Shader?char=iuno)
- [Shorekeeper](https://zaneatega.github.io/Three-js-Anime-Shader?char=shorekeeper)

## Compatibility URLs
| URL | Rim Lighting | Outlines | Comments |
|:---:|:---:|:---:|:---:|
| [Default](https://zaneatega.github.io/Three-js-Anime-Shader) | Screen-Space | ✅ | Intended appearance |
| [?outlines=false](https://zaneatega.github.io/Three-js-Anime-Shader?outlines=false) | Screen-Space | ❌ | For a few mobile devices |
| [?rim_compat=true](https://zaneatega.github.io/Three-js-Anime-Shader?rim_compat=true) | Fresnel | ✅ | For fewer mobile devices |
| [?outlines=false&rim_compat=true](https://zaneatega.github.io/Three-js-Anime-Shader?outlines=false&rim_compat=true) | Fresnel | ❌ | Likely unnecessary; in my testing across different mobile devices, only one or the other had issues, but never both. |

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
    - Helped me figure out how some textures are meant to be used
- [Phoebe Face Lab](https://phoebe-face-lab.vercel.app/) - See-Through Bangs
- [Jonn](https://wheresjonn.gumroad.com/) - Went over his shader in Blender to get a general idea of how Denia's arms and legs worked
- Claude - Shorekeeper's Butterfly: I gave it the game's textures and JSON material configurations, and it used those to figure out how the effect worked and put together a standalone demo. Impressive. Very nice. I was left with the comparatively boring job of creating the system for adding and managing character props.
- Game Assets: HoyoToon, sentination1999, encore.moe, & startorch.academy - Saved me quite a bit of time compared to digging through game files in FModel
