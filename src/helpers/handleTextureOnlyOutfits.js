import { chars } from "../config/chars.js";
import { config as cfg } from "../config/config.js";
import { cloneWithRenderTargets, loadTex } from "../utils/three-utils.js";
import { NO_OUTLINES } from "./outlines.js";

async function _switchTextures(instance, skin, cacheKeys, loadingEl, loadingCls) {
    let { folder, texPrefix, parts: newParts } = skin;
    instance.skin = { folder, texPrefix };
    texPrefix = `${cfg.TEXTURES_PATH}${folder}/${texPrefix}`;

    for (const mesh in cacheKeys)
        cacheKeys[mesh] = [`${folder}${cacheKeys[mesh]}`, `${instance.charOrOutfit}${cacheKeys[mesh]}`];

    if (instance.cachedMats[cacheKeys.mesh[0]]) {
        for (const mesh in cacheKeys)
            instance[mesh].material = instance.cachedMats[cacheKeys[mesh][0]];

        return;
    }

    loadingEl.classList.add(loadingCls);
    const mats = {};

    for (const mesh in cacheKeys) {
        mats[mesh] = cloneWithRenderTargets(
            instance.cachedMats[cacheKeys[mesh][1]] || [],
            ["depthTex", "eyesOverlay"],
            instance.renderTargetLookup,
            mesh !== "eyeOverlayMesh"
        );
    }

    for (const [i, part] of instance.activeChar.parts.entries()) {
        if (!newParts.includes(part)) continue;

        const mat = mats.mesh[i];
        mat.uniforms.base = { value: await loadTex(`${texPrefix}${part}_D.png`) };
        await _applyTextureOnlyOutfitUniforms(folder, part, mat, texPrefix);

        if (mats.outlineMesh[i] && !NO_OUTLINES.includes(part)) {
            mats.outlineMesh[i].uniforms.base = mat.uniforms.base;
            mats.outlineMesh[i].visible = mat.visible;
        }

        if (mats.eyeOverlayMesh[i]?.uniforms) {
            mats.eyeOverlayMesh[i].uniforms.base = mat.uniforms.base;
            mats.eyeOverlayMesh[i].visible = mat.visible;
        }
    }

    for (const mesh in cacheKeys) {
        instance[mesh].material = mats[mesh];
        instance.cachedMats[cacheKeys[mesh][0]] = mats[mesh];
    }
}

export async function handleTextureOnlyOutfits(instance, current, outfit, loadingEl, loadingCls) {
    if (/_\d+$/.test(current) || /_\d+$/.test(outfit)) return false;

    const cacheKeys = {
        "mesh": instance.useThreeMat,
        "outlineMesh": "Outlines",
        "eyeOverlayMesh": "EyeOverlay"
    };

    if (/-\d+$/.test(outfit)) {
        const skin = chars[instance.charOrOutfit].skins[outfit];
        await _switchTextures(instance, skin, cacheKeys, loadingEl, loadingCls);
        loadingEl.classList.remove(loadingCls);
        document.body.setAttribute("data-skin", skin.folder);
    } else {
        instance.skin = { folder: instance.charOrOutfit, texPrefix: instance.activeChar.texPrefix };

        for (const mesh in cacheKeys) {
            instance[mesh].material =  instance.cachedMats[`${instance.charOrOutfit}${cacheKeys[mesh]}`];

            for (const mat of instance[mesh].material)
                if (mat.uniforms) mat.uniforms.enableColorGrading.value = instance.bloomPass.enabled;
        }

        document.body.setAttribute("data-skin", instance.charOrOutfit);
    }

    instance.MouseDownActions.requestVoiceline(true, "");
    return true;
}

async function _applyTextureOnlyOutfitUniforms(outfit, part, mat, texPrefix) {
    const uniforms = mat.uniforms;

    switch (outfit) {
        case "Anna-2":
            switch (part) {
                case "Up":
                    uniforms.hasSubsurfaceColor.value = false;
                    break;
                case "Down":
                    uniforms.hasSkinSubsurfaceColor.value = false;
                    break;
                case "Tacet":
                case "Hat":
                case "HatAlpha":
                    mat.visible = false;
                    break;
            }
            break;
    }
}