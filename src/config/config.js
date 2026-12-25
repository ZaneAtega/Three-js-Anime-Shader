import { Vector2, Vector3, MathUtils, Color } from "three";
import { adjustSat } from "../utils/three-utils.js";

export const config = {
    SHADERS_PATH: "./shaders/",
    MODELS_PATH: "./assets/models/",
    TEXTURES_PATH: "./assets/models/textures/",
    ANIMS_PATH: "./assets/models/anims/",
    VOICES_PATH: "./assets/voicelines/",

    DEFAULT_UNIFORMS: {
        exposure: { value: 0.5 }, // Start by tuning this; make sure the face doesn't look dull.
        invGamma: { value: 1.0 / 1.55 }, // Focus on the skin appearance; reduce exposure while increasing this.
        // DirectionalLight.intensity can also be reduced for a darker result.
        saturation: { value: 1.0 }, // Use a higher value while adjusting the two above.
        hairSaturation: { value: 1.0 },

        specularExp: { value: 20.0 },
        metallicBrightness: { value: 1.0 },

        // Fresnel-Based Rim — Adjust rimThreshold first with rimLightThreshold set to 0.2
        rimThreshold: { value: 0.7 }, // Increasingly selective toward 1.0
        rimLightThreshold: { value: 0.6 }, // x → 0.0 = More stylized; x → 1.0 = More physically intuitive (favors surfaces facing the light)

        // Screen-Space Rim
        rimWidth: { value: 0.204 * 2 }, // Adjust this first with ssRimLightThreshold set to 0.0
        rimLightStartOffset: { value: 0.08 }, // Adjust this with ssRimLightThreshold set to 1.0
        ssRimLightThreshold: { value: 1.0 },
        ssRimThreshold: { value: 0.75 },
        rimBrightness: { value: 1.0 },

        depthTex: { value: null },
        depthScreen: { value: new Vector2(1, 1) },
        depthCam: { value: new Vector3() },

        // Screen-Space Ray Marching
        rmGap: { value: [0.5, 6.0] },
        rmSoft: { value: [0.05, 0.3] },
        rmEdge: { value: 0.5 },
        rmWidth: { value: 0.03 },

        outlineWidthMult: { value: 1.0 },
        outlineLightInfluence: { value: 0.667 },
        outlineBurnStrength: { value: 1.0 },
        outlineMaxBrightness: { value: 0.25 }, // 0.35 // Adjust this before light influence
        outlineColorsBlend: { value: 0.5 }, 

        aCutoff: { value: 0.0 },
        emissionScale: { value: 0.9 },
        hasNrm: { value: false },
        enableColorGrading: { value: true }
    },

    BODY_UNIFORMS: {
        disableFtmDiscard: { value: false },
        useAllMetalness: { value: true },
        useAllMetalnessForFx: { value: true },
        useNormalsForMetallic: { value: false }
    },

    PALETTES: [ // JaredNyts
        { // Sunrise
            lightTint: 0xFFF3F4,
            rimTint: 0xFFEAD4,
            ambientTint: 0xFFFBF8,
            shadowTint: 0xE2E5F9,
            tintStrength: 3.0
        },
        { // Day
            ambientTint: 0xFFFFFF,
            lightTint: 0xFFF3F4,
            rimTint: 0xFFF6F6,
            ambientTint: 0xFFFFFF,
            shadowTint: 0xE8EAF3,
            tintStrength: 1.0
        },
        { // Sunset
            lightTint: 0xFFDED8,
            rimTint: 0xFFE7BC,
            ambientTint: 0xFFF4F4,
            shadowTint: 0xE4E2F3,
            tintStrength: 2.75 // 1.625
        },
        { // Night
            lightTint: 0xE6EFFF,
            rimTint: 0xBAD7FF,
            ambientTint: 0xF6F9FF,
            shadowTint: 0xF3F7FF,
            tintStrength: 2.0, // 1.21875 1.175 2.5
            isCool: true
        }
    ],

    BANGS_SHADOW_UNIFORMS: {
        ssShadowOffset: { value: 200.0 },
        ssShadowBrightness: { value: 0.75 },
        ssShadowSaturation: { value: 1.5 }
    },

    FOV: 30,
    OUTLINE_DISTANCE_MULT: 0.5,
    RAY_STEPS: 64,
    DPR_MULT: 0.75,

    DIR_LIGHT_INTENSITY: 0.4,
    DIR_LIGHT_RADIUS: 100,
    DIR_LIGHT_SPEED: 0.333,

    ENABLE_OUTLINES: true,
    USE_SCREEN_SPACE_RIM: true,
    SEE_THROUGH_BANGS: true
};

config.FOV_FACTOR = Math.tan(MathUtils.degToRad(50) / 2) / Math.tan(MathUtils.degToRad(config.FOV) / 2);

for (const p of config.PALETTES) {
    for (const [key, value] of Object.entries(p))
        if (typeof value === "number" && key !== "tintStrength")
            p[key] = { value: adjustSat(value, p.tintStrength) };

    delete p.tintStrength;
    p.middleTint = { value: new Color().copy(p.lightTint.value).add(p.shadowTint.value).multiplyScalar(0.5) };

    p.isWarmPalette = { value: !p.isCool };
    delete p.isCool;
}