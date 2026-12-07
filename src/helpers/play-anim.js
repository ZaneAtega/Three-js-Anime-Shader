import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { config as cfg } from "../config/config.js";

const gltfLoader = new GLTFLoader();

const playClip = (mixer, clip) => {
    mixer.clipAction(clip).setLoop(THREE.LoopRepeat, Infinity).play();
    mixer.update(0);
};

const _filterTrack = (name, boneNames, hasStartRot, mode, excl, incl) => {
    if (
        !boneNames.has(THREE.PropertyBinding.parseTrackName(name).nodeName) ||
        name.startsWith("Root") || name.startsWith("全ての親") ||
        hasStartRot && (name.startsWith("Bip001.") || name.startsWith("センター")) ||
        name.startsWith("Bip001Head") || name.startsWith("頭")
    ) return false;

    const isHair = name.includes("Hair");
    const isIncl = incl.some(bone => name.includes(bone));

    if (mode === "body")
        return !isHair && !isIncl;

    if (mode === "hair")
        return (isHair || isIncl) && !excl.some(bone => name.includes(bone));

    return true;
};

async function getClip(url, skeleton, hasStartRot, mode = "body", excl = [], incl = [], interpolation = null) {
    const gltf = await gltfLoader.loadAsync(url);
    const boneNames = new Set(skeleton.bones.map(bone => bone.name));

    if (mode === "all") {
        excl = incl = [];
    } else {
        excl = excl.map(i => `Bone_Hair${String(i).padStart(3, "0")}`);
        incl = incl.map(i => `Bone_Piao${String(i).padStart(3, "0")}`);
    }

    for (let i = 0; i < 1; i++) { // i < gltf.animations.length
        const anim = gltf.animations[i];
        const tracks = [];

        for (const track of anim.tracks) {
            if (!_filterTrack(track.name, boneNames, hasStartRot, mode, excl, incl)) continue;

            if (interpolation) track.setInterpolation(interpolation);
            tracks.push(track);
        }

        anim.tracks = tracks;
    }

    return gltf.animations[0];
}

function _logBoneTransforms(mixer, skeleton) {
    const valuesByBone = {};

    mixer.update();

    for (const bone of skeleton.bones)
        valuesByBone[bone.name] = {
            position: bone.position.toArray(),
            quaternion: bone.quaternion.toArray(),
            scale: bone.scale.toArray()
        };

    console.log(JSON.stringify(valuesByBone));
}

async function playAnim(instance) {
    if (!instance.clipCache) instance.clipCache = {};

    instance.mixer?.stopAllAction();

    const mixer = new THREE.AnimationMixer(instance.mesh);

    let clip = instance.clipCache[instance.charOrOutfit];
    let hairClip = instance.clipCache[`${instance.charOrOutfit}Hair`];

    if (clip) playClip(mixer, clip);
    if (hairClip) playClip(mixer, hairClip);

    if (clip || hairClip) {
        instance.mixer = mixer;
        return;
    }

    const {
        startRot,
        startAnim,
        startPose,
        scale,
        hairAnimSource,
        hairAnimExcl: excl,
        hairAnimIncl: incl
    } = instance.activeChar;

    const isInit = !instance.existingModels[instance.charOrOutfit];
    const animsPath = `${cfg.ANIMS_PATH}${instance.charOrOutfit}/`;

    if (startAnim) {
        clip = await getClip(
            `${animsPath}${startAnim}.glb`, instance.mesh.skeleton, !!startRot, hairAnimSource === "body" ? "all" : "body", excl, incl
        );
        playClip(mixer, clip);
        instance.clipCache[instance.charOrOutfit] = clip;
    } else if (isInit && startPose) {
        instance.mixer?.uncacheRoot(instance.mesh);
        instance.mixer = null;

        const poseData = await fetch(`${animsPath}${startPose}.json`) .then(r => r.json());
        for (const [boneName, data] of Object.entries(poseData)) {
            const bone = instance.mesh.skeleton.getBoneByName(boneName);
            if (!bone) continue;

            bone.position.fromArray(data.position).multiplyScalar(scale * 100);
            bone.quaternion.fromArray(data.quaternion);
            bone.scale.fromArray(data.scale);
        }
    }

    if (isInit && startRot) {
        const rootBone = instance.mesh.skeleton.getBoneByName("Bip001") || instance.mesh.skeleton.getBoneByName("センター");
        rootBone.rotateZ(THREE.MathUtils.degToRad(startRot.z));
        rootBone.rotateX(THREE.MathUtils.degToRad(startRot.x));
        rootBone.rotateY(THREE.MathUtils.degToRad(startRot.y));
    }

    if (hairAnimSource && hairAnimSource !== "body") {
        hairClip = await getClip(`${animsPath}${hairAnimSource}.glb`, instance.mesh.skeleton, false, "hair", excl, incl);
        playClip(mixer, hairClip);
        instance.clipCache[`${instance.charOrOutfit}Hair`] = hairClip;
    }

    if (clip || hairClip)
        instance.mixer = mixer;
}

export { gltfLoader, getClip, playClip, playAnim };