import * as THREE from "three";
import { HIDDEN_MAT } from "../utils/three-utils.js";

const VERTEX = `
#include <common>
#include <skinning_pars_vertex>

varying vec2 vUv;

void main() {
    vUv = uv;

    #include <begin_vertex>
    #include <skinbase_vertex>
    #include <skinning_vertex>

    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
}`;

const FRAGMENT = `
void main() {
    gl_FragColor = vec4(vec3(gl_FragCoord.z), 1.0);
}`;

const VISIBILITY_MASK_FRAG = `
uniform sampler2D visibilityMask;
varying vec2 vUv;

${FRAGMENT.replace("{", "{ if (texture2D(visibilityMask, vUv).g != 1.0) discard;")}`;

const DEPTH_MAT = new THREE.MeshBasicMaterial({
    colorWrite: false,
    side: THREE.DoubleSide
});

const _cachedMats = {};
let _prev = null;

export function setupDepthTarget(instance, name = "depthTarget") {
    instance[name] = new THREE.WebGLRenderTarget(1, 1, {
        depthBuffer: true,
        depthTexture: new THREE.DepthTexture(1, 1)
    });
}

export function updateDepthUniforms(
    charOrOutfit, mesh,
    readBuffer, cam,
    skinName, lookup,
    targets,
    outlineMesh,
    renderer, scene
) {
    const w = readBuffer.width, h = readBuffer.height;

    for (const mat of mesh.material) {
        if (!mat.uniforms?.depthScreen) continue;

        mat.uniforms.depthScreen.value.set(w, h);
        mat.uniforms.depthCam.value.set(cam.near, cam.far, cam.projectionMatrix.elements[0]);
    }

    const id = `${mesh.uuid}${skinName}`;
    let rebindUniforms = id !== _prev;

    const origMats = [...mesh.material];
    let outlineMats;
    let fur, furMats;

    for (const [name, t] of Object.entries(targets)) {
        if (t.width !== w || t.height !== h) {
            t.depthTexture.dispose();
            t.depthTexture = new THREE.DepthTexture(w, h);
            if (!name) lookup.depthTex = t.depthTexture;
            t.setSize(w, h);
            rebindUniforms = true;
        }

        if (!_applyDepthMats[name](charOrOutfit, mesh)) return;

        outlineMats ??= outlineMesh.material;
        outlineMesh.material = [];

        if (!fur) {
            fur = mesh.getObjectByName("furShells") || {};
            furMats = fur.material;
            fur.material = [];
        }

        renderer.setRenderTarget(t);
        renderer.render(scene, cam);
        renderer.setRenderTarget(null);

        for (let i = 0; i < origMats.length; i++) {
            mesh.material[i] = origMats[i];
            outlineMesh.material[i] = outlineMats[i];
        }

        fur.material = furMats;
    }

    if (!rebindUniforms) return;

    for (const name of Object.keys(targets)) {
        const depthTex = name ? `${name}Depth` : "depthTex";

        for (const mat of mesh.material) {
            if (!mat.uniforms?.[depthTex]) continue;

            mat.uniforms[depthTex].value = targets[name].depthTexture;
            _prev = id;
        }
    }
}

function _getVisibilityKey(mats) {
    let key = "";

    for (const mat of mats) {
        if (!mat.uniforms) return;

        if (!mat.visible) key += "0";
        else if (!mat.uniforms.useVisibilityMask?.value) key += "1";
        else key += "2";
    }

    return key;
}

function _createMaskedDepthMats(mesh, addlCond = mat => false) {
    const mats = [];

    for (let mat of mesh.material) {
        if (!mat.visible || addlCond(mat)) {
            mats.push(HIDDEN_MAT);
            continue;
        }

        const hasMask = mat.uniforms.useVisibilityMask?.value;
        const mask = mat.uniforms.visibilityMask?.value;
        mat = DEPTH_MAT.clone();

        if (!hasMask) {
            mats.push(mat);
            continue;
        }

        mat.onBeforeCompile = shader => {
            shader.uniforms.visibilityMask = { value: mask };
            shader.vertexShader = VERTEX;
            shader.fragmentShader = VISIBILITY_MASK_FRAG;
        };

        mat.customProgramCacheKey = () => "visibilityMask";
        mats.push(mat);
    }

    return mats;
}

function _applyAllDepthMats(charOrOutfit, mesh) {
    let key = _getVisibilityKey(mesh.material);
    if (!key) return;

    key = `${charOrOutfit}${key}`;

    if (_cachedMats[key]) {
        mesh.material = [..._cachedMats[key]];
        return true;
    }

    const mats = _createMaskedDepthMats(mesh);
    mesh.material = mats;
    _cachedMats[key] = [...mats];
    return true;
}

function _applyDepthMatsBangs(charOrOutfit, mesh) {
    const key = `${charOrOutfit}Bangs`;

    if (_cachedMats[key]) {
        mesh.material = [..._cachedMats[key]];
        return true;
    }

    const mats = [];

    for (let mat of mesh.material) {
        if (!mat.uniforms) return;

        if (!mat.name.includes("Bangs")) {
            mats.push(HIDDEN_MAT);
            continue;
        }

        mat = DEPTH_MAT.clone();
        mat.onBeforeCompile = shader => Object.assign(shader, { vertexShader: VERTEX, fragmentShader: FRAGMENT });
        mats.push(mat);
    }

    mesh.material = mats;
    _cachedMats[key] = [...mats];
    return true;
}

function _applyDepthMatsHat(charOrOutfit, mesh) {
    let key = _getVisibilityKey(mesh.material);
    if (!key) return;

    key = `${charOrOutfit}${key}Hat`;

    if (_cachedMats[key]) {
        mesh.material = [..._cachedMats[key]];
        return true;
    }

    const mats = _createMaskedDepthMats(mesh, mat => !mat.name.includes("Up") && mat.name !== "Hat");
    mesh.material = mats;
    _cachedMats[key] = [...mats];
    return true;
}

const _applyDepthMats = {
    "": _applyAllDepthMats,
    bangs: _applyDepthMatsBangs,
    up: _applyDepthMatsHat
};