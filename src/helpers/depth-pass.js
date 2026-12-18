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
uniform sampler2D visibilityMask;
varying vec2 vUv;

void main() {
    if (texture2D(visibilityMask, vUv).g != 1.0) discard;
    gl_FragColor = vec4(vec3(gl_FragCoord.z), 1.0);
}`;

const DEPTH_MAT = new THREE.MeshBasicMaterial({
    colorWrite: false,
    side: THREE.DoubleSide
});

const _cachedMats = {};
let _prev = null;

export function setupDepthTarget(instance) {
    instance.depthTarget = new THREE.WebGLRenderTarget(1, 1, {
        depthBuffer: true,
        depthTexture: new THREE.DepthTexture(1, 1)
    });
}

function _applyDepthMats(charOrOutfit, mesh) {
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
            shader.fragmentShader = FRAGMENT;
        };

        mat.customProgramCacheKey = () => "visibilityMask";
        mats.push(mat);
    }

    mesh.material = mats;
    _cachedMats[key] = [...mats];
    return true;
}

export function updateDepthUniforms(
    charOrOutfit, mesh,
    readBuffer, cam,
    skinName, lookup,
    target,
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

    if (target.width !== w || target.height !== h) {
        target.depthTexture.dispose();
        lookup.depthTex = target.depthTexture = new THREE.DepthTexture(w, h);
        target.setSize(w, h);
        rebindUniforms = true;
    }

    if (!_applyDepthMats(charOrOutfit, mesh)) return;

    const outlineMats = outlineMesh.material;
    outlineMesh.material = [];

    renderer.setRenderTarget(target);
    renderer.render(scene, cam);
    renderer.setRenderTarget(null);

    for (let i = 0; i < origMats.length; i++) {
        mesh.material[i] = origMats[i];
        outlineMesh.material[i] = outlineMats[i];
    }

    if (!rebindUniforms) return;

    for (const mat of mesh.material) {
        if (mat.uniforms?.depthTex) {
            mat.uniforms.depthTex.value = target.depthTexture;
            _prev = id;
        }
    }
}