import { chars } from "../config/chars.js";
import { config as cfg } from "../config/config.js";
import { cloneWithRenderTargets, loadTex } from "../utils/three-utils.js";
import { NO_OUTLINES } from "./outlines.js";
import { updatePalette } from "./helpers.js";

const uniformsTextures = { base: "D", nrm: "N", ftm: "FTM", idMap: "ID" };

async function _warmCache(parts, texPrefix) {
    const urls = [];

    for (const part of parts)
        for (const suffix of Object.values(uniformsTextures))
            urls.push(`${texPrefix}${part}_${suffix}.png`);

    await Promise.all(urls.map(url => new Promise(resolve => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = img.onerror = resolve;
        img.src = url;
    })));
}

async function _switchTextures(instance, skin, cacheKeys, loadingEl, loadingCls) {
    let { folder, texPrefix, parts: newParts } = skin;
    instance.skin = { folder, texPrefix };
    texPrefix = `${cfg.TEXTURES_PATH}${folder}/${texPrefix}`;

    for (const mesh in cacheKeys)
        cacheKeys[mesh] = [`${folder}${cacheKeys[mesh]}`, `${instance.charOrOutfit}${cacheKeys[mesh]}`];

    if (instance.cachedMats[cacheKeys.mesh[0]]) {
        for (const mesh in cacheKeys) {
            instance[mesh].material = instance.cachedMats[cacheKeys[mesh][0]];

            for (const mat of instance[mesh].material)
                if (mat.uniforms) mat.uniforms.enableColorGrading.value = instance.bloomPass.enabled;
        }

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

    await _warmCache(newParts, texPrefix);

    for (const [i, part] of instance.activeChar.parts.entries()) {
        if (!newParts.includes(part)) continue;

        const mat = mats.mesh[i];
        const outlineMat = !NO_OUTLINES.includes(part) ? mats.outlineMesh[i] : null;
        const eyeOverlayUniforms = mats.eyeOverlayMesh[i]?.uniforms;

        if (await _applyTextureOnlyOutfitUniforms(folder, part, mat, texPrefix)) {
            if (outlineMat) outlineMat.visible = mat.visible;
            if (eyeOverlayUniforms) mats.eyeOverlayMesh[i].visible = mat.visible;
            continue;
        }

        for (const [u, suffix] of Object.entries(uniformsTextures)) {
            if (!mat.uniforms[u]?.value) continue;

            const path = `${texPrefix}${part}_${suffix}.png`;
            const tex = u === "base" ? await loadTex(path) : await loadTex(path, false);
            if (!tex) continue;

            mat.uniforms[u].value = tex;
            if (outlineMat) outlineMat.uniforms[u].value = tex;
            if (eyeOverlayUniforms) eyeOverlayUniforms[u].value = tex;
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

    updatePalette(
        cfg.PALETTES[instance.paletteIdx],
        instance.mesh.material,
        instance.outlineMesh.material,
        instance.eyeOverlayMesh.material
    );

    instance.MouseDownActions.requestVoiceline(true, "");
    return true;
}

async function _applyTextureOnlyOutfitUniforms(outfit, part, mat, texPrefix) {
    const uniforms = mat.uniforms;

    switch (outfit) {
        case "Anna-2":
            switch (part) {
                case "Up":
                case "Down":
                case "Cloth":
                    uniforms.hasSubsurfaceColor.value = false;
                    break;
                case "Tacet":
                case "Hat":
                case "HatAlpha":
                    mat.visible = false;
                    return true;
            }
            break;
    }
}