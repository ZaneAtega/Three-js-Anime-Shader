import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import { config as cfg } from "../config/config.js";

let maxAnisotropy;

function setupThree(instance, insertTarget, fov = 50, dirLightIntensity = 1, dirLightHelperSize = 0) {
    const scene = new THREE.Scene();
    scene.background = null;

    instance.camera = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight);
    scene.add(instance.camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.physicallyCorrectLights = true;
    instance.renderer = renderer;

    maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    instance.canvas = renderer.domElement;
    insertTarget[0].insertAdjacentElement(insertTarget[1], instance.canvas);

    instance.controls = new OrbitControls(instance.camera, instance.canvas);
    instance.controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN };

    instance.dirLight = new THREE.DirectionalLight(0xFFFFFF, dirLightIntensity);
    instance.ambientLight = new THREE.AmbientLight(0xFFFFFF);
    scene.add(instance.dirLight, instance.ambientLight);

    if (dirLightHelperSize > 0) {
        instance.dirLightHelper = new THREE.DirectionalLightHelper(instance.dirLight, dirLightHelperSize, 0xFFFFFF);
        instance.dirLightHelper.visible = false;
        scene.add(instance.dirLightHelper);
    }

    instance.scene = scene;
}

function setupDepthTarget(instance) {
    instance.depthTarget = new THREE.WebGLRenderTarget(1, 1, {
        depthBuffer: true,
        depthTexture: new THREE.DepthTexture(1, 1)
    });

    instance.depthMaterial = new THREE.MeshBasicMaterial({
        colorWrite: false,
        side: THREE.DoubleSide
    });
}

function getGeometrySize(geometry, mb = true) {
    let bytes = 0;

    for (const attr of Object.values(geometry.attributes))
        bytes += attr.array.byteLength;

    if (geometry.index)
        bytes += geometry.index.array.byteLength;

    return mb ? (bytes / 1024 / 1024).toFixed(2) : bytes;
}

function pruneMorphTargets(mesh, keep) {
    const morphs = mesh.geometry.morphAttributes.position;
    const names = mesh.morphTargetDictionary;

    const empty = new THREE.BufferAttribute(new Float32Array(mesh.geometry.attributes.position.array.length), 3);

    for (let name in names) {
        if (keep.has(name)) continue;

        const oldBuffer = morphs[names[name]];
        morphs[names[name]] = empty;
        if (oldBuffer?.array) oldBuffer.array = null;
    }

    mesh.geometry.needsUpdate = true;
}

function loadTex(url, colorSpace = THREE.SRGBColorSpace, flipY = true) {
    return new Promise((resolve) => {
        new THREE.TextureLoader().load(
            url,
            (tex) => {
                if (colorSpace === false)
                    colorSpace = THREE.NoColorSpace;

                tex.colorSpace = colorSpace;

                if (colorSpace === THREE.NoColorSpace) {
                    tex.generateMipmaps = false;
                    tex.minFilter = THREE.LinearFilter;
                }

                tex.anisotropy = maxAnisotropy;
                tex.flipY = flipY;
                resolve(tex);
            },
            undefined,
            () => resolve(null)
        );
    });
}

function cloneWithRenderTargets(origMats, uniforms, textures, keep = true) {
    const mats = [];

    for (const origMat of origMats) {
        const matched = [];

        for (const u of uniforms) {
            if (!origMat.uniforms?.[u]?.value) continue;

            matched.push(u);
            origMat.uniforms[u].value = null;
        }

        const mat = origMat.clone();

        for (const u of matched) {
            origMat.uniforms[u].value = textures[u];
            if (keep) mat.uniforms[u].value = textures[u];
        }

        mats.push(mat);
    }

    return mats;
}

const getColor = (c, fallback = [0.0, 0.0, 0.0]) => c ? [c.R, c.G, c.B] : fallback;

function createProxyGeometry(mesh, step = 1, rotation = {}) {
    const positions = mesh.geometry.attributes.position;
    const count = positions.count;

    const pos = new THREE.Vector3();

    const center = new THREE.Vector3();
    for (let i = 0; i < count; i++) center.add(pos.fromBufferAttribute(positions, i));
    center.divideScalar(count);

    const rotationAxis = rotation.axis ? new THREE.Vector3(...rotation.axis) : undefined;
    const rotationAngle = rotation.angle ? THREE.MathUtils.degToRad(rotation.angle) : undefined;

    const simplified = new Float32Array(Math.ceil(count / step) * 3);
    let ptr = 0;

    for (let i = 0; i < count; i += step) {
        pos.fromBufferAttribute(positions, i);

        if (rotationAngle) {
            pos.sub(center);
            pos.applyAxisAngle(rotationAxis, rotationAngle);
            pos.add(center);
        }

        pos.applyMatrix4(mesh.matrixWorld);

        simplified[ptr++] = pos.x;
        simplified[ptr++] = pos.y;
        simplified[ptr++] = pos.z;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(simplified, 3));
    if (step < 2) geometry.setIndex(mesh.geometry.index);

    /*
    const originalSize = getGeometrySize(mesh.geometry);
    const proxySize = getGeometrySize(geometry);
    console.log(`${originalSize}MB -> ${proxySize}MB (-${((1 - proxySize / originalSize) * 100).toFixed(2)}%)`);
    */

    return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, visible: false }));
}

function updateTimeUniforms(t, mats, addlCond = false) {
    if (addlCond || t === 0) return;

    for (const mat of mats)
        if (mat.uniforms?.time?.value) mat.uniforms.time.value = t;
}

const isFacingCamera = (camera, mesh, forwardAxis = [0, 1, 0], flip = false) => (flip ? -1 : 1) * (
    new THREE.Vector3().subVectors(camera.position, mesh.position).normalize()
    .dot(new THREE.Vector3(...forwardAxis).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion())))
) > 0;

function onWindowResize(camera, renderer, renderTargets = [], composer = null) {
    const [w, h] = [window.innerWidth, window.innerHeight];

    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(w, h, false);

    for (const target of renderTargets)
        target.setSize(renderer.domElement.width, renderer.domElement.height);

    composer?.setSize(w, h);
}

export {
    setupThree, setupDepthTarget,
    getGeometrySize, pruneMorphTargets,
    loadTex, cloneWithRenderTargets, getColor,
    createProxyGeometry,
    updateTimeUniforms, isFacingCamera,
    onWindowResize
};