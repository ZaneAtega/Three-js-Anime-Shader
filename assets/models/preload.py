import json
from pathlib import Path

CHAR = "Denia_2"
PRELOAD_AS = "<link rel=preload as="
TEXTURES_URL = "assets/models/textures/"

TEXTURES = [
    "T_HairNoise_M",
    "Face/Face_EarMask", "Face/Face_EyebrowsHET", "Face/Face_HET", "Face/T_FemaleMFace_SDF", # "Face/Face_OutlineMask",
    "Eyes/Eye_HET", "Eyes/T_HDMF_EM",
    "CharacterCubeMaps/T_MC_premake09_D"
]

if CHAR.startswith("Denia"):
    TEXTURES.extend(["T_Sparkle_SDF", "T_Wenli_10025", "T_Wenli_230046"])
    if CHAR == "Denia": TEXTURES.append("T_Fur_M")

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

mcs = []

for file in (Path.cwd() / "textures" / CHAR).iterdir():
    for tex, common_tex in OVERRIDES:
        if file.stem.endswith(tex):
            TEXTURES.remove(common_tex)
            break

    if file.suffix == ".json":
        with open(file, encoding="utf-8") as f:
            data = json.load(f)

        if mc := data.get("Textures", {}).get("MatCapTex", {}).get("ObjectPath"):
            mcs.append(f"{PRELOAD_AS}image href={TEXTURES_URL}{mc.split('Texture/')[-1][:-1]}png crossorigin>")

    html += f"{PRELOAD_AS}{'fetch' if file.suffix == '.json' else 'image'} href={TEXTURES_URL}{CHAR}/{file.name} crossorigin>"

html += ", ".join(set(mcs))

for tex in TEXTURES:
    html += f"{PRELOAD_AS}image href={TEXTURES_URL}{tex}.png crossorigin>"

if CHAR == "Denia_2":
    for file in (Path.cwd().parent.parent / "shaders" / "props" / "Denia").iterdir():
        html += f"{PRELOAD_AS}fetch href=shaders/props/Denia/{file.name} crossorigin>"

    for file in (base := Path.cwd() / "props" / "Denia").rglob("*"):
        if not file.is_file(): continue
        html += f"{PRELOAD_AS}{'fetch' if file.suffix != '.png' else 'image'} href=assets/models/props/Denia/{file.relative_to(base).as_posix()} crossorigin>"

print(html)