import * as THREE from "three";

import { config as cfg } from "../config/config.js";
import { jsonCache, getJson } from "../utils/web-utils.js";
import { loadTex, getColor } from "../utils/three-utils.js";
import { setupDepthTarget } from "./depth-passes.js";

export const ApplyMats = instance => {
    async function warmCache() {
        const urls = [];
        const json_urls = [];

        for (const part of instance.activeChar.parts) {
            let texPrefix = `${cfg.TEXTURES_PATH}${instance.skin.folder}/${instance.skin.texPrefix}${part}`;
            urls.push(`${texPrefix}_D.png`);

            const matData = texPrefix.replace("T_", "MI_")
            json_urls.push(`${matData}.json`);
            json_urls.push(`${matData}_OL.json`);

            switch (part) {
                case "Bangs":
                    urls.push(`${texPrefix}_HN.png`);
                case "Hair":
                    urls.push(`${texPrefix}_HM.png`);
                    urls.push(`${texPrefix}_HR.png`);
                    urls.push(`${texPrefix.replace(part, "")}_Skin.png`, THREE.SRGBColorSpace, false);
                    break;
                case "Fur":
                    urls.push(`${cfg.TEXTURES_PATH}T_Fur_M.png`);
                    break;
                case "Up":
                case "Down":
                case "Cloth":
                case "Alpha":
                case "Body":
                    if (instance.activeChar.isMmd) break;

                    urls.push(`${texPrefix}_N.png`);

                    if (instance.activeChar.hasFtm) {
                        urls.push(`${texPrefix}_FTM.png`);
                        urls.push(`${texPrefix}_ID.png`);
                    }

                    break;
            }
        }

        if (instance.charOrOutfit.startsWith("Denia")) {
            const texPrefix = `${cfg.TEXTURES_PATH}${instance.charOrOutfit}/${instance.activeChar.texPrefix}`;

            switch (instance.charOrOutfit) {
                case "Denia_2":
                    urls.push(`${texPrefix}Up_MilkwayMask.png`);
                case "Denia":
                    urls.push(`${texPrefix}Down_MilkwayMask.png`);

                    urls.push(`${texPrefix}Down_FX.png`);
                    urls.push(`${texPrefix}Hair_FX.png`);

                    if (instance.charOrOutfit === "Denia") {
                        urls.push(`${texPrefix}Cloth_OutlineMask.png`);
                        urls.push(`${texPrefix}Cloth_RGID.png`);
                    }
                case "Denia_3":
                case "Denia_4":
                    urls.push(`${texPrefix}Cloth_MilkwayMask.png`);
                    break;
            }
        }

        await Promise.all([
            ...urls.map(url => new Promise(resolve => {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = img.onerror = resolve;
                img.src = url;
            })),

            ...json_urls.map(async url => {
                jsonCache[url] = await fetch(url).then(r => r.ok ? r.json() : {}).catch(() => ({}));
            })
        ]);
    }

    function applyPaletteUniforms(palettes, idx, uniforms) {
        if (idx === undefined) {
            const hr = new Date().getHours();
            idx = (hr > 6 && hr < 18) ? 2 : 3;
        }

        Object.assign(uniforms, palettes[idx]);
        return idx;
    };

    function setBandUniforms(uniforms, scalars) {
        const getBandVector = (property, fallback) => [0, 1, 2].map(i => scalars[`${i}_${property}`] ?? fallback);

        uniforms.bandFlow = { value: getBandVector("FlowMin", 0.0) };
        uniforms.bandEdge = { value: getBandVector("EdgeLift", 0.0) };
        uniforms.bandPos = { value: getBandVector("Position", 0.5) };

        uniforms.bandArea = { value: getBandVector("ScaleArea", 0.0) };
        uniforms.bandScale = { value: getBandVector("Scale", 1.0) };

        uniforms.bandTiling = { value: [
            scalars["1_TilingU"] ?? 1.0,
            scalars["1_OffsetU"] ?? 0.0,
            scalars["1_Intensity"] ?? 0.0,
            scalars["2_TilingU"] ?? 1.0,
            scalars["2_OffsetU"] ?? 0.0,
            scalars["2_Intensity"] ?? 0.0
        ]};

        uniforms.bandWidth = { value: getBandVector("Width", 0.2) };
        uniforms.bandMute = { value: getBandVector("UseMiddleMute", 0.0) };
        uniforms.bandDown = { value: getBandVector("NoiseDownIntensity", 0.0) };
        uniforms.bandUp = { value: getBandVector("NoiseUpIntensity", 0.0) };
        uniforms.bandNoiseOffset = { value: getBandVector("UseNoiseOffset", 0.0) };
        uniforms.bandUseNoise = { value: getBandVector("UseNoise", 1.0) };

        uniforms.bandMask = { value: getBandVector("HairMaskChannel", 0.0) };
        uniforms.bandHidden = { value: getBandVector("HairRimHiddenChannel", 0.0) };

        uniforms.bandDark = { value: getBandVector("HighlightColorIntensity_Dark", 1.0) };
        uniforms.bandBright = { value: getBandVector("HighlightColorIntensity", 1.0) };

        uniforms.bandAdd = { value: scalars.UseAdd ?? 0.0 };

        if (!uniforms.disableThirdBand)
            uniforms.disableThirdBand = { value: false };
    }

    async function setHairShadowUniforms(uniforms, scalars, texPrefix) {
        uniforms.hairShadow = { value: [
            scalars.ShadowProcess ?? 0.7,
            scalars.ShadowWidth ?? 0.05,
            scalars.SolidShadow_RampPosition ?? 0.4
        ]};

        uniforms.hairOffset = { value: uniforms.hairOffset?.value || [
            scalars.MaskShadowOffsetStrength ?? 0.0,
            scalars.ShadowOffsetAdjustFactor ?? 1.0,
            scalars.ShadowOffsetPower ?? 1.0
        ]};

        uniforms.hairSolid = { value: [
            scalars.SolidShadowProcess ?? 0.5,
            scalars.SolidShadowWidth ?? 0.8
        ]};

        uniforms.hasBands = { value: false };

        uniforms.bandUv = { value: await loadTex(`${texPrefix}_HN.png`, false, true) };
        if (!uniforms.bandUv.value) return;

        uniforms.bandNoise = { value: await loadTex(`${cfg.TEXTURES_PATH}T_HairNoise_M.png`, false, true) };
        if (!uniforms.bandNoise.value) return;

        uniforms.bandRamp = {
            value: await loadTex(`${texPrefix}_HR.png`, false, false) ||
                   await loadTex(`${texPrefix.replace("Bangs", "Hair")}_HR.png`, false, false)
        };
        if (!uniforms.bandRamp.value) return;

        uniforms.hasBands.value = true;
        setBandUniforms(uniforms, scalars);
    }

    async function applyPartDefinesUniforms(part, texPrefix, matData, defines, uniforms) {
        const { Textures: textures = {}, Scalars: scalars = {}, Colors: colors = {} } = matData;

        switch (part) {
            case "Face":
                defines.IS_FACE = true;

                Object.assign(uniforms, THREE.UniformsUtils.clone(cfg.BANGS_SHADOW_UNIFORMS));
                uniforms.bangsDepth = { value: null };

                uniforms.faceHet = { value: await loadTex(`${texPrefix}_HET.png`, false) };
                uniforms.eyebrowsHet = { value: await loadTex(`${texPrefix}_EyebrowsHET.png`, false) };

                texPrefix = `${cfg.TEXTURES_PATH}Face/`;

                if (!uniforms.faceHet.value) uniforms.faceHet.value = await loadTex(`${texPrefix}Face_HET.png`);

                if (!uniforms.eyebrowsHet.value)
                    uniforms.eyebrowsHet.value = await loadTex(`${texPrefix}Face_EyebrowsHET${instance.activeChar.useOldEyebrowsHet ? "_0" : ""}.png`, false);

                uniforms.faceSdf = { value: await loadTex(`${texPrefix}T_FemaleMFace_SDF.png`, false) };
                uniforms.faceShadowWidth = { value: Math.max(scalars.SDFSmoothness ?? 0.025, scalars.ShadowWidth ?? 0.025) };

                uniforms.headForward = { value: new THREE.Vector3() };
                uniforms.headRight = { value: new THREE.Vector3() };

                uniforms.earMask = { value: await loadTex(`${texPrefix}Face_EarMask.png`, false) };
                uniforms.outlineMask = { value: instance.activeChar.isMmd ? await loadTex(`${texPrefix}Face_OutlineMask.png`, false) : null };

                break;
            case "Eye":
                defines.IS_EYE = true;
                texPrefix = `${cfg.TEXTURES_PATH}Eyes/`;

                uniforms.eyeEm = { value: await loadTex(`${texPrefix}T_HDMF_EM.png`, false) };
                uniforms.eyeDepth = { value: 1.5 * (scalars.ParallaxHeight ?? 0.1) };

                if (!instance.activeChar.useEyeHighlights) break;
                defines.USE_EYE_HIGHLIGHTS = true;

                uniforms.eyeHighlightColor = { value: [1.0, 1.0, 1.0] }; // [0.502685, 0.512441, 0.517708]

                if (instance.activeChar.eyeHighlight) {
                    uniforms.useMmdEyeHighlights = { value: true };

                    uniforms.eyeHighlight = {
                        value: await loadTex(`${cfg.TEXTURES_PATH}${instance.skin.folder}/${instance.activeChar.eyeHighlight}.png`, false)
                    };
                } else {
                    uniforms.useMmdEyeHighlights = { value: false };
                    uniforms.eyeHighlight = { value: await loadTex(`${texPrefix}T_Highlight_1.png`, false) };
                    uniforms.eyeHighlight2 = { value: await loadTex(`${texPrefix}BottomHighlight_1.png`, false) };
                }

                break;
            case "Bangs":
                if (cfg.SEE_THROUGH_BANGS) {
                    defines.IS_BANGS = true;
                    uniforms.eyesOverlay = { value: instance.eyeRenderTarget.texture };
                    uniforms.eyeVisibility = { value: 0.0 };
                }
            case "Hair":
                defines.IS_HAIR = true;

                uniforms.hairHm = { value: await loadTex(`${texPrefix}_HM.png`, false) };
                uniforms.hasRamp = { value: true };
                uniforms.disableHairHighlights = { value: false };
                uniforms.outlineBurnStrength = { value: instance.activeChar.outlineHairBurnStrength };

                if (instance.activeChar.hairSaturation)
                    uniforms.hairSaturation.value = instance.activeChar.hairSaturation;

                break;
            case "Fur":
                defines.IS_FUR = true;
                break;
            case "Tacet":
                defines.IS_TACET = true;
                uniforms.useUv4 = { value: true };
                break;
            case "Alpha":
            case "HatAlpha":
                uniforms.useMainTexA = { value: false };
                texPrefix = texPrefix.replace("HatAlpha", "Hat");
            case "Up":
            case "Down":
            case "Cloth":
            case "Item":
            case "Hat":
            case "Taiyangguan":
            case "Body":
                defines.IS_BODY = true;
                Object.assign(uniforms, THREE.UniformsUtils.clone(cfg.BODY_UNIFORMS));

                if (!instance.activeChar.isMmd)
                    uniforms.nrm = { value: await loadTex(`${texPrefix}_N.png`, false) };

                if (instance.activeChar.hasFtm)
                    uniforms.ftm = { value: await loadTex(`${texPrefix}_FTM.png`, false) };

                uniforms.hasNrm = { value: !!uniforms.nrm?.value };
                uniforms.hasFtm = { value: !!uniforms.ftm?.value };

                if (uniforms.hasNrm.value) {
                    uniforms.metallicMatCap = {
                        value: await loadTex(`${cfg.TEXTURES_PATH}${textures.MatCapTex?.ObjectPath?.split("Texture/").pop().replace(".1", ".png")}`) ||
                               await loadTex(`${cfg.TEXTURES_PATH}CharacterCubeMaps/T_MC_premake09_D.png`)
                    };
                }

                if (uniforms.hasFtm.value) {
                    uniforms.hasId = { value: false };
                } else {
                    uniforms.idMap = { value: await loadTex(`${texPrefix}_ID.png`, false) }; 
                    uniforms.hasId = { value: !!uniforms.idMap?.value };
                }

                uniforms.subsurfaceColor = { value: getColor(colors.SubsurfaceColor) }; // [0.863, 0.46, 0.358] // [0.72, 0.51, 0.46]
                uniforms.skinSubsurfaceColor = { value: getColor(colors.SkinSubsurfaceColor) }; // [0.863, 0.46, 0.358] // [0.72, 0.51, 0.46]

                uniforms.rampSolid = { value: [
                    scalars.SolidShadow_RampPosition ?? 0.4,
                    scalars.SolidShadowProcess ?? 0.5,
                    scalars.SolidShadowWidth ?? 0.8
                ]};
                uniforms.rampSolidStrength = { value: scalars.SolidShadowStrength ?? 1.0 };

                break;
        }
    }

    async function setFurShellUniforms(uniforms, scalars) {
        uniforms.invFurLayers = { value: 1.0 / Math.min(24, scalars.FurLevel > 0 ? Math.max(1, Math.round(scalars.FurLevel)) : 12) };
        uniforms.furLength = { value: (scalars.Height ?? 0.5333) * (0.7 / 0.5333) * (scalars.FurWPOScale ?? 1.0) * instance.activeChar.scale };

        uniforms.furFlowMap = { value: await loadTex(`${cfg.TEXTURES_PATH}T_Normal_Flowmap_40001_N.png`, false) };
        uniforms.furFlowScale = { value: scalars.FlowmapScale ?? 1.0 };
        uniforms.furTiling = { value: (scalars.HeightMapSize ?? 1.0) * (scalars.FurUVScale ?? 1.0) };
        uniforms.furFlowInt = { value: scalars.FlowMapInt ?? 0.0 };
        uniforms.furNoise = { value: await loadTex(`${cfg.TEXTURES_PATH}T_FurHeight_M.png`, false) };
        uniforms.furStretch = { value: 1.0 };
        uniforms.furThreshold = { value: scalars.FurThresholdScale ?? 1.0 };

        for (const tex of [uniforms.furNoise.value, uniforms.furFlowMap.value])
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    }

    async function setFurFinUniforms(uniforms, matData) {
        const { Scalars: scalars = {}, Switches: switches = {} } = matData;

        uniforms.furAtlas = { value: await loadTex(`${cfg.TEXTURES_PATH}T_Fur_M.png`, false) };
        uniforms.furBlendIntensity = { value: scalars.FurBlendIntensity ?? 0.0 };
        uniforms.furUseMainTexAlpha = { value: scalars.UseMainTexAlpha ?? 0.0 };

        if (!uniforms.furTangentClip)
            uniforms.furTangentClip = { value: !!switches.UseTangentClip };

        if (uniforms.furTangentClip.value) {
            uniforms.furRimFadeMin = { value: scalars.ParallaxRimFadeMin ?? 0.0 };
            uniforms.furRimFadeMax = { value: scalars.ParallaxRimFadeMax ?? 1.0 };
        }

        uniforms.furAlphaIntensity = { value: scalars.FurAlphaIntensity ?? 1.0 };
    }

    function setupHatShadow(part, defines, uniforms) {
        defines.RAY_STEPS = cfg.RAY_STEPS;
        uniforms.invRaySteps = { value: 1.0 / cfg.RAY_STEPS };

        const hatShadow = instance.activeChar.hatShadow;
        if (part === "Face") uniforms.maxRayDistance = hatShadow.maxRayDistance;
        else Object.assign(uniforms, hatShadow);

        if (!instance.upDepthTarget) setupDepthTarget(instance, "upDepthTarget");
        uniforms.upDepth = { value: instance.upDepthTarget.depthTexture };
    }

    async function applyCharDefinesUniforms(part, texPrefix, matData, defines, uniforms) {
        const { Scalars: scalars = {} } = matData;
        const mcPrefix = `${cfg.TEXTURES_PATH}CharacterCubeMaps/T_MC_premake`;

        switch (instance.charOrOutfit) {
            case "Iuno":
                if (defines.IS_BODY)
                    uniforms.metallicBrightness.value = 1.4;

                switch (part) {
                    case "Tacet":
                        delete defines.IS_TACET;
                        break;
                }

                break;
            case "Galbrena":
                switch (part) {
                    case "Up":
                    case "Down":
                        uniforms.subsurfaceColor.value = [0, 0, 0];
                        uniforms.skinSubsurfaceColor.value = [0, 0, 0];
                        break;
                    case "Tacet":
                        uniforms.useUv4.value = false;
                        break;
                }
                break;
            case "Denia":
                switch (part) {
                    case "Fur":
                        uniforms.base = { value: await loadTex(`${texPrefix.replace(part, "Cloth")}_D.png`) };
                        break;
                    case "Cloth":
                        defines.HAS_VISIBILITY_MASK = true;
                        defines.HAS_MILKWAY = true;
                        defines.HAS_FUR = true;
                        uniforms.visibilityMask = { value: await loadTex(`${texPrefix}_HairBow_VisibilityMask.png`, false) };
                        uniforms.useVisibilityMask = { value: false };
                        uniforms.outlineMask = { value: await loadTex(`${texPrefix}_OutlineMask.png`, false) };
                        uniforms.sparkleTiling = { value: 8.0 };
                        uniforms.useMainTexA = { value: false };
                        break;
                    case "Hair":
                        defines.HAS_DENIA_FX = true;
                        uniforms.starTiling = { value: 5.0 };
                        uniforms.addStars = { value: false };
                        uniforms.invSparkleTiling = { value: 1.0 / 6.0 };
                        break;
                    case "Up":
                        uniforms.enableFtmDiscard.value = true;
                        break;
                    case "Down":
                        defines.HAS_MILKWAY = true;
                        defines.HAS_DENIA_FX = true;
                        uniforms.sparkleTiling = { value: 8.0 }; // Same as Cloth
                        uniforms.addStars = { value: true };
                        break;
                }
                break;
            case "Denia_2":
                switch (part) {
                    case "Fx":
                        defines.HAS_MILKWAY = true;
                        uniforms.aCutoff.value = 0.8;
                        uniforms.sparkleTiling = { value: 8.0 };
                        uniforms.isDeniaChest = { value: true };
                        break;
                    case "Up":
                        defines.HAS_MILKWAY = true;
                        uniforms.time = { value: 0.0 };
                        uniforms.sparkleTiling = { value: 8.0 };
                        uniforms.shouldGlowRed = { value: true };
                        break;

                    // Same as Denia, except: − Cloth outlineMask, + Down subsurfaceColor

                    case "Cloth":
                        defines.HAS_MILKWAY = true;
                        uniforms.sparkleTiling = { value: 8.0 };
                        break;
                    case "Hair":
                        defines.HAS_DENIA_FX = true;
                        uniforms.starTiling = { value: 6.0 };
                        uniforms.addStars = { value: false };
                        uniforms.invSparkleTiling = { value: 1.0 / 6.0 };
                        break;
                    case "Up":
                        uniforms.enableFtmDiscard.value = true;
                        break;
                    case "Down":
                        defines.HAS_MILKWAY = true;
                        defines.HAS_DENIA_FX = true;
                        uniforms.sparkleTiling = { value: 8.0 };
                        uniforms.subsurfaceColor.value = [0, 0, 0];
                        uniforms.addStars = { value: true };
                        break;
                }
                break;
            case "Denia_3":
                switch (part) {
                    case "Body":
                        defines.HAS_VISIBILITY_MASK = true;
                        uniforms.visibilityMask = { value: await loadTex(`${texPrefix}_VisibilityMask.png`, false) };
                        uniforms.useVisibilityMask = { value: !!uniforms.visibilityMask.value };
                        break;
                    case "Fx":
                        defines.HAS_MILKWAY = true;
                        uniforms.aCutoff.value = 0.8;
                        uniforms.sparkleTiling = { value: 8.0 };
                        uniforms.isDeniaChest = { value: true };
                        break;
                    case "Cloth":
                        defines.HAS_MILKWAY = true;
                        uniforms.sparkleTiling = { value: 8.0 };
                        break;
                }
                break;
            case "Denia_4":
                switch (part) {
                    case "Hair":
                        defines.HAS_DENIA_FX = true;
                        uniforms.starTiling = { value: 5.0 };
                        uniforms.addStars = { value: false };
                        uniforms.invSparkleTiling = { value: 1.0 / 6.0 };
                        break;
                    case "Cloth":
                        defines.HAS_MILKWAY = true;
                        uniforms.sparkleTiling = { value: 8.0 };
                        break;
                }
                break;
            case "Augusta":
                switch (part) {
                    case "Taiyangguan":
                        defines.OVERRIDE_VERTEX_COLORS = true;
                        uniforms.colorG = { value: 0.29752 };
                        // uniforms.colorB = { value: 0.00158 };
                        uniforms.metallicBrightness.value = 3.0;
                        break;
                }
                break;
            case "Shorekeeper":
                if (defines.IS_BODY) {
                    uniforms.useAllMetalness.value = false;
                    uniforms.useAllMetalnessForFx.value = false;
                }

                switch (part) {
                    case "Bangs":
                        defines.USE_TANGENT_BASIS = true;
                        setupHatShadow(part, defines, uniforms);
                        break;
                    case "Up":
                        defines.HAS_VISIBILITY_MASK = true;
                        uniforms.visibilityMask = {
                            value: await loadTex(`${texPrefix.replace(part, "")}Veil_VisibilityMask.png`, false)
                        };
                        uniforms.useVisibilityMask = { value: false };
                        break;
                }

                break;
            case "Aemeath":
                switch (part) {
                    case "Bangs":
                        uniforms.hairOffset = { value: [0.17619, 0.869602, 1.623412] };
                        break;
                    case "Fx":
                        defines.IS_AEMEATH_FX = true;
                        defines.USE_TANGENT_BASIS = true;

                        const steps = scalars.ParallaxSteps;
                        defines.PARALLAX_STEPS = steps;
                        uniforms.parallaxScale = { value: 0.9238 / (steps * 10.0) };
                        uniforms.layerDepth = { value: 1.0 / steps };

                        // uniforms.nrm = { value: await loadTex(`${texPrefix}_N.png`, false) };
                        // uniforms.colorBlendMask = { value: await loadTex(`${cfg.TEXTURES_PATH}${instance.skin.folder}/T_Heart_ColorBlendMask_FX.png`, false) };

                        texPrefix = texPrefix.replace(part, "");
                        // uniforms.fxAlpha = { value: await loadTex(`${texPrefix}Alpha_FX.png`, false) };
                        uniforms.idMap = { value: await loadTex(`${texPrefix}Heart_ID.png`, false) };

                        uniforms.emissionColor = { value: [1, 1, 1] };
                        uniforms.emissionStrength = { value: 1.0 };
                        uniforms.hasEmission = { value: true };

                        uniforms.heartGamma = { value: 1.45 };
                        break;
                    case "Item":
                        uniforms.emissionColor.value = [1, 1, 1];
                    case "Up":
                    case "Down":
                        uniforms.useAllMetalness.value = false;
                        break;
                }
                break;
            case "Anna":
                if (defines.IS_BODY) {
                    uniforms.useAllMetalness.value = false;
                    uniforms.metallicMatCap = { value: await loadTex(`${mcPrefix}09_D.png`) };
                }

                switch (part) {
                    case "Bangs":
                        defines.USE_TANGENT_BASIS = true;
                        uniforms.disableThirdBand = { value: true };
                        break;
                    case "Up":
                        uniforms.enableFtmDiscard.value = true;
                    case "Down":
                        uniforms.useAllMetalnessForFx.value = false;
                        break;
                }

                break;
        }

        uniforms.hasOutlineMask = { value: !!uniforms.outlineMask?.value };
        uniforms.hasSubsurfaceColor = { value: uniforms.subsurfaceColor?.value.some(v => v > 0) };
        uniforms.hasSkinSubsurfaceColor = { value: uniforms.skinSubsurfaceColor?.value.some(v => v > 0) };
    }

    async function applyUniformsBasedOnDefines(part, texPrefix, matData, defines, uniforms) {
        const { Scalars: scalars = {} } = matData;

        if (defines.IS_HAIR) {
            uniforms.hasRamp.value = part === "Bangs" || (uniforms.hasRamp.value === false ? false : !!defines.USE_TANGENT_BASIS);

            if (uniforms.hasRamp.value)
                await setHairShadowUniforms(uniforms, scalars, texPrefix);
        } else if (defines.HAS_FUR) {
            await setFurShellUniforms(uniforms, scalars);
        } else if (defines.IS_FUR) {
            await setFurFinUniforms(uniforms, matData);
        }

        if (defines.HAS_MILKWAY || defines.HAS_DENIA_FX) {
            if (!uniforms.time) uniforms.time = { value: 1.0 };
            uniforms.sparkleTimeSpeed = { value: scalars.SparkleTimeSpeed || -0.04 };
            if (!uniforms.starTiling) uniforms.starTiling = { value: (uniforms.sparkleTiling?.value ?? 8.0) / 2 };
        }

        if (defines.HAS_MILKWAY) {
            const milkway = await loadTex(`${cfg.TEXTURES_PATH}T_Wenli_${part === "Cloth" ? 230046 : 10025}.png`);
            const sparkle = await loadTex(`${cfg.TEXTURES_PATH}T_Sparkle_SDF.png`, false);

            milkway.wrapS = milkway.wrapT = sparkle.wrapS = sparkle.wrapT = THREE.RepeatWrapping;

            uniforms.milkway = { value: milkway };
            uniforms.sparkle = { value: sparkle };

            if (!uniforms.isDeniaChest) {
                uniforms.isDeniaChest = { value: false };

                const path = `${cfg.TEXTURES_PATH}${instance.charOrOutfit}/${instance.activeChar.texPrefix}${part}_MilkwayMask.png`;
                uniforms.milkwayMask = { value: await loadTex(path, false) };
            }

            uniforms.shouldGlowRed = { value: uniforms.shouldGlowRed?.value ?? false };
        }

        if (defines.HAS_DENIA_FX) {
            const fx = await loadTex(`${cfg.TEXTURES_PATH}${instance.charOrOutfit}/${instance.activeChar.texPrefix}${part}_FX.png`);
            fx.wrapS = fx.wrapT = THREE.RepeatWrapping;
            uniforms.fx = { value: fx };

            if (uniforms.invSparkleTiling?.value > 0.0) {
                const sparkle = await loadTex(`${cfg.TEXTURES_PATH}T_Sparkle_SDF.png`, false);
                sparkle.wrapS = sparkle.wrapT = THREE.RepeatWrapping;
                uniforms.sparkle = { value: sparkle };
            }
        }
    }

    function setMmdVertexColorUniforms(part, uniforms) {
        switch (instance.charOrOutfit) {
            case "Denia_3":
            case "Denia_4":
                switch (part) {
                    case "Face":
                        uniforms.colorG = { value: 0.21119 };
                        uniforms.colorB = { value: 0.70649 };
                        break;
                    case "Bangs":
                    case "BengdaiBangs02":
                        uniforms.colorG = { value: 0.1565 };
                        uniforms.colorB = { value: 0.02103 };
                        break;
                    case "Hair":
                        uniforms.colorG = { value: 0.17206 };
                        uniforms.colorB = { value: 0.01123 };
                        break;
                    case "Up":
                    case "Body":
                        uniforms.colorG = { value: 0.32715 };
                        uniforms.colorB = { value: 0.02125 };
                        break;
                    case "Down":
                    case "Bengdai":
                        uniforms.colorG = { value: 0.32149 };
                        uniforms.colorB = { value: 0.01694 };
                        break;
                    case "Cloth":
                        uniforms.colorG = { value: 0.34079 };
                        uniforms.colorB = { value: 0.05157 };
                        break;
                }
                break;
        }
    }

    function createMat(part, defines, uniforms) {
        const mat = new THREE.ShaderMaterial({
            name: part,
            lights: true,
            defines: defines,
            uniforms: Object.assign(Object.assign({}, THREE.UniformsLib.lights), uniforms),
            vertexShader: instance.vertexShader,
            fragmentShader: instance.fragmentShader
        });

        if (defines.IS_BODY && part !== "Taiyangguan") {
            defines.USE_TANGENT_BASIS = true;

            if (mat.transparent = !uniforms.useMainTexA.value)
                mat.side = THREE.DoubleSide;

            return mat;
        }

        switch (part) {
            case "Eye":
                defines.USE_TANGENT_BASIS = true;
                break;
            case "Fur":
                mat.side = THREE.DoubleSide;
                mat.depthWrite = false;
            case "Tacet":
                mat.transparent = true;
                break;
            case "Fx":
                if (defines.IS_AEMEATH_FX) mat.transparent = true;
                break;
            case "BengdaiHair02":
                mat.visible = false;
                break;
        }

        return mat;
    }

    async function applyMats(useThreeMat = null, returnMatsOnly = false) {
        if (!instance.cachedMats) instance.cachedMats = {};

        useThreeMat ??= instance.useThreeMat;
        const mats = instance.cachedMats[`${instance.skin.folder}${useThreeMat}`] || [];

        if (mats.length > 1) {
            instance.mesh.material = mats;
            return;
        }

        await warmCache();

        for (let part of instance.activeChar.parts) {
            let texPrefix = `${cfg.TEXTURES_PATH}${instance.skin.folder}/${instance.skin.texPrefix}${part}`;

            const matData = await getJson(`${texPrefix.replace("T_", "MI_")}.json`);
            const { Scalars: scalars = {}, Colors: colors = {}, Switches: switches = {} } = matData;

            if (part === "Up02") {
                texPrefix = texPrefix.slice(0, -2);
                part = part.slice(0, -2);
            }

            if (useThreeMat) {
                mats.push(new THREE.MeshStandardMaterial({
                    map: await loadTex(`${texPrefix}_D.png`) ||
                         await loadTex(`${cfg.TEXTURES_PATH}${instance.charOrOutfit}/${instance.activeChar.texPrefix}${part}_D.png`)
                }));
                continue;
            }

            const defines = {};

            const uniforms = THREE.UniformsUtils.clone(cfg.DEFAULT_UNIFORMS);
            instance.paletteIdx = applyPaletteUniforms(cfg.PALETTES, instance.paletteIdx, uniforms);
            uniforms.base = { value: await loadTex(`${texPrefix}_D.png`) };

            if (instance.activeChar.repeatWrapping.includes(part))
                uniforms.base.value.wrapS = uniforms.base.value.wrapT = THREE.RepeatWrapping;

            uniforms.useMainTexA = { value: switches.UseMainTexA > 0.5 };

            const emissionColor = colors.EmissionColor;

            if (emissionColor && uniforms.useMainTexA.value && emissionColor.R + emissionColor.G + emissionColor.B > 0) {
                uniforms.emissionColor = { value: [emissionColor.R, emissionColor.G, emissionColor.B] };
                uniforms.emissionStrength = { value: scalars.EmissionStrength ?? 1.0 };
            }

            uniforms.hasEmission = { value: !!uniforms.emissionColor?.value };

            await applyPartDefinesUniforms(part, texPrefix, matData, defines, uniforms);
            await applyCharDefinesUniforms(part, texPrefix, matData, defines, uniforms);
            await applyUniformsBasedOnDefines(part, texPrefix, matData, defines, uniforms);

            if (instance.activeChar.isMmd) {
                defines.OVERRIDE_VERTEX_COLORS = true;
                setMmdVertexColorUniforms(part, uniforms); 
            }

            mats.push(createMat(part, defines, uniforms));
        }

        instance.cachedMats[`${instance.skin.folder}${useThreeMat}`] = mats;

        if (returnMatsOnly) return mats;
        else instance.mesh.material = mats;
    }

    return { applyMats };
};