import * as THREE from "three";

import { props as propsCfg } from "../config/props.js";
import { config as cfg } from "../config/config.js";
import { getJson } from "../utils/web-utils.js";
import { gltfLoader, getClip, playClip } from "./play-anim.js";
import { customToggleLayers } from "./toggle-layers.js";
import { updateTimeUniforms } from "../utils/three-utils.js";
import { createButterflyMat } from "../character-effects/shorekeeper-butterfly.js";

const PROPS_PATH = `${cfg.MODELS_PATH}props/`;
const _activeProps = [];
const meshCache = {};
const _mixers = [];
const _clipCache = {};

async function attachProps(charOrOutfit, fbxLoader, charMesh, scale, useThreeMat, scene) {
    const props = propsCfg[charOrOutfit];
    if (!props) return;

    _activeProps.length = 0;
    _mixers.length = 0;

    for (const prop of props) {
        const key = `${charOrOutfit}${prop.name}`;

        let mesh = meshCache[key];

        if (mesh) {
            _activeProps.push(mesh);
            continue;
        }

        const propsPath = `${PROPS_PATH}${charOrOutfit}/`;

        mesh = await new Promise((resolve, reject) => {
            fbxLoader.load(`${propsPath}${prop.name}.fbx`, resolve, null, reject);
        }).then(model => model.getObjectByProperty("type", "SkinnedMesh"));

        const root = mesh.skeleton.getBoneByName("Root");
        charMesh.skeleton.getBoneByName(prop.parentBone).add(root);

        root.scale.setScalar(prop.scale);
        root.rotation.set(...Object.values(prop.rotation).map(THREE.MathUtils.degToRad));
        root.position.copy(prop.position).multiplyScalar(scale);

        mesh.material = await _setupMats[charOrOutfit](prop.name, charOrOutfit, propsPath);
        mesh.visible = false;
        scene.add(mesh);
        _activeProps.push(mesh);
        meshCache[key] = mesh;

        if (!prop.anim) continue;

        const mixer = new THREE.AnimationMixer(mesh);
        mixer.timeScale = prop.anim.timeScale ?? 1;

        const anim = `${propsPath}${prop.anim.name}.glb`;
        const clip = _clipCache[anim] || await getClip(anim, mesh.skeleton, false, "all", [], [], prop.anim.interpolation);
        playClip(mixer, clip);

        if (!_clipCache[anim]) _clipCache[anim] = clip;
        _mixers.push(mixer);
    }

    setPropsVisibility(!useThreeMat);
    customToggleLayers[charOrOutfit]?.(false);
}

function updateProps(delta, t) {
    for (const mixer of _mixers) mixer.update(delta);
    for (const prop of _activeProps) updateTimeUniforms(t, prop.material);
}

const setPropsVisibility = visible => _activeProps.forEach(prop => prop.visible = visible);

const resetProps = () => {
    setPropsVisibility(false);
    _activeProps.length = 0;
};

const setPropsColorGrading = enable => _activeProps.forEach(prop =>
    prop.material.forEach(mat => mat.uniforms.enableColorGrading.value = enable)
);

async function _setupMatsShorekeeper(name, charOrOutfit, propsPath) {
    const uniforms = {
        time: { value: 1.0 },
        exposure: { value: 0.8 },
        gamma: { value: 1.2 },
        enableColorGrading: { value: true }
    };

    const shadersPath = `${cfg.SHADERS_PATH}props/${charOrOutfit}/`;
    const vertex = await fetch(`${shadersPath}vertexShader.glsl`).then(res => res.text());
    const fragment = await fetch(`${shadersPath}fragmentShader.glsl`).then(res => res.text());

    return [
        await createButterflyMat(uniforms, await getJson(`${propsPath}MI_${name}.json`), "body", propsPath, vertex, fragment),
        await createButterflyMat(uniforms, await getJson(`${propsPath}MI_${name}_2.json`), "glow", propsPath, vertex, fragment)
    ]
}

const _setupMats = {
    Shorekeeper: _setupMatsShorekeeper
};

export { meshCache, attachProps, updateProps, setPropsVisibility, resetProps, setPropsColorGrading };