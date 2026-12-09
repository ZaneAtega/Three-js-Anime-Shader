import * as THREE from "three";

import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";

import { config as cfg } from "../config/config.js";
import { getJson } from "../utils/web-utils.js";
import { getColor, cloneWithRenderTargets, createProxyGeometry, loadTex } from "../utils/three-utils.js";
import { attachProps, setPropsVisibility } from "./prop-system.js";
import { mergeVertices } from "../three/BufferGeometryUtils.js";
import { chars } from "../config/chars.js";
import { syncEyeDirLight, syncEyeAmbientLight } from "./see-through-bangs.js";

const NO_OUTLINES = ["Eye", "Tacet", "Fur", "Alpha"];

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

        const outlineColorTint = getColor(colors.OutlineColorTint); // [0.2, 0.2, 0.2]
        mat.uniforms.useOutlineColorAsTint = { value: switches.UseMainTex };
        mat.uniforms.outlineColor = { value: switches.UseMainTex ? outlineColorTint : getColor(colors.OutlineColor, outlineColorTint) };
        if (mat.uniforms.outlineColor.value.every(c => c === 0.0)) mat.defines.USE_COLOR_BURN_OUTLINES = true;

        if (parts[i].includes("Bangs")) continue;

        mat.uniforms.outlineWidth = { value: (scalars.OutlineWidth ?? 0.09) * scale };
        if (mat.uniforms.outlineWidth.value) widths.push(mat.uniforms.outlineWidth.value);
    }

    if (widths.length < 1) {
        outlineMesh.material = mats;
        cachedMats[`${charOrOutfit}Outlines`] = mats;
        return;
    }

    const avgWidth = widths.reduce((a, b) => a + b, 0) / widths.length;

    for (const [i, mat] of mats.entries()) {
        if (NO_OUTLINES.includes(parts[i]) || mat.uniforms.outlineWidth?.value) continue;

        if (!parts[i].includes("Bangs")) {
            mat.uniforms.outlineWidth.value = avgWidth;
            continue;
        }

        const scalars = await getJson(`${prefix}${parts[i]}_OL.json`);
        if (!scalars.MinWidth) scalars.MinWidth = 0.03 * scale;
        mat.uniforms.outlineWidth = { value: scalars.MinWidth }; // (scalars.MinWidth + Math.min(...widths)) / 2
    }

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

async function onModelReady(instance) {
    await attachProps(instance.charOrOutfit, instance.fbxLoader, instance.mesh, instance.activeChar.scale, instance.useThreeMat, instance.scene);

    instance.mesh.visible = true;
    instance.outlineMesh.visible = instance.eyeOverlayMesh.visible = !instance.useThreeMat;
    if (instance.hitbox) instance.hitbox.visible = !instance.useThreemat;

    if (instance.isFullyVisible && !instance.useThreeMat)
        instance.MouseDownActions.requestVoiceline(true, "intro");

    instance.isSmthLoading = false;
}

function postprocessing(instance) {
    const [w, h] = [window.innerWidth, window.innerHeight];

    /*
    const gl = instance.renderer.getContext();
    const ext = gl.getExtension("WEBGL_debug_renderer_info");

    const rt = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL).includes("Adreno") ? new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
        samples: 4,

        // setupRenderBufferStorage DEPTH_COMPONENT24
        depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType)

        // stencilBuffer: true // DEPTH24_STENCIL8
    }) : null;

    instance.composer = rt ? new EffectComposer(instance.renderer, rt) : new EffectComposer(instance.renderer);
    */

    instance.composer = new EffectComposer(instance.renderer);
    instance.composer.addPass(new RenderPass(instance.scene, instance.camera));

    instance.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        0.275, // strength // 0.25 0.35 // 0.325 0.275
        0.95, // radius // 0.875
        0.4 // threshold // 0.425
    );
    instance.bloomPass.renderToScreen = false;
    instance.composer.addPass(instance.bloomPass);

    const aaPass = new SMAAPass();
    aaPass.renderToScreen = true;
    instance.composer.addPass(aaPass);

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
            instance.cachedMats[cacheKeys[mesh][1]] ?? [],
            ["rimDepth", "eyesOverlay"],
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
        await onModelReady(instance);
        loadingEl.classList.remove(loadingCls);
    } else {
        for (const mesh in cacheKeys)
            instance[mesh].material =  instance.cachedMats[`${instance.charOrOutfit}${cacheKeys[mesh]}`];
    }

    instance.MouseDownActions.requestVoiceline(true);
    return true;
}

async function switchMat(useThreeMat, dirLight, ambientLight, outlineMesh, headBone, inf, dict, applyMats) {
    document.body.classList.toggle("use-three-mat");

    // This could reveal props that customToggleLayers[charOrOutfit]() hides, but I'm keeping it for fun
    setPropsVisibility(!useThreeMat); 

    if (useThreeMat) {
        dirLight.intensity = ambientLight.intensity = 1.0;
        outlineMesh.visible = false;
        headBone.quaternion.identity();
        inf[dict["E_Close"]] = 0;
        for (const dir of ["L", "R", "Up", "Down"]) inf[dict[`Pupil_${dir}`]] = 0;
    } else {
        dirLight.intensity = cfg.DIR_LIGHT_INTENSITY;
        ambientLight.intensity = 1.0;
        outlineMesh.visible = true;
    }

    applyMats();

    if (cfg.SEE_THROUGH_BANGS) {
        syncEyeDirLight(dirLight);
        syncEyeAmbientLight(ambientLight);
    }
}

function updatePalette(palette, meshMats, outlineMats, eyeOverlayMats) {
    if (!meshMats[0].uniforms) return;

    palette = {
        lightTint: { value: new THREE.Color(palette.lightTint) },
        rimTint: { value: new THREE.Color(palette.rimTint) },
        ambientTint: { value: new THREE.Color(palette.ambientTint) },
        shadowTint: { value: new THREE.Color(palette.shadowTint) },
        tintStrength: { value: palette.tintStrength },
        isWarmPalette: { value: !palette.isCool }
    };

    for (const i in meshMats) {
        Object.assign(meshMats[i].uniforms, palette);
        if (outlineMats[i]?.uniforms) Object.assign(outlineMats[i].uniforms, palette);
        if (eyeOverlayMats[i]?.uniforms) Object.assign(eyeOverlayMats[i].uniforms, palette);
    }
}

export {
    NO_OUTLINES, createOutlineClone,
    onModelReady, postprocessing, afterModelVisible,
    playVoiceline, handleTextureOnlyOutfits, switchMat, updatePalette
};