import * as THREE from "three";

import { loadTex } from './utils.js';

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

async function createEyeOverlayMesh(instance) {
    const eyeOverlayMesh = instance.mesh.clone();
    eyeOverlayMesh.material = instance.mesh.material.map(mat => mat.clone());
    const hiddenMat = new THREE.MeshBasicMaterial({ visible: false });

    for (let i = 0; i < eyeOverlayMesh.material.length; i++) {
        const part = instance.activeChar.parts[i];

        if (part !== "Face" && part !== "Eye") {
            eyeOverlayMesh.material[i] = hiddenMat;
            continue;
        }

        const mat = eyeOverlayMesh.material[i];
        mat.defines.IS_EYE_OVERLAY = true;

        const texPrefix = `${instance.TEXTURES_PATH}${instance.skin[0]}/${instance.skin[1]}${part}`;

        if (part === "Face") {
            mat.uniforms.faceHet = { value: await loadTex(`${texPrefix}_HET.png`, false) };
            mat.uniforms.eyebrowsHet = { value: await loadTex(`${texPrefix}_EyebrowsHET.png`, false) };
        } else {
            mat.uniforms.eyeHet = { value: await loadTex(`${texPrefix}_HET.png`, false) };
        }
    }

    instance.cachedMats[`${instance.charName}EyeOverlay`] = eyeOverlayMesh.material;
    eyeScene.add(eyeOverlayMesh);
    instance.eyeOverlayMesh = eyeOverlayMesh;
}

function updateEyeOverlay(instance) {
    eyeDirLight.copy(instance.dirLight);

    const renderer = instance.renderer;
    renderer.setRenderTarget(instance.eyeRenderTarget);
    renderer.clear();
    renderer.render(eyeScene, instance.camera);
    renderer.setRenderTarget(null);

    instance.headBone.worldToLocal(instance.camera.getWorldPosition(camDir)).normalize();
    // console.log(camDir.x, camDir.y, camDir.z);
    const headForward = THREE.MathUtils.smoothstep(camDir[instance.activeChar.headForward], 0.24, 0.85);
    const headUp = 1.0 - THREE.MathUtils.smoothstep(camDir[instance.activeChar.headRotAxis], 0.15, 0.55);
    const eyeVisibility = headForward * headUp;
    if (isNaN(eyeVisibility)) return;

    for (const mat of instance.mesh.material)
        if (mat.uniforms?.eyeVisibility)
            mat.uniforms.eyeVisibility.value = eyeVisibility;
}

const syncEyeAmbientLight = (ambientLight) => eyeAmbientLight.copy(ambientLight);

export { setupEyeOverlay, createEyeOverlayMesh, updateEyeOverlay, syncEyeAmbientLight };