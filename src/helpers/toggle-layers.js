import { NO_OUTLINES } from "./outlines.js";
import { config as cfg } from "../config/config.js";
import { loadTex } from "../utils/three-utils.js";
import { meshCache } from "./prop-system.js";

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
    let cloth, olCloth;
    let up, upOrigTex, upAltTex;
    let furShells, furFins;
    let visible = false;

    async function init(parts, mats, olMats, skin, fur) {
        if (upOrigTex) return;

        const clothIdx = parts.indexOf("Cloth");
        cloth = mats[clothIdx];
        olCloth = olMats[clothIdx];
        olCloth.uniforms.visibilityMask = cloth.uniforms.visibilityMask;

        up = mats[parts.indexOf("Up")];
        upOrigTex = up.uniforms.base.value;
        upAltTex = await loadTex(`${cfg.TEXTURES_PATH}${skin.folder}/${skin.texPrefix}Up_D_Edited.png`);

        furShells = fur;
        furFins = mats[parts.indexOf("Fur")];
    }

    function toggle(flip = true) {
        if (!upOrigTex) return;

        if (!flip) visible = !visible;

        if (visible) {
            up.uniforms.base.value = upOrigTex;
            furShells.visible = furFins.visible = true;
            cloth.uniforms.useVisibilityMask.value = olCloth.uniforms.useVisibilityMask.value = false;
        } else {
            up.uniforms.base.value = upAltTex;
            furShells.visible = furFins.visible = false;
            cloth.uniforms.useVisibilityMask.value = olCloth.uniforms.useVisibilityMask.value = true;
        }

        visible = !visible;
        _requestVoiceline(true);
    };

    toggle.init = init;
    return toggle;
})();

const _toggleLayersShorekeeper = (() => {
    const STAGES = 5;
    const upMats = [];
    let bangs;
    let alpha;
    let butterfly = {};
    let stage = 0;

    async function init(parts, mats, olMats, skin) {
        if (alpha) return;

        for (const part of ["Up", "Up02"]) {
            const i = parts.indexOf(part);
            olMats[i].uniforms.visibilityMask = mats[i].uniforms.visibilityMask;
            upMats.push(mats[i], olMats[i]);
        }

        bangs = mats[parts.indexOf("Bangs")];
        alpha = mats[parts.indexOf("Alpha")];

        butterfly.mesh = meshCache["ShorekeeperEShouanrenHudieMd10011"];
        butterfly.root = butterfly.mesh.skeleton.getBoneByName("Root");
        butterfly.origZ = butterfly.root.position.z;
    }

    function toggle(advance = true) {
        if (!alpha) return;

        if (advance)
            stage = (stage + 1) % STAGES

        if (stage > 1)
            butterfly.mesh.visible = false;

        switch (stage) {
            case 1:
                for (const mat of upMats) mat.uniforms.useVisibilityMask.value = true;
                bangs.uniforms.disableHairHighlights.value = true;
                butterfly.root.position.z -= 0.875 / 100;
                _requestVoiceline(true);
                break;
            case 2:
                _requestVoiceline(true);
                break;
            case 3:
                for (const mat of upMats) mat.visible = false;
                _requestVoiceline(true, "toggleClothing");
                break;
            case 4:
                alpha.visible = false;
                _requestVoiceline(true, "toggleClothing");
                break;
            case 0:
                for (const mat of upMats) {
                    mat.uniforms.useVisibilityMask.value = false;
                    mat.visible = true;
                }

                butterfly.mesh.visible = true;
                butterfly.root.position.z = butterfly.origZ;

                bangs.uniforms.disableHairHighlights.value = false;
                alpha.visible = true;

                _requestVoiceline(true);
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