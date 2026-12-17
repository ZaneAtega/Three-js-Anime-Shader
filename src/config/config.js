import { Vector2, Vector3, MathUtils } from "three";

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
        rimDepth: { value: null },

        depthScreen: { value: new Vector2(1, 1) },
        depthCam: { value: new Vector3() },

        outlineWidthMult: { value: 1.2 },
        outlineLightInfluence: { value: 0.667 },
        outlineBurnStrength: { value: 1.0 },
        outlineMaxBrightness: { value: 0.25 }, // 0.35 // Adjust this before light influence
        outlineColorsBlend: { value: 0.5 }, 

        morphTextureStride: { value: 1 },

        aCutoff: { value: 0.0 },
        gCutoff: { value: 0.0 },
        isFur: { value: false },
        hasNrm: { value: false },
        useNrmA: { value: true }
    },
    BANGS_SHADOW_UNIFORMS: {
        bangsShadowOffset: { value: 200.0 },
        bangsShadowBrightness: { value: 0.75 },
        bangsShadowSaturation: { value: 1.5 }
    },

    FOV: 30,
    OUTLINE_DISTANCE_MULT: 0.5,
    DPR_MULT: 0.75,

    DIR_LIGHT_INTENSITY: 0.4,
    DIR_LIGHT_RADIUS: 100,
    DIR_LIGHT_SPEED: 0.333,

    ENABLE_OUTLINES: true,
    USE_SCREEN_SPACE_RIM: true,
    SEE_THROUGH_BANGS: true
};

config.FOV_FACTOR = Math.tan(MathUtils.degToRad(50) / 2) / Math.tan(MathUtils.degToRad(config.FOV) / 2);