import * as THREE from "three";

import { config as cfg } from "../config/config.js";
import { cloneWithRenderTargets, getColor } from "../utils/three-utils.js";
import { getJson } from "../utils/web-utils.js";

const NO_OUTLINES = ["Eye", "Tacet", "Fur", "Alpha", "Fx"];

function setOutlineBaseDistance(camera, mesh, camDistMult, uniforms) {
    const viewPos = new THREE.Vector3();

    camera.updateMatrixWorld();
    mesh.updateWorldMatrix(true);

    viewPos.setFromMatrixPosition(mesh.matrixWorld);
    viewPos.applyMatrix4(camera.matrixWorldInverse);

    uniforms.outlineBaseDistance = { value: -viewPos.z * cfg.OUTLINE_DISTANCE_MULT };
}

async function _configureOutlineMats(mats, parts, texPrefix, scale, outlineMesh, cachedMats, charOrOutfit) {
    const prefix = texPrefix.replace("T_", "MI_");
    const hiddenMat = new THREE.MeshBasicMaterial({ visible: false });

    const widths = [];

    for (const [i, mat] of mats.entries()) {
        if (NO_OUTLINES.includes(parts[i])) {
            mats[i] = hiddenMat;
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
        } = await getJson(`${prefix}${parts[i]}_OL.json`);

        mat.uniforms.outlineColor = {
            value: new THREE.Vector3(...getColor(colors.OutlineColor))
                   .multiply(new THREE.Vector3(...getColor(colors.OutlineColorTint, [1.0, 1.0, 1.0])))
        };

        if (mat.uniforms.outlineColor.value.equals(new THREE.Vector3(0.0, 0.0, 0.0)))
            mat.defines.USE_COLOR_BURN_OUTLINES = true;
        else
            mat.uniforms.useOutlineColorAsTint = { value: switches.UseMainTex };

        mat.uniforms.outlineWidth = { value: (scalars.OutlineWidth ?? 0.0) * scale };
        mat.uniforms.minOutlineWidth = { value: (scalars.MinWidth ?? 0.0) * scale };
        if (mat.uniforms.outlineWidth.value) widths.push(mat.uniforms.outlineWidth.value);
    }

    const avgWidth = widths.length ? widths.reduce((a, b) => a + b, 0) / widths.length : 0.09 * scale;

    for (const [i, mat] of mats.entries())
        if (!NO_OUTLINES.includes(parts[i]) && !mat.uniforms.outlineWidth?.value)
            mat.uniforms.outlineWidth.value = avgWidth;

    outlineMesh.material = mats;
    cachedMats[`${charOrOutfit}Outlines`] = mats;
}

async function createOutlineClone(instance) {
    const outlineMesh = instance.mesh.clone();

    await _configureOutlineMats(
        cloneWithRenderTargets(
            instance.cachedMats[`${instance.charOrOutfit}${false}`] || await instance.materialApplier.applyMats(false, true),
            ["rimDepth"],
            instance.renderTargetLookup,
            cfg.USE_SCREEN_SPACE_RIM
        ),

        instance.activeChar.parts,
        `${cfg.TEXTURES_PATH}${instance.skin.folder}/${instance.skin.texPrefix}`,
        instance.activeChar.scale,

        outlineMesh,
        instance.cachedMats,
        instance.charOrOutfit
    );

    outlineMesh.visible = false;
    instance.scene.add(outlineMesh);
    instance.outlineMesh = outlineMesh;

    // instance.mesh.material = instance.mesh.material.map(() => new THREE.MeshBasicMaterial({ color: 0x000000 }));
}

function logAvgColorsPerMaterial(groups, parts, colors) {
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

export { NO_OUTLINES, setOutlineBaseDistance, createOutlineClone, logAvgColorsPerMaterial };