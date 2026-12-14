import * as THREE from "three";

import { cloneWithRenderTargets, loadTex } from "../utils/three-utils.js";
import { config as cfg } from "../config/config.js";

let eyeScene = new THREE.Scene();
let eyeDirLight;
let eyeAmbientLight;
let camDir = new THREE.Vector3();

function setupEyeOverlay(instance) {
    instance.eyeRenderTarget = new THREE.WebGLRenderTarget(
        instance.renderer.domElement.width,
        instance.renderer.domElement.height,
        { format: THREE.RGBAFormat, minFilter: THREE.LinearFilter }
    );

    eyeScene.add(
        eyeDirLight = instance.dirLight.clone(),
        eyeAmbientLight = instance.ambientLight.clone()
    );
}

const syncEyeDirLight = dirLight => {
    eyeDirLight.intensity = dirLight.intensity;
    eyeDirLight.target.position.copy(dirLight.target.position);
};

const syncEyeAmbientLight = ambientLight => eyeAmbientLight.intensity = ambientLight.intensity;

async function createEyeOverlayClone(instance) {
    const eyeOverlayMesh = instance.mesh.clone();
    eyeOverlayMesh.morphTargetInfluences = instance.mesh.morphTargetInfluences;

    const origMats = instance.cachedMats[`${instance.charOrOutfit}${false}`] || await instance.materialApplier.applyMats(false, true);
    eyeOverlayMesh.material = cloneWithRenderTargets(origMats, ["eyesOverlay"], instance.renderTargetLookup, false);

    const hiddenMat = new THREE.MeshBasicMaterial({ visible: false });

    for (let i = 0; i < eyeOverlayMesh.material.length; i++) {
        const part = instance.activeChar.parts[i];

        if (part !== "Face" && part !== "Eye") {
            eyeOverlayMesh.material[i] = hiddenMat;
            continue;
        }

        const mat = eyeOverlayMesh.material[i];
        mat.defines.IS_EYE_OVERLAY = true;

        mat.uniforms[part === "Face" ? "faceHet" : "eyeHet"] = {
            value: await loadTex(`${cfg.TEXTURES_PATH}${instance.skin.folder}/${instance.skin.texPrefix}${part}_HET.png`, false) ||
                   await loadTex(`${cfg.TEXTURES_PATH}${part === "Face" ? "Face" : "Eyes"}/${part}_HET.png`, false)
        };
    }

    instance.cachedMats[`${instance.charOrOutfit}EyeOverlay`] = eyeOverlayMesh.material;
    eyeOverlayMesh.visible = false;
    eyeScene.add(eyeOverlayMesh);
    instance.eyeOverlayMesh = eyeOverlayMesh;
}

function updateEyeOverlay(dirLight, renderer, eyeRenderTarget, camera, headBone, activeChar, mats) {
    headBone.worldToLocal(camera.getWorldPosition(camDir)).normalize();
    // console.log(camDir.x, camDir.y, camDir.z);
    const headForward = THREE.MathUtils.smoothstep(camDir[activeChar.headForward], 0.24, 0.85);
    const headUp = 1.0 - THREE.MathUtils.smoothstep(camDir[activeChar.headRotAxis], 0.15, 0.55);
    const eyeVisibility = headForward * headUp;
    if (isNaN(eyeVisibility)) return;

    for (const mat of mats)
        if (mat.uniforms?.eyeVisibility)
            mat.uniforms.eyeVisibility.value = eyeVisibility;

    if (eyeVisibility < 0.001) return;

    eyeDirLight.position.copy(dirLight.position);
    eyeScene.updateMatrixWorld(true);

    renderer.setRenderTarget(eyeRenderTarget);
    renderer.clear();
    renderer.render(eyeScene, camera);
    renderer.setRenderTarget(null);
}

export { setupEyeOverlay, createEyeOverlayClone, updateEyeOverlay, syncEyeDirLight, syncEyeAmbientLight };