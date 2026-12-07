// Rewrote most of Claude's implementation to match my style and make it easier for me to work with and maintain within my character prop system.

import * as THREE from 'three';

import { loadTex } from "../utils/three-utils.js";

const DEFAULT_VEC = {
    Base_UVSwitch: [1, 0, 0, 0], Base_UV: [1, 1, 0, 0], Base_UV_Offset: [0, 0, 0, 0],
    Base_Refine: [1, 1, 1, 0], Base_ColorTint: [1, 1, 1, 0], Base_EmissiveSwitch: [1, 0, 0, 0],
    Base_AlphaSwitch: [0, 0, 0, 1],
    Second_UVSwitch: [1, 0, 0, 0], Second_UV: [1, 1, 0, 0], Second_Contorl: [0, 1, 1, 0],
    Noise_UVSwitch: [1, 0, 0, 0], Noise_UV: [1, 1, 0, 0],
    Mask_UVSwitch: [1, 0, 0, 0], Mask_UV: [1, 1, 0, 0], Mask_AlphaSwitch: [0, 0, 0, 1],
    Dissolve_UVSwitch: [1, 0, 0, 0], Dissolve_UV: [1, 1, 0, 0], Dissolve_EdgeColor: [0, 0, 0, 0],
    Rim_Color: [1, 1, 1, 1]
};

const DEFAULT_SCALAR = {
    Base_Alpha_Multiply: 1, Base_Emissive_Add: 0, Base_bUseChannelAsEmissive: 0, Base_bAddSecond: 0,
    Base_Rotation: 0, Base_NoiseStrength: 0, Second_bScreenUV: 0, Second_Rotation: 0,
    Noise_bScreenUV: 0, Noise_Offset: 0, Noise_Strength: 0,
    Mask_Alpha_Multiply: 1, Mask_Invert: 0, Mask_Rotation: 0, Mask_NoiseStrength: 0,
    Dissolve_Dissolve: 1.1, Dissolve_Smooth: 5, Dissolve_MaskLerp: 0, DIssolve_Rotation: 0,
    Dissolve_NoiseStrength: 0, Rim_Intensity: 0, Rim_Range: 1
};

// Parameters requiring manual interpretation because the JSON doesn't include them (the node graph isn't exported), tuned against footage
const INTERPRETATION = {
    body: {
        uSecondGainScale: 0.6, uNoiseWarp: 1.0,
        uToonRamp: [0.45, 0.12],
        uShadowColor: [0.55, 0.62, 0.85],
        uLightDirView: [-0.35, 0.55, 0.75]
    },
    glow: { uGlowOpacityGain: 2.0, uRimScale: 0.25, uRefineStrength: 0.3, uColorLift: 1.35, uNoiseWarp: 0.4 }
};

const WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
WHITE.needsUpdate = true;

export async function createButterflyMat(uniforms, json, kind, propsPath, vertexShader, fragmentShader) {
    uniforms = {
        ...uniforms,

        uGlowOpacityGain: { value: INTERPRETATION.glow.uGlowOpacityGain ?? 1 },
        uRefineStrength: { value: INTERPRETATION.glow.uRefineStrength ?? 1 },
        uSecondGainScale: { value: INTERPRETATION.body.uSecondGainScale ?? 1 },
        uColorLift: { value: INTERPRETATION.glow.uColorLift ?? 1 },
        uNoiseWarp: { value: (kind === "glow" ? INTERPRETATION.glow.uNoiseWarp : INTERPRETATION.body.uNoiseWarp) ?? 1 },
        uRimScale: { value: INTERPRETATION.glow.uRimScale ?? 1 },

        OpacityMaskClipValue: { value: json.Properties.BasePropertyOverrides.OpacityMaskClipValue ?? 0.3333 },

        uToonRamp: { value: INTERPRETATION.body.uToonRamp },
        uShadowColor: { value: INTERPRETATION.body.uShadowColor },
        uLightDirView: { value: INTERPRETATION.body.uLightDirView }
    };

    for (const defaults of [DEFAULT_VEC, DEFAULT_SCALAR])
        for (const [k, v] of Object.entries(defaults))
            uniforms[k] = { value: v };

    for (const [k, c] of Object.entries(json.Colors)) {
        if (!uniforms[k]) continue; // parameter the shader doesn't use
        uniforms[k].value = [c.R, c.G, c.B, c.A];
    }

    for (const [k, v] of Object.entries(json.Scalars))
        if (uniforms[k] && typeof uniforms[k].value === "number") uniforms[k].value = v;

    await Promise.all(["Base", "Second", "Noise", "Mask", "Dissolve"].map(async slot => { // slot names match the uniform names
        const path = json.Textures[slot]?.ObjectPath;

        if (!path) {
            uniforms[slot] = { value: WHITE };
            return;
        }

        const tex = await loadTex(`${propsPath}${path.split("/Model/").pop().split("/Texture/").pop().slice(0, -2)}.png`, false);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        uniforms[slot] = { value: tex };
    }));

    const defines = {};

    if (kind === "body") {
        defines.LAYER_BODY = "";
    } else {
        defines.LAYER_GLOW = "";
        defines.SECOND_AS_TINT = "";
    }

    const sw = json.Switches;
    if (sw.UseNoise && json.Textures.Noise) defines.USE_NOISE = "";
    if (sw.UseSecondTex && json.Textures.Second) defines.USE_SECOND = "";
    if (sw.UseMaskTex && json.Textures.Mask) defines.USE_MASK = "";
    if (sw.UseDissolve && json.Textures.Dissolve) defines.USE_DISSOLVE = "";

    const o = json.Properties.BasePropertyOverrides;
    const translucent = o.BlendMode === "BLEND_Translucent";

    return new THREE.ShaderMaterial({
        uniforms, defines, vertexShader, fragmentShader,
        side: o.TwoSided ? THREE.DoubleSide : THREE.FrontSide,
        transparent: translucent,
        depthWrite: !translucent
    });
}