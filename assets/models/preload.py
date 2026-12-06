from pathlib import Path

CHAR = "Denia"
PRELOAD_AS = "<link rel=preload as="
TEXTURES_URL = "assets/models/textures/"

TEXTURES = [
    "T_HairNoise_M",
    "Face/Face_EyebrowsHET", "Face/Face_HET", "Face/Face_OutlineMask", "Face/T_FemaleMFace_SDF",
    "Eyes/Eye_HET", "Eyes/T_HDMF_EM",
    "CharacterCubeMaps/T_MC_premake_D"
]

if CHAR.startswith("Denia"):
    TEXTURES.extend(["T_Sparkle_SDF", "T_Wenli_10025", "T_Wenli_230046", "T_Fur_M"])

OVERRIDES = (
    ("EyebrowsHET", "Face/Face_EyebrowsHET"),
    ("Face_HET", "Face/Face_HET"),
    ("Eye_HET", "Face/Eye_HET")
)

html = (
    f"{PRELOAD_AS}image href=assets/chibi/{CHAR}-Chibi-Wuthering-Waves.webp>"
    f"{PRELOAD_AS}fetch href=assets/models/{CHAR}.fbx crossorigin>"
    f"{PRELOAD_AS}fetch href=assets/models/tangents/{CHAR}.bin crossorigin>"
)

for file in (Path.cwd() / "textures" / CHAR).iterdir():
    for tex, common_tex in OVERRIDES:
        if file.stem.endswith(tex):
            TEXTURES.remove(common_tex)
            break

    html += f"{PRELOAD_AS}{'fetch' if file.suffix == '.json' else 'image'} href={TEXTURES_URL}{CHAR}/{file.name} crossorigin>"

for tex in TEXTURES:
    html += f"{PRELOAD_AS}image href={TEXTURES_URL}{tex}.png crossorigin>"

print(html)