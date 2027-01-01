import * as THREE from "three";

import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { CopyShader } from "three/addons/shaders/CopyShader.js";

import { config as cfg } from "../config/config.js";
import { setupFur } from "./fur.js";
import { attachProps, setPropsColorGrading, setPropsVisibility } from "./prop-system.js";
import { setupDeniaBlackHole } from "../character-effects/denia-black-hole.js";
import { mergeVertices } from "../three/BufferGeometryUtils.js";
import { createProxyGeometry } from "../utils/three-utils.js";
import { UnrealBloomPass } from "../three/UnrealBloomPass.js";
import { customToggleLayers } from "./toggle-layers.js";
import { syncEyeDirLight, syncEyeAmbientLight } from "./see-through-bangs.js";

async function onModelReady(instance) {
    const { mesh, charOrOutfit, useThreeMat, bloomPass } = instance;

    await setupFur(mesh, instance.outlineMesh, instance.skin);
    await attachProps(charOrOutfit, instance.fbxLoader, mesh, instance.activeChar.scale, useThreeMat, instance.scene);

    if (["Denia_2", "Denia_3"].includes(charOrOutfit))
        await setupDeniaBlackHole(mesh, charOrOutfit, instance.fbxLoader);

    if (bloomPass) {
        setColorGrading(instance, bloomPass.enabled);
        setPropsColorGrading(bloomPass.enabled);
    }

    mesh.visible = true;
    instance.outlineMesh.visible = instance.eyeOverlayMesh.visible = !useThreeMat;
    if (instance.hitbox) instance.hitbox.visible = !useThreeMat;

    instance.isSmthLoading = false;

    if (instance.isFullyVisible && !useThreeMat)
        instance.MouseDownActions.requestVoiceline(true, "intro");

    instance.canvas.style.backgroundColor = instance.activeChar.bg;
}

function postprocessing(instance) {
    const size = instance.renderer.getDrawingBufferSize(new THREE.Vector2());
    const options = { samples: 4 };

    /*
    const gl = instance.renderer.getContext();
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (gl.getParameter(ext.UNMASKED_RENDERER_WEBGL).includes("Adreno")) {
        options.type = THREE.HalfFloatType;

        // setupRenderBufferStorage DEPTH_COMPONENT24
        options.depthTexture = new THREE.DepthTexture(size.x, size.y, THREE.UnsignedIntType)

        // options.stencilBuffer = true; // DEPTH24_STENCIL8
    }
    */

    instance.composer = new EffectComposer(instance.renderer, new THREE.WebGLRenderTarget(size.x, size.y, options));
    instance.composer.addPass(new RenderPass(instance.scene, instance.cam));

    instance.bloomPass = new UnrealBloomPass(
        size,
        0.275, // strength // 0.25 0.35 // 0.325 0.275
        0.95, // radius // 0.875
        0.4 // threshold // 0.425
    );
    instance.bloomPass.renderToScreen = false;
    instance.composer.addPass(instance.bloomPass);

    // When bloom is the final pass, its output is rendered directly to the canvas using MeshBasicMaterial,
    // causing the renderer to apply its sRGB output color-space conversion and making the image appear brighter.
    instance.composer.addPass(new ShaderPass(CopyShader));

    instance.renderer.outputColorSpace = THREE.SRGBColorSpace;
}

async function afterModelVisible(instance) {
    instance.mesh.geometry = mergeVertices(instance.mesh.geometry);
    if (instance.outlineMesh.geometry) instance.outlineMesh.geometry = instance.mesh.geometry;
    if (instance.eyeOverlayMesh.geometry) instance.eyeOverlayMesh.geometry = instance.mesh.geometry;

    instance.hitbox = createProxyGeometry(instance.mesh, 32, instance.activeChar.hitboxRot);
    instance.hitbox.position.add(instance.activeChar.hitboxOffset);
    instance.scene.add(instance.hitbox);
}

const playVoiceline = (() => {
    const prevIndices = {};

    function getRandomVoiceIdx(voicelines, prev) {
        prev ??= -1;
        const len = voicelines.length;

        if (len === 1) return 0;
        if (len < 5) return (prev + 1) % len;

        let i;
        do { i = Math.floor(Math.random() * len); } while (i === prev);
        return i;
    }

    return (voicelines, type, charOrOutfit, charVoicePath) => {
        const key = `${type}${charOrOutfit}`;
        prevIndices[key] = getRandomVoiceIdx(voicelines[type], prevIndices[key]);
        const voiceline = voicelines[type][prevIndices[key]];

        prevIndices[`main${charOrOutfit}`] = voicelines["main"].indexOf(voiceline);

        const audio = new Audio(`${cfg.VOICES_PATH}${charVoicePath}/${voiceline}.mp3`);
        audio.play();

        return new Promise(resolve => {
            audio.addEventListener("ended", resolve, { once: true });
            audio.addEventListener("error", resolve, { once: true });
        });
    };
})();

function setColorGrading(instance, enable) {
    const groups = [instance.mesh.material, instance.outlineMesh.material, instance.eyeOverlayMesh.material];

    const furShells = instance.mesh.getObjectByName("furShells");
    if (furShells) groups.push(furShells.material);

    for (const group of groups)
        for (const mat of group)
            if (mat.uniforms) mat.uniforms.enableColorGrading.value = enable;
}

async function switchMat(instance) {
    const { useThreeMat, dirLight, ambientLight, mesh, outlineMesh, eyeOverlayMesh, inf, dict, charOrOutfit } = instance;

    document.body.classList.toggle("use-three-mat");
    instance.controls.enableDamping = cfg.ENABLE_CONTROLS_DAMPING && !useThreeMat;
    instance.materialApplier.applyMats();

    let fur = mesh.getObjectByName("furShells");
    if (!fur) setupFur(mesh, outlineMesh, instance.skin);
    fur = mesh.getObjectByName("furShells") || {};

    setPropsVisibility(!useThreeMat); 
    customToggleLayers[charOrOutfit]?.(false);

    if (useThreeMat) {
        dirLight.intensity = ambientLight.intensity = 1.0;
        fur.visible = outlineMesh.visible = eyeOverlayMesh.visible = false;

        instance.headBone.quaternion.identity();
        inf[dict["E_Close"]] = 0;
        for (const dir of ["L", "R", "Up", "Down"]) inf[dict[`Pupil_${dir}`]] = 0;

        instance.isMouseOnChar = false;
        instance.canvas.style.cursor = "default";
    } else {
        dirLight.intensity = cfg.DIR_LIGHT_INTENSITY;
        ambientLight.intensity = 1.0;
        fur.visible = outlineMesh.visible = eyeOverlayMesh.visible = true;
    }

    if (cfg.SEE_THROUGH_BANGS) {
        syncEyeDirLight(dirLight);
        syncEyeAmbientLight(ambientLight);
    }
}

function updatePalette(instance, palette) { 
    const mesh = instance.mesh.material; 
    if (!mesh[0].uniforms) return;

    const update = mat => Object.assign(mat.uniforms, palette);

    const fur = instance.mesh.getObjectByName("furShells")?.material;
    const outline = instance.outlineMesh.material;
    const eye = instance.eyeOverlayMesh.material;

    for (const i in mesh) {
        Object.assign(mesh[i].uniforms, palette);
        if (fur) update(fur[i]);
        if (outline[i]?.uniforms) update(outline[i]);
        if (eye[i]?.uniforms) update(eye[i]);
    }
}

export {
    onModelReady, postprocessing, afterModelVisible,
    playVoiceline, setColorGrading, switchMat, updatePalette
};