import * as THREE from "three";

import { config as cfg } from "../config/config.js";
import { cloneWithRenderTargets, HIDDEN_MAT, getColor } from "../utils/three-utils.js";
import { getJson } from "../utils/web-utils.js";

const NO_OUTLINES = ["Eye", "Tacet", "Fur", "Alpha", "Fx"];

function setOutlineBaseDistance(cam, mesh, camDistMult, uniforms) {
    const viewPos = new THREE.Vector3();

    cam.updateMatrixWorld();
    mesh.updateWorldMatrix(true);

    viewPos.setFromMatrixPosition(mesh.matrixWorld);
    viewPos.applyMatrix4(cam.matrixWorldInverse);

    uniforms.outlineBaseDistance = { value: -viewPos.z * cfg.OUTLINE_DISTANCE_MULT };
    uniforms.outlineInvBaseDistance = { value: 1.0 / uniforms.outlineBaseDistance.value };
}

async function _configureOutlineMats(mats, texPrefix, bangsOlColorsBlend, outlineMesh, cachedMats, charOrOutfit) {
    const prefix = texPrefix.replace("T_", "MI_");

    const widths = [];

    for (const [i, mat] of mats.entries()) {
        if (NO_OUTLINES.includes(mat.name)) {
            mats[i] = HIDDEN_MAT;
            continue;
        }

        mat.defines = mat.defines || {};
        mat.defines.IS_OUTLINE = true;

        mat.side = THREE.BackSide;
        mat.transparent = true;

        const {
            Scalars: scalars = {},
            Colors: colors = {},
            Switches: switches = {}
        } = await getJson(`${prefix}${mat.name}_OL.json`);

        mat.uniforms.outlineWidth = { value: scalars.OutlineWidth ?? 0.0 };
        mat.uniforms.minOutlineWidth = { value: scalars.MinWidth ?? 0.0 };
        if (mat.uniforms.outlineWidth.value) widths.push(mat.uniforms.outlineWidth.value);

        const outlineColorTint = getColor(colors.OutlineColorTint); // [0.2, 0.2, 0.2]
        mat.uniforms.outlineColor = { value: switches.UseMainTex ? outlineColorTint : getColor(colors.OutlineColor, outlineColorTint) };
        mat.uniforms.hasOutlineColor = { value: mat.uniforms.outlineColor.value.some(v => v > 0) };
        mat.uniforms.useOutlineColorAsTint = { value: switches.UseMainTex };

        if (mat.name.includes("Bangs") && bangsOlColorsBlend !== null) {
            mat.defines.USE_COLOR_BURN_OUTLINES = true;
            mat.uniforms.outlineColorsBlend = { value: bangsOlColorsBlend };
        } else if (!mat.uniforms.hasOutlineColor.value || mat.uniforms.outlineColorsBlend.value) {
            mat.defines.USE_COLOR_BURN_OUTLINES = true;
        }
    }

    const avgWidth = widths.length ? widths.reduce((a, b) => a + b, 0) / widths.length : 0.09;

    for (const mat of mats)
        if (mat.name && !mat.uniforms.outlineWidth?.value)
            mat.uniforms.outlineWidth.value = avgWidth;

    outlineMesh.material = mats;
    cachedMats[`${charOrOutfit}Outlines`] = mats;
}

async function createOutlineClone(instance) {
    const outlineMesh = instance.mesh.clone();
    outlineMesh.morphTargetInfluences = instance.mesh.morphTargetInfluences;

    await _configureOutlineMats(
        cloneWithRenderTargets(
           instance.cachedMats[`${instance.charOrOutfit}${false}`] || await instance.materialApplier.applyMats(false, true),
            ["depthTex"],
            instance.renderTargetLookup
        ),

        `${cfg.TEXTURES_PATH}${instance.skin.folder}/${instance.skin.texPrefix}`,
        instance.activeChar.bangsOutlineColorsBlend,

        outlineMesh,
        instance.cachedMats,
        instance.charOrOutfit
    );

    outlineMesh.visible = false;
    instance.scene.add(outlineMesh);
    instance.outlineMesh = outlineMesh;

    // instance.mesh.material = instance.mesh.material.map(() => new THREE.MeshBasicMaterial({ color: 0x000000 }));
}

function logAvgColorsPerMat(groups, parts, colors) {
    if (!colors) return;

    const matRanges = [];

    for (const group of groups) {
        (matRanges[group.materialIndex] ??= []).push({
            start: group.start,
            end: group.start + group.count
        });
    }

    for (const [i, part] of parts.entries()) {
        if (NO_OUTLINES.includes(part)) continue;

        let g = 0, b = 0, count = 0;

        for (const range of matRanges[i]) {
            for (let j = range.start; j < range.end; j++) {
                g += colors.getY(j);
                b += colors.getZ(j);
                count++;
            }
        }

        console.log(part, g / count, b / count);
    }
}

export { NO_OUTLINES, setOutlineBaseDistance, createOutlineClone, logAvgColorsPerMat };