import { MathUtils } from "three";
import { config } from "./config.js";

const defaults = { // -Z Forward, Y Up
    addlInherit: {},
    scale: 0.01,

    repeatWrapping: [],
    useEyeHighlights: true,
    skins: [],

    outlineHairBurnStrength: 0.0,
    bangsOutlineColorsBlend: 0.0,

    headRotAxis: "x",
    flipIsFacingCam: true,
    headRotAxisUpDown: "z",

    startRot: null,
    camDistAxis: "z",
    camDistMult: 1,
    camOffset: { x: 0, y: 0, z: 0 },
    controlsOffset: { x: 0, y: 0, z: 0 },

    hitboxRot: {}
};

export const chars = {
    Iuno: {
        parts: ["Bangs", "Hair", "Face", "Up", "Down", "Alpha", "Eye", "Tacet"],
        toggleableLayers: [{ parts: ["Alpha"], toggleClothing: true }],
        texPrefix: "T_R2T1YounuoMd10011",
        eyeHighlight: "eyehi",

        scale: 1,
        flipIsFacingCam: false,

        startAnim: "Calm",
        hairAnimSource: "Shy",

        camDistMult: 1.2,
        camOffset: { x: -15.5, y: 0, z: 0 },
        controlsOffset: { x: -2, y: -0.5, z: 0 },

        hitboxOffset: { x: 3.5, y: -1, z: 3.875 },

        msg: "Tap me, please?",
        voicelines: {
            main: [
                "play_favor_word_younuo_atk_heavyatk01_01",
                "play_favor_word_younuo_atk_heavyatk01_03",
                "play_favor_word_younuo_com_fly_01",
                "play_favor_word_younuo_com_openbox_01",
                "play_favor_word_younuo_com_openbox_03",
                "play_favor_word_younuo_skill_exitskill_02",
                "play_favor_word_younuo_skill_exitskill_double_02",
                "play_favor_word_younuo_skill_qte_01",
                "play_favor_word_younuo_skill_qte_02",
                "play_favor_word_younuo_skill_qte_03",
                "play_favor_word_younuo_sys_jointeam_01",
                "play_favor_word_younuo_sys_jointeam_02"
            ],
            toggleClothing: [
                "play_favor_word_younuo_com_behitfly_03",
                "play_favor_word_younuo_com_openbox_03"
            ]
        }
    },
    Galbrena: {
        parts: ["Bangs", "Hair", "Face", "Up", "Down", "Cloth", "Eye", "Tacet"],
        texPrefix: "T_R2T1CalbrenaMd10011",
        eyeHighlight: "eyehi",
        skins: { "Galbrena-2": { texPrefix: "T_NHT1CalbrenaChaopin", parts: ["Bangs", "Down", "Eye", "Hair", "Up"] } },

        startAnim: "Hand-on-Hip",
        hairAnimSource: "body",

        camDistMult: 0.975,
        camOffset: { x: 14, y: 0, z: 0 },
        controlsOffset: { x: 0.5, y: 0, z: 0 },

        hitboxOffset: { x: 4, y: -3, z: 1.5 },

        msg: "Tap me.",
        voicelines: {
            intro: ["play_favor_word_jiabeilina_sys_jointeam_01"],
            main: [
                "play_favor_word_jiabeilina_com_openbox_03",
                "play_favor_word_jiabeilina_com_openbox_03_02",
                "play_favor_word_jiabeilina_sys_gacha",
                "play_favor_word_jiabeilina_sys_rankup03"
            ]
        }
    },
    Denia: { 
        parts: ["Bangs", "Hair", "Face", "Up", "Down", "Cloth", "Fur", "Eye"],
        customToggleLayers: true,
        texPrefix: "T_R2T1DaniyaMd10011",
        hasFtm: true,

        eyeHighlight: "hi1",
        outlineHairBurnStrength: 0.7,
        bangsOutlineColorsBlend: 0.6,

        startAnim: "Shy",
        hairAnimSource: "body",
        // hairAnimExcl: [2], // Hair.glb
        // hairAnimIncl: [1, 2, 3, 60, 61, 65, 66], // Hair.glb

        camDistMult: 0.975,
        camOffset: { x: -6, y: 0, z: 0 },
        headOffsetY: -9,
        hitboxOffset: { x: 7.75, y: -2, z: -5 },

        msg: "Go ahead, tap me~",
        voicelines: {
            intro: ["937", "600-2", "905-1"],
            main: [
                "015-1", "015-2", "063", "070-1", "070-2", "138", "176", "226", "238", "326", "432", "507-1",
                "507-2", "507-3", "527", "543", "570", "574", "600-1", "600-3", "662", "673", "863", "905-2"
            ]
        }
    },
    Denia_2: {
        parts: ["Face", "Cloth", "Fx", "Eye", "Bangs", "Hair", "Up", "Down"],
        useEyeHighlights: false,

        headOffsetX: -10,
        headOffsetY: -5,

        startAnim: "Complain",
        camDistMult: 1.025,
        camOffset: { x: -12, y: 0, z: 0 },
        controlsOffset: { x: -0.5, y: 0.5, z: 0 },
        hitboxOffset: { x: 3, y: -1.75, z: 2.5 },

        msg: "Tap me.",
        introVoicelines: null,
        voicelines: { main: ["138", "226", "527", "673",   "025", "222", "270", "356", "361", "384", "396", "517", "589", "794", "985", "997"] }
    },
    Denia_3: {
        addlInherit: { Denia: ["bgmClass", "voicelinesPath"] },
        parts: ["Body", "Cloth", "Fx", "Hair", "Eye", "Bangs", "Face", "Down"],
        isMmd: true,

        headOffsetY: -10,

        startPose: "Hand-on-Hip",
        hairAnimSource: null,

        camDistMult: 1.175,
        camOffset: { x: 2, y: 0, z: 0 },
        controlsOffset: { x: 0, y: -0.25, z: 0 },

        hitboxOffset: { x: -95, y: -2.25, z: 1 }
    },
    Denia_4: {
        addlInherit: { Denia_2: ["msg", "voicelines", "voicelinesPath", "bgmClass"] },
        parts: ["Eye", "Face", "Bengdai", "Cloth", "Down", "Up", "BengdaiBangs02", "BengdaiHair02", "Hair", "Bangs"],
        useEyeHighlights: false,

        isMmd: true,
        headOffsetY: -24,

        startPose: "Stand",
        hairAnimSource: null,

        camDistMult: 1.2125,
        camOffset: { x: -5, y: 0, z: 0 }, // y: -15
        controlsOffset: { x: 0, y: 0.25, z: 0 },

        hitboxOffset: { x: 20.5, y: -0.75, z: 17.5 }
    },
    Augusta: {
        parts: ["Bangs", "Hair", "Face", "Up", "Down", "Cloth", "Alpha", "Eye", "Taiyangguan", "Tacet"],
        toggleableLayers: [ 
            { parts: ["Taiyangguan"], toggleClothing: false },
            { parts: ["Cloth"], toggleClothing: true },
            { parts: ["Down", "Alpha"], toggleClothing: true }
        ],
        texPrefix: "T_R2T1AogusitaMd10011",
        eyeHighlight: "eye highlight",

        startAnim: "Calm",
        hairAnimSource: "body",
        camDistMult: 1.1,
        camOffset: { x: -15, y: 0, z: 0 },
        hitboxOffset: { x: 0.5, y: -1, z: -3.5 },

        msg: "Go on, tap me.",
        voicelines: {
            intro: [
                "play_favor_word_aogusita_sys_introduction",
                "play_favor_word_aogusita_com_fly_01",
                "play_favor_word_aogusita_skill_qte_01",
                "play_favor_word_aogusita_skill_qte_02",
                "play_favor_word_aogusita_skill_qte_03",
                "play_favor_word_aogusita_skill_qte_double_02",
                "play_favor_word_aogusita_skill_qte_double_03",
                "play_favor_word_aogusita_sys_jointeam_02"
            ],
            main: [
                "play_favor_word_aogusita_sys_jointeam_02",
                "play_favor_word_aogusita_sys_worry_01",
                "play_favor_word_aogusita_sys_toplayer03_01",
                "play_favor_word_aogusita_sys_toplayer03_02",

                "play_favor_word_aogusita_com_behitfly_03_02",
                "play_favor_word_aogusita_idle_idle03",
                "play_favor_word_aogusita_sys_worry_02",
                "play_favor_word_aogusita_idle_idle01",
                "play_favor_word_aogusita_sys_foodhate", // play_favor_word_aogusita_sys_worry_03
                "play_favor_word_aogusita_sys_rankup05_02",
                "play_favor_word_aogusita_sys_rankup05_01"
            ],
            toggleClothing: [
                "play_favor_word_aogusita_com_behitfly_02",
                "play_favor_word_aogusita_com_hpdown03",
                "play_favor_word_aogusita_com_behitfly_03_02",
                "play_favor_word_aogusita_idle_idle03",
                "play_favor_word_aogusita_sys_worry_02",
                "play_favor_word_aogusita_idle_idle01",
                "play_favor_word_aogusita_sys_foodhate",
                "play_favor_word_aogusita_sys_rankup05_02",
                "play_favor_word_aogusita_sys_rankup05_01"
            ]
        }
    },
    Shorekeeper: {
        parts: ["Bangs", "Hair", "Face", "Up", "Down", "Alpha", "Eye", "Up02"],
        customToggleLayers: true,
        texPrefix: "T_R2T1ShouanrenMd10011",

        eyeHighlight: "highlight",
        useOldEyebrowsHet: true,

        hatShadow: {
            maxRayDistance: { value: 700.0 },
            ssShadowBrightness: { value: 0.8 },
            ssShadowSaturation: { value: 1.4 }
        },

        startAnim: "Nature",
        hairAnimSource: "Shy",
        hairAnimIncl: [1, 11, 12, 13, 21, 22, 23, 62, 81, 82],

        camDistMult: 1.15,
        camOffset: { x: -19, y: 0, z: 0 },
        controlsOffset: { x: 0, y: -1.25, z: 0 },

        hitboxRot: { axis: [0, 0, 1], angle: -25 },
        hitboxOffset: { x: 1.5, y: -1, z: 4 },

        msg: "Won't you tap me?",
        voicelines: {
            intro: [
                "play_favor_word_shouanren_sys_jointeam_01",
                "play_favor_word_shouanren_sys_gacha",
                "play_favor_word_shouanren_sys_to_player01",
                "play_favor_word_shouanren_idle_idle01_03",
                "play_favor_word_shouanren_sys_introduction",
                "play_favor_word_shouanren_sys_to_player02_02",
                "play_favor_word_shouanren_sys_rankup05_01"
            ],
            main: [
                "play_favor_word_shouanren_idle_idle01_03",
                "play_favor_word_shouanren_sys_introduction",
                "play_favor_word_shouanren_sys_to_player02_02",

                "play_favor_word_shouanren_com_openbox_01",
                "play_favor_word_shouanren_sys_story_obj_02",
                "play_favor_word_shouanren_sys_taste",
                "play_favor_word_shouanren_sys_to_player02_01",
                "play_favor_word_shouanren_sys_rankup05_03",

                "play_favor_word_shouanren_sys_jointeam_02",
                "play_favor_word_shouanren_idle_idle01_01",
                "play_favor_word_shouanren_idle_idle01_02",
                "play_favor_word_shouanren_sys_rankup03",
                "play_favor_word_shouanren_idle_idle02",
                "play_favor_word_shouanren_sys_foodhate",
                "play_favor_word_shouanren_sys_story_obj_01",
                "play_favor_word_shouanren_sys_rankup05_02",
                "play_favor_word_shouanren_sys_rankup05_01",
            ],
            toggleClothing: [
                "play_favor_word_shouanren_sys_jointeam_02",
                "play_favor_word_shouanren_idle_idle01_01",
                "play_favor_word_shouanren_idle_idle01_02",
                "play_favor_word_shouanren_sys_rankup03",
                "play_favor_word_shouanren_idle_idle02",
                "play_favor_word_shouanren_sys_foodhate",
                "play_favor_word_shouanren_sys_story_obj_01",
                "play_favor_word_shouanren_sys_rankup05_02",
                "play_favor_word_shouanren_sys_rankup05_01",

                "play_favor_word_shouanren_com_behitfly_01",
                "play_favor_word_shouanren_com_behitfly_02"
            ]
        }
    },
    Aemeath: {
        parts: ["Bangs", "Hair", "Face", "Up", "Down", "Fx", "Item", "Eye"],
        texPrefix: "T_R2T1AimisiMd10011",
        hasFtm: true,

        eyeHighlight: "eye_highlight",
        bangsOutlineColorsBlend: 0.5,

        startAnim: "Thinking",
        hairAnimSource: "body",

        camOffset: { x: -12.25, y: 0, z: 0 },
        controlsOffset: { x: -2, y: 1, z: 0 },
        camDistMult: 0.975,

        hitboxOffset: { x: 3, y: -1.5, z: 2.5 },

        msg: "C'mon, tap me!",
        voicelines: {
            intro: [
                "play_favor_word_aimisi_humanform_skill_skill01_01",
                "play_favor_word_aimisi_humanform_skill_skill01_03",
                "play_favor_word_aimisi_humanform_com_engage",
                "play_favor_word_aimisi_sys_jointeam_03",
                "play_favor_word_aimisi_humanform_skill_skill03_02",
                "play_favor_word_aimisi_sys_gacha_02",
                "play_favor_word_aimisi_sys_rankup04",
                "play_favor_word_aimisi_sys_introduction",
                "play_favor_word_aimisi_sys_rankup05"
            ],
            main: [
                "play_favor_word_aimisi_humanform_skill_skill01_02",
                "play_favor_word_aimisi_humanform_com_openbox_01",
                "play_favor_word_aimisi_sys_dream",
                "play_favor_word_aimisi_sys_gacha",
                "play_favor_word_aimisi_sys_storyexp",
                "play_favor_word_aimisi_sys_toplayer02",
                "play_favor_word_aimisi_sys_foodhate",
                "play_favor_word_aimisi_idle_idle03",
                "play_favor_word_aimisi_sys_about_moning"
            ]
        }
    },
    Anna: {
        parts: ["Bangs", "Hair", "Face", "Up", "Down", "Cloth", "Eye", "Alpha", "Tacet", "Hat", "HatAlpha"],
        toggleableLayers: [ { parts: ["Hat", "HatAlpha"], toggleClothing: false } ],
        texPrefix: "T_R2T1AnnaMd10011",
        hasFtm: true,

        eyeHighlight: "eyehi",
        bangsOutlineColorsBlend: null,
        hairSaturation: 1.0,

        skins: {
            "Anna-2": {
                texPrefix: "T_R2T1AnnaMd10011",
                parts: ["Up", "Hair", "Down", "Cloth", "Bangs", "Alpha", "Tacet", "Hat", "HatAlpha"]
            }
        },

        startAnim: "Complain",
        hairAnimSource: "body",
        camDistMult: 0.85,
        camOffset: { x: -0.25, y: 0, z: 0 },
        hitboxOffset: { x: 0.75, y: -1.75, z: -2.5 },

        msg: "Don't be shy, tap me~",
        voicelines: {
            intro: [
                "ja_vo_anna_sys_introduction_word",
                "ja_vo_anna_sys_jointeam_01_word",
                "ja_vo_anna_sys_jointeam_02_word",
                "ja_vo_anna_sys_jointeam_03_word_02",
                "735",
                "ja_vo_anna_burst_burst02_02_word",
                "ja_vo_anna_burst_burst02_01_word",
                "ja_vo_anna_com_accelerate_word",
                "ja_vo_anna_sys_rankup05_word",
                "ja_vo_anna_sys_birthcele_word_02"
            ],
            main: [
                "ja_vo_anna_idle_idle02_word",
                "ja_vo_anna_sys_jointeam_03_word",
                "ja_vo_anna_atk_atk04_01_tone",
                "ja_vo_anna_sys_rankup03_word",
                "ja_vo_anna_com_openbox_03_word",
                "ja_vo_anna_sys_rankup02_word",
                "ja_vo_anna_com_behitfly_02_word",
                "ja_vo_anna_com_behitfly_01_word",
                "ja_vo_anna_com_behitfly_03_tone",
                "ja_vo_anna_com_behit_03_tone",
                "ja_vo_anna_com_fly_02_tone",
                "ja_vo_anna_com_fly_03_tone",
                "ja_vo_anna_sys_gacha_word",
                "ja_vo_anna_sys_gacha_word_02",
                "ja_vo_anna_idle_idle02_word_02",
                "ja_vo_anna_sys_rankup05_word_02",
                "ja_vo_anna_idle_idle01_word",
                "ja_vo_anna_idle_idle01_word_02",
                "ja_vo_anna_idle_idle03_word",
                "ja_vo_anna_idle_idle03_word_02",
                "ja_vo_anna_idle_idle03_word_03",
                "ja_vo_anna_idle_idle03_word_04",
                "ja_vo_anna_idle_idle03_word_05",
                "ja_vo_anna_sys_foodlike_word",
                "ja_vo_anna_sys_birthcele_word"
            ],
            toggleClothing: [
                "ja_vo_anna_com_behit_01_tone",
                "ja_vo_anna_com_behit_02_tone"
            ]
        }
    }
};

for (let [char, cfg] of Object.entries(chars)) {
    const headOffset = { x: cfg.headOffsetX, y: cfg.headOffsetY };

    cfg = {
        ...defaults,
        ...chars[char.split("_")[0]],
        ...cfg,
        voicelinesPath: char,
        bgmClass: char.toLowerCase(),
    };

    for (const [name, skin] of Object.entries(cfg.skins))
        cfg.skins[name] = { folder: name, ...skin };

    if (cfg.isMmd) {
        cfg.hasFtm = false;
        [cfg.headRotAxis, cfg.headRotAxisUpDown, cfg.headForward] = ["y", "x", "z"];
    } else {
        cfg.headForward = ["x", "y", "z"].find(axis => axis !== cfg.headRotAxis && axis !== cfg.headRotAxisUpDown);
    }

    cfg.headOffsetX = headOffset.x ? MathUtils.degToRad(headOffset.x) : 0;
    cfg.headOffsetY = headOffset.y ? MathUtils.degToRad(headOffset.y) : 0;

    if (cfg.startPose !== undefined)
        cfg.startAnim = "";

    cfg.camDistMult *= config.FOV_FACTOR;
    cfg.camOffset.x *= config.FOV_FACTOR;

    chars[char] = cfg;
}

for (const char of Object.values(chars))
    for (const [parent, keys] of Object.entries(char.addlInherit))
        for (const key of keys)
            char[key] = chars[parent][key];