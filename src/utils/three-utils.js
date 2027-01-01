import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as MikkTSpace from "three/examples/jsm/libs/mikktspace.module.js";
import { computeMikkTSpaceTangents } from "../three/BufferGeometryUtils.js";

const HIDDEN_MAT = new THREE.MeshBasicMaterial({ visible: false });
const _textureLoader = new THREE.TextureLoader();
let maxAnisotropy;

function setupThree(instance, pixelRatio, insertTarget, camSettings, dirLightIntensity = 1, dirLightHelperSize = 0) {
    const scene = new THREE.Scene();
    scene.background = null;

    const cam = new THREE.PerspectiveCamera(camSettings[0], window.innerWidth / window.innerHeight, camSettings[1], camSettings[2]);
    scene.add(cam);
    instance.cam = cam;

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.useLegacyLights = false;
    instance.renderer = renderer;

    maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    instance.canvas = renderer.domElement;
    insertTarget[0].insertAdjacentElement(insertTarget[1], instance.canvas);

    const controls = new OrbitControls(cam, instance.canvas);
    controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN };
    controls.enableDamping = true;
    const adjustCamNearFar = () => {
        const dist = controls.getDistance();
        cam.near = Math.min(Math.max(dist - camSettings[1], 1), camSettings[1]);
        cam.far = Math.min(Math.max(cam.near, dist) + camSettings[3], camSettings[4]);
        cam.updateProjectionMatrix();
    };
    controls.addEventListener("change", adjustCamNearFar);
    instance.controls = controls;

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

async function loadOrComputeTangents(url, mesh, uv = "uv") {
    const precomputed = await fetch(url)
        .then(r => r.ok && !r.headers.get("content-type")?.includes("text/html") ? r.arrayBuffer() : null)
        .catch(() => null);

    if (precomputed) {
        mesh.geometry.setAttribute("tangent", new THREE.BufferAttribute(new Float32Array(precomputed), 4));
        return;
    }

    mesh.geometry = computeMikkTSpaceTangents(mesh.geometry, MikkTSpace, uv, false);

    /*
    Object.assign(document.createElement("a"), {
        href: URL.createObjectURL(new Blob([mesh.geometry.attributes.tangent.array])),
        download: `${Date.now()}.bin`
    }).click();
    */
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
        _textureLoader.load(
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
            null, // onProgress
            () => resolve(null)
        );
    });
}

function adjustSat(hex, sat) {
    const c = new THREE.Color(hex); // sRGB -> linear
    const lum = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;

    return c.setRGB(
        lum + (c.r - lum) * sat,
        lum + (c.g - lum) * sat,
        lum + (c.b - lum) * sat
    );
}

function cloneWithRenderTargets(origMats, uniforms, textures, keep = true) {
    const texUniforms = Object.keys(textures);
    const mats = [];

    for (const origMat of origMats) {
        const matched = [];
        const restore = [];

        for (const u of texUniforms) {
            if (!origMat.uniforms?.[u]?.value) continue;

            origMat.uniforms[u].value = null;

            if (uniforms.includes(u)) matched.push(u);
            else restore.push(u);
        }

        const mat = origMat.clone();

        for (const u of texUniforms) {
            if (matched.includes(u) || restore.includes(u))
                origMat.uniforms[u].value = textures[u];

            if (matched.includes(u) && keep)
                mat.uniforms[u].value = textures[u];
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

    const rotAxis = rotation.axis ? new THREE.Vector3(...rotation.axis) : null;
    const rotAngle = rotation.angle ? THREE.MathUtils.degToRad(rotation.angle) : null;

    const simplified = new Float32Array(Math.ceil(count / step) * 3);
    let ptr = 0;

    for (let i = 0; i < count; i += step) {
        pos.fromBufferAttribute(positions, i);

        if (rotAngle) {
            pos.sub(center);
            pos.applyAxisAngle(rotAxis, rotAngle);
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

const isFacingCam = (() => {
    const DEFAULT_FORWARD = [0, 1, 0];

    const toCam = new THREE.Vector3();
    const fwd = new THREE.Vector3();
    const quat = new THREE.Quaternion();

    return (cam, mesh, fwdAxis = DEFAULT_FORWARD, flip = false) => (flip ? -1 : 1) * (
        toCam.subVectors(cam.position, mesh.position)
        .dot(fwd.fromArray(fwdAxis).applyQuaternion(mesh.getWorldQuaternion(quat)))
    ) > 0;
})();

function updateTimeUniforms(t, mats, addlCond = false) {
    if (addlCond || t === 0) return;

    for (const mat of mats)
        if (mat.uniforms?.time?.value) mat.uniforms.time.value = t;
}

const updateHeadUniforms = (() => {
    const DEFAULT_RIGHT = [0, 0, 1];
    const DEFAULT_FORWARD = [0, 1, 0];

    return function(headBone, mats, right = DEFAULT_RIGHT, fwd = DEFAULT_FORWARD) {
        for (const mat of mats) {
            if (!mat.uniforms?.headRight) continue;

            mat.uniforms.headRight.value.set(...right).transformDirection(headBone.matrixWorld);
            mat.uniforms.headForward.value.set(...fwd).transformDirection(headBone.matrixWorld);
        }
    };
})();

const updateScreenUniform = (mats, readBuffer) => mats.forEach(mat => {
    if (mat.uniforms?.screenSize)
        mat.uniforms.screenSize.value.set(readBuffer.width, readBuffer.height);
});

function onWindowResize(cam, renderer, pixelRatio, renderTargets = [], composer = null) {
    const w = window.innerWidth, h = window.innerHeight;

    cam.aspect = w / h;
    cam.updateProjectionMatrix();

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);

    for (const target of renderTargets)
        target.setSize(renderer.domElement.width, renderer.domElement.height);

    composer?.setSize(w, h);
}

export {
    HIDDEN_MAT, setupThree,
    loadOrComputeTangents, getGeometrySize, pruneMorphTargets,
    loadTex, adjustSat, cloneWithRenderTargets, getColor,
    createProxyGeometry,
    isFacingCam, updateTimeUniforms, updateHeadUniforms, updateScreenUniform,
    onWindowResize
};