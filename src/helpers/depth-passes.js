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
let _prevMesh = null;

export function setupDepthTarget(instance, name) {
    instance[name] = new THREE.WebGLRenderTarget(1, 1, {
        depthBuffer: true,
        depthTexture: new THREE.DepthTexture(1, 1)
    });
}

export function updateDepthUniforms(charOrOutfit, mesh, readBuffer, camera, depthTargets, outlineMesh, renderer, scene) {
    const [w, h] = [readBuffer.width, readBuffer.height];

    for (const mat of mesh.material) {
        if (!mat.uniforms?.depthScreen) continue;

        mat.uniforms.depthScreen.value.set(w, h);

        mat.uniforms.depthCam.value.set(
            camera.near,
            camera.far,
            camera.projectionMatrix.elements[0]
        );
    }

    let rebindUniforms = mesh !== _prevMesh;
    _prevMesh = mesh;

    const origMats = [...mesh.material];
    let outlineMats;

    for (const [name, target] of Object.entries(depthTargets)) {
        if (target.width !== w || target.height !== h) {
            target.depthTexture.dispose();
            target.depthTexture = new THREE.DepthTexture(w, h);
            target.setSize(w, h);
            rebindUniforms = true;
        }

        if (!_applyDepthMats[name](charOrOutfit, mesh)) return;

        outlineMats ??= [...outlineMesh.material];
        outlineMesh.material = [];

        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);

        for (let i = 0; i < origMats.length; i++) {
            mesh.material[i] = origMats[i];
            outlineMesh.material[i] = outlineMats[i];
        }
    }

    if (!rebindUniforms) return;

    for (const name of Object.keys(depthTargets)) {
        for (const mat of mesh.material)
            if (mat.uniforms?.[`${name}Depth`]) mat.uniforms[`${name}Depth`].value = depthTargets[name].depthTexture;
    }
}

function _applyDepthMatsRim(charOrOutfit, mesh) {
    let key = charOrOutfit;

    for (const mat of mesh.material) {
        if (!mat.uniforms) return;

        if (!mat.visible) key += "0";
        else if (!mat.uniforms.useVisibilityMask?.value) key += "1";
        else key += "2";
    }

    if (_cachedMats[key]) {
        mesh.material = [..._cachedMats[key]];
        return true;
    }

    const mats = [];

    for (let mat of mesh.material) {
        if (!mat.visible) {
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

        if (!mat.defines?.IS_BANGS) { // if (cfg.SEE_THROUGH_BANGS)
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

const _applyDepthMats = {
    rim: _applyDepthMatsRim,
    bangs: _applyDepthMatsBangs
};