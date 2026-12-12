I wanted an anime-style shader that runs on the web but couldn't find one anywhere... So I wrote my own :P

Assets are downloaded on the first visit. Once cached, pages load in just 1–2 seconds on PC.

Note: Some phone models can't display screen-space rim lighting properly. Try adding [?rim_compat=true](https://zaneatega.github.io/Three-js-Anime-Shader?rim_compat=true) to the URL if you're affected to fall back to Fresnel-based rim lighting.

<p><img width="1360" height="768" alt="Anime-Style Shading of 3D Models (Three.js / GLSL)" src="https://github.com/user-attachments/assets/6b6ed6ed-b955-47a1-b9fa-3dd66981dd4f" /></p>
<p><img width="1360" height="768" alt="Anime-Style Shading of 3D Models (Three.js / GLSL)" src="https://github.com/user-attachments/assets/758f01bf-4cb7-49e5-a978-b7e987a93543" /></p>
<p align="center"><img width="882" height="498" alt="Denia's Legs (Three.js Anime Shader)" src="https://github.com/user-attachments/assets/b17b7b0a-abbd-4a22-87bd-8d53109a879a" /></p>
<p align="center">Clothing Toggles</p>
<p align="center"><img width="882" height="496" alt="Anime-Style Shading of 3D Models (Three.js / GLSL)" src="https://github.com/user-attachments/assets/9da572e3-ff02-4a55-98c6-2e397f5f324b" /></p>
<p align="center"><img width="882" height="496" alt="Shorekeeper's Butterfly (Three.js / GLSL Anime Shader)" src="https://github.com/user-attachments/assets/8e543fcc-109f-4f11-b4ae-dad3cfad4d91" /></p>

## Characters
These links are just shortcuts. You can freely switch between characters and outfits anytime.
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
