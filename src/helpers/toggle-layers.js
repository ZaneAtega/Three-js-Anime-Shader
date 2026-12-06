import { config as cfg } from "../config/config.js";
import { NO_OUTLINES } from "../helpers/helpers.js";
import { loadTex } from "../utils/three-utils.js";

const _stages = {};
let _requestVoiceline;

export const setVoiceCallback = fn => _requestVoiceline || (_requestVoiceline = fn);

export function toggleLayers(layers, charOrOutfit, parts, mats, outlineMats) {
    if (layers?.length < 1) return;

    const stage = _stages[charOrOutfit] ?? 0;
    const next = stage >= layers.length ? 0 : stage + 1;
    _stages[charOrOutfit] = next;

    for (const [j, layer] of layers.entries()) {
        for (const part of layer.parts) {
            const i = parts.indexOf(part);
            if (i === -1) continue;

            mats[i].visible = j >= next;

            if (!NO_OUTLINES.includes(part))
                outlineMats[i].visible = j >= next;
        }
    }

    _requestVoiceline(true, layers[stage]?.toggleClothing ? "toggleClothing" : "");
}

const _toggleLayersDenia = (() => {
    let cloth;
    let olCloth;
    let up;
    let upOrigTex;
    let upAltTex;
    let fur;
    let visible = false;

    async function init(parts, mats, olMats, skin) {
        if (upOrigTex) return;

        const clothIdx = parts.indexOf("Cloth");
        cloth = mats[clothIdx];
        olCloth = olMats[clothIdx];

        up = mats[parts.indexOf("Up")];
        fur = mats[parts.indexOf("Fur")];

        const texPrefix = `${cfg.TEXTURES_PATH}${skin.folder}/${skin.texPrefix}`;

        upOrigTex = up.uniforms.base.value;
        upAltTex = await loadTex(`${texPrefix}Up_D_Edited.png`);

        cloth.uniforms.visibilityMask = { value: await loadTex(`${texPrefix}Cloth_HairBow_VisibilityMask.png`, false) };
        olCloth.uniforms.visibilityMask = cloth.uniforms.visibilityMask;
    }

    function toggle() {
        if (visible) {
            up.uniforms.base.value = upOrigTex;
            fur.visible = true;
            cloth.uniforms.hasVisibilityMask.value = olCloth.uniforms.hasVisibilityMask.value = false;
        } else {
            up.uniforms.base.value = upAltTex;
            fur.visible = false;
            cloth.uniforms.hasVisibilityMask.value = olCloth.uniforms.hasVisibilityMask.value = true;
        }

        visible = !visible;
        _requestVoiceline(true);
    };

    toggle.init = init;
    return toggle;
})();

const _toggleLayersShorekeeper = (() => {
    const STAGES = 4;
    const upMats = [];
    let alpha;
    let stage = 0;

    async function init(parts, mats, olMats, skin) {
        if (alpha) return;

        for (const part of ["Up", "Up02"]) {
            const i = parts.indexOf(part);
            upMats.push(mats[i], olMats[i]);
        }

        alpha = mats[parts.indexOf("Alpha")];

        const veilMask = { value: await loadTex(`${cfg.TEXTURES_PATH}${skin.folder}/${skin.texPrefix}Veil_VisibilityMask.png`, false) };
        for (const mat of upMats) mat.uniforms.visibilityMask = veilMask;
    }

    function toggle() {
        stage = (stage + 1) % STAGES;

        switch (stage) {
            case 0:
                for (const mat of upMats) {
                    mat.uniforms.hasVisibilityMask.value = false;
                    mat.visible = true;
                }
                alpha.visible = true;
                _requestVoiceline(true);
                break;
            case 1:
                for (const mat of upMats) mat.uniforms.hasVisibilityMask.value = true;
                _requestVoiceline(true);
                break;
            case 2:
                for (const mat of upMats) mat.visible = false;
                _requestVoiceline(true, "toggleClothing");
                break;
            case 3:
                alpha.visible = false;
                _requestVoiceline(true, "toggleClothing");
                break;
        }
    };

    toggle.init = init;
    return toggle;
})();

export const customToggleLayers = {
    "Denia": _toggleLayersDenia,
    "Shorekeeper": _toggleLayersShorekeeper
};