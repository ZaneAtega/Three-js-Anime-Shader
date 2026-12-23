import * as THREE from "three";

import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { CopyShader } from "three/addons/shaders/CopyShader.js";

import { config as cfg } from "../config/config.js";
import { attachProps, setPropsColorGrading, setPropsVisibility } from "./prop-system.js";
import { mergeVertices } from "../three/BufferGeometryUtils.js";
import { createProxyGeometry, cloneWithRenderTargets, loadTex } from "../utils/three-utils.js";
import { chars } from "../config/chars.js";
import { NO_OUTLINES } from "./outlines.js";
import { syncEyeDirLight, syncEyeAmbientLight } from "./see-through-bangs.js";

async function onModelReady(instance) {
    await attachProps(instance.charOrOutfit, instance.fbxLoader, instance.mesh, instance.activeChar.scale, instance.useThreeMat, instance.scene);

    if (instance.bloomPass) {
        setColorGrading([instance.mesh.material, instance.outlineMesh.material, instance.eyeOverlayMesh.material], instance.bloomPass.enabled);
        setPropsColorGrading(instance.bloomPass.enabled);
    }

    instance.mesh.visible = true;
    instance.outlineMesh.visible = instance.eyeOverlayMesh.visible = !instance.useThreeMat;
    if (instance.hitbox) instance.hitbox.visible = !instance.useThreemat;

    instance.isSmthLoading = false;

    if (instance.isFullyVisible && !instance.useThreeMat)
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

const setColorGrading = (matGroups, enable) => matGroups.forEach(group => {
    for (const mat of group)
        if (mat.uniforms) mat.uniforms.enableColorGrading.value = enable;
});

async function _switchTextures(instance, skin, cacheKeys, loadingEl, loadingCls) {
    const { folder, texPrefix, parts: newParts } = skin;
    instance.skin = { folder, texPrefix };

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

        mats.mesh[i].uniforms.base = { value: await loadTex(`${cfg.TEXTURES_PATH}${folder}/${texPrefix}${part}_D.png`) };

        if (mats.outlineMesh[i] && !NO_OUTLINES.includes(part))
            mats.outlineMesh[i].uniforms.base = mats.mesh[i].uniforms.base;
    }

    for (const mesh in cacheKeys) {
        instance[mesh].material = mats[mesh];
        instance.cachedMats[cacheKeys[mesh][0]] = mats[mesh];
    }
}

async function handleTextureOnlyOutfits(instance, current, outfit, loadingEl, loadingCls) {
    if (/_\d+$/.test(current) || /_\d+$/.test(outfit)) return false;

    const cacheKeys = {
        "mesh": instance.useThreeMat,
        "outlineMesh": "Outlines",
        "eyeOverlayMesh": "EyeOverlay"
    };

    if (/-\d+$/.test(outfit)) {
        await _switchTextures(instance, chars[instance.charOrOutfit].skins[outfit], cacheKeys, loadingEl, loadingCls);
        loadingEl.classList.remove(loadingCls);
    } else {
        instance.skin = { folder: instance.charOrOutfit, texPrefix: instance.activeChar.texPrefix };

        for (const mesh in cacheKeys)
            instance[mesh].material =  instance.cachedMats[`${instance.charOrOutfit}${cacheKeys[mesh]}`];
    }

    instance.MouseDownActions.requestVoiceline(true, "");
    return true;
}

async function switchMat(instance) {
    const { useThreeMat, dirLight, ambientLight, outlineMesh, eyeOverlayMesh, inf, dict } = instance;
    document.body.classList.toggle("use-three-mat");

    // This could reveal props that customToggleLayers[charOrOutfit]() hides, but I'm keeping it for fun
    setPropsVisibility(!useThreeMat); 

    if (useThreeMat) {
        dirLight.intensity = ambientLight.intensity = 1.0;
        outlineMesh.visible = eyeOverlayMesh.visible = false;

        instance.headBone.quaternion.identity();
        inf[dict["E_Close"]] = 0;
        for (const dir of ["L", "R", "Up", "Down"]) inf[dict[`Pupil_${dir}`]] = 0;

        instance.isMouseOnChar = false;
        instance.canvas.style.cursor = "default";
    } else {
        dirLight.intensity = cfg.DIR_LIGHT_INTENSITY;
        ambientLight.intensity = 1.0;
        outlineMesh.visible = eyeOverlayMesh.visible = true;
    }

    instance.materialApplier.applyMats();

    if (cfg.SEE_THROUGH_BANGS) {
        syncEyeDirLight(dirLight);
        syncEyeAmbientLight(ambientLight);
    }
}

function updatePalette(palette, meshMats, outlineMats, eyeOverlayMats) {
    if (!meshMats[0].uniforms) return;

    for (const i in meshMats) {
        Object.assign(meshMats[i].uniforms, palette);
        if (outlineMats[i]?.uniforms) Object.assign(outlineMats[i].uniforms, palette);
        if (eyeOverlayMats[i]?.uniforms) Object.assign(eyeOverlayMats[i].uniforms, palette);
    }
}

export {
    onModelReady, postprocessing, afterModelVisible,
    playVoiceline, setColorGrading, handleTextureOnlyOutfits, switchMat, updatePalette
};