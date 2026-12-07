import * as THREE from "three";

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

const _cachedMats = {};
const _hiddenMat = new THREE.MeshBasicMaterial({ visible: false });

let depthMat;

export function setupDepthTarget(instance) {
    instance.depthTarget = new THREE.WebGLRenderTarget(1, 1, {
        depthBuffer: true,
        depthTexture: new THREE.DepthTexture(1, 1)
    });

    depthMat = new THREE.MeshBasicMaterial({
        colorWrite: false,
        side: THREE.DoubleSide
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
            mats.push(_hiddenMat);
            continue;
        }

        const hasMask = mat.uniforms.useVisibilityMask?.value;
        const mask = mat.uniforms.visibilityMask?.value;
        mat = depthMat.clone();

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

export function updateRimUniforms(charOrOutfit, mesh, readBuffer, depthTarget, camera, outlineMesh, renderer, scene) {
    const [w, h] = [readBuffer.width, readBuffer.height];

    for (const mat of mesh.material) {
        if (!mat.uniforms?.rimScreen) continue;

        mat.uniforms.rimScreen.value.set(w, h);
        if (depthTarget.width !== w || depthTarget.height !== h) depthTarget.setSize(w, h);

        mat.uniforms.rimCamera.value.set(
            camera.near,
            camera.far,
            camera.projectionMatrix.elements[0]
        );
    }

    const origMats = [...mesh.material];
    if (!_applyDepthMats(charOrOutfit, mesh)) return;

    const outlineMats = [...outlineMesh.material];
    outlineMesh.material = [];

    renderer.setRenderTarget(depthTarget);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);

    for (let i = 0; i < mesh.material.length; i++) {
        mesh.material[i] = origMats[i];
        outlineMesh.material[i] = outlineMats[i];
    }
}