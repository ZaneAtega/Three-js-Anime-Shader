import * as THREE from "three";
import { config as cfg } from "../config/config.js";
import { getJson } from "../utils/web-utils.js";
import { loadTex } from "../utils/three-utils.js";

const VERSION = "SH"; // SH02
const ASSETS = `${cfg.MODELS_PATH}props/Denia/`;
const SHADERS = `${cfg.SHADERS_PATH}props/Denia/`;

// Placement relative to the rift's width (tip to tip)
const SIZE = 0.22; // raise for a bigger black hole
const DEPTH = 0.35; // Controls how far behind the rift the hole sits and how much it shifts with camera movement
const DROP = 0.03; // lower to move it up

const BLOOM_COMPENSATION = {
    gain: 0.75, // lower if the ring is still blown out
    gamma: 1.4 // above 1 darkens mid-tones more than highlights: raise if the center is washed out
};
const BG_GAIN = 0.6;

const ORBIT_SCALE = 0.27, DOT_SCALE = 0.5, SLOTS = 32; // sparkles
const DEMO_PPU = 540 / (12 * Math.tan(THREE.MathUtils.degToRad(20))); // demo pixels per unit at 1080p

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100000);
const flatCam = new THREE.Camera();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;

const hdrOpts = { type: THREE.HalfFloatType, depthBuffer: false };
const hdr = new THREE.WebGLRenderTarget(1, 1, { ...hdrOpts, samples: 4 });
const output = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
const pyramid = [1, 2, 4, 8, 16, 32].map(n => ({ n, t: [0, 1, 2].map(() => new THREE.WebGLRenderTarget(1, 1, hdrOpts)) }));

export const blackHoleTexture = output.texture;

const res = new THREE.Vector2(), size = new THREE.Vector2();
const left = new THREE.Vector3(), right = new THREE.Vector3(), center = new THREE.Vector3();
const forward = new THREE.Vector3(), toCam = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const clearColor = new THREE.Color();
const rifts = new WeakMap(); // mesh -> vertex indices of the rift's side tips
const layers = [];

let loading = null;
let sparkles = null;

// Display stage (bloom + tone curve)
const QUAD_VERT = `varying vec2 v;void main(){v=position.xy*0.5+0.5;gl_Position=vec4(position.xy,0.0,1.0);}`;

const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT, fragmentShader, depthTest: false, depthWrite: false,
    uniforms: Object.fromEntries(uniforms.map(k => [k, { value: k === "d" ? new THREE.Vector2() : null }]))
});

const blurMat = pass(`uniform sampler2D a;uniform vec2 d;uniform float r;varying vec2 v;
void main(){vec3 s=texture2D(a,v).rgb;float n=1.0,sg=max(r/2.0,0.5);
for(int i=1;i<=32;i++){float x=float(i);if(x>ceil(r))break;float w=exp(-0.5*x*x/(sg*sg));
s+=(texture2D(a,v+d*x).rgb+texture2D(a,v-d*x).rgb)*w;n+=2.0*w;}
gl_FragColor=vec4(s/n,1.0);}`, ["a", "d", "r"]);
const mixMat = pass(`uniform sampler2D a,b;uniform float wa,wb,t;varying vec2 v;
void main(){gl_FragColor=vec4(max(texture2D(a,v).rgb-t,0.0)*wa+texture2D(b,v).rgb*wb,1.0);}`, ["a", "b", "wa", "wb", "t"]);
const toneMat = pass(`uniform sampler2D a,b;uniform float gain,gamma;varying vec2 v;
void main(){vec3 x=clamp(texture2D(a,v).rgb+texture2D(b,v).rgb*0.95,0.0,65504.0);
vec3 y=clamp(((x*60.0+16.906)*x+0.64)/((x*60.0+0.79)*x+23.04)-0.027778,0.0,1.0);
vec3 color=pow(y,vec3(1.0/2.2));

color = pow(color, vec3(gamma)) * gain;

gl_FragColor = vec4(color, 1.0);}`, ["a", "b", "gain", "gamma"]);

function draw(renderer, material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, flatCam);
}

// k: on-screen size of the hole relative to the demo, so the glow scales with camera distance
function display(renderer, k, compensate) {
    const blur = (src, out, tmp, r, n) => {
        const u = blurMat.uniforms;
        u.a.value = src.texture; u.d.value.set(n / res.x, 0); u.r.value = r;
        draw(renderer, blurMat, tmp);
        u.a.value = tmp.texture; u.d.value.set(0, n / res.y);
        draw(renderer, blurMat, out);
        return out;
    };
    const mix = (a, b, wa, wb, t, out) => {
        const u = mixMat.uniforms;
        u.a.value = a.texture; u.b.value = b.texture; u.wa.value = wa; u.wb.value = wb; u.t.value = t;
        draw(renderer, mixMat, out);
        return out;
    };
    const [full, ...mips] = pyramid;
    blur(hdr, full.t[0], full.t[1], 2 * k, 1);
    let src = mix(full.t[0], full.t[0], 0.65, 0, 0.35, full.t[2]);
    for (const { n, t } of mips) src = blur(src, t[0], t[1], 1, n);

    const level = (i, width) => {
        const { n, t } = pyramid[i];
        return blur(t[0], t[2], t[1], width / n * k, n);
    };
    let acc = level(5, 685.4);
    acc = mix(acc, acc, 0.092, 0, 0, pyramid[5].t[0]);
    for (const [i, width, w] of [[4, 407, 1.01], [3, 106.4, 0.376], [2, 26.4, 0.448]])
        acc = mix(level(i, width), acc, w, 1, 0, pyramid[i].t[0]);

    toneMat.uniforms.a.value = hdr.texture;
    toneMat.uniforms.b.value = acc.texture;

    toneMat.uniforms.gain.value = compensate ? BLOOM_COMPENSATION.gain : 1.0;
    toneMat.uniforms.gamma.value = compensate ? BLOOM_COMPENSATION.gamma : 1.0;

    draw(renderer, toneMat, output);
}

async function loadScene(fbxLoader) {
    const [config, sparkleData, vertexShader] = await Promise.all([
        getJson(`${ASSETS}layers.json`),
        getJson(`${ASSETS}sparkles.json`),
        fetch(`${SHADERS}vertexShader.glsl`).then(r => r.text())
    ]);
    const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    white.needsUpdate = true;
    const textures = {};
    // layers.json keeps the demo's paths: only "<folder>/<file>" matters here
    const texture = (path, linear) => path.includes("DefaultColorWhite") ? white : textures[path] ??=
        loadTex(`${ASSETS}${path.split("/").slice(-2).join("/")}`, linear ? false : THREE.SRGBColorSpace).then(t => {
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            return t;
        });
    const order = { protal: 0, halo: 2, disk: 3, ring: 4 };

    for (const l of config[VERSION]) {
        if (l.name === "bg") continue; // alternative background
        let geometry = new THREE.PlaneGeometry(2, 2);
        if (l.mesh) {
            const fbx = await new Promise((resolve, reject) =>
                fbxLoader.load(`${ASSETS}${l.mesh.split("/").pop()}`, resolve, null, reject));
            fbx.traverse(o => { if (o.isMesh) geometry = o.geometry; });
        }
        const { uv, uv1, uv2 } = geometry.attributes;
        geometry.setAttribute("aUv1", uv1 || uv2 || uv);

        const uniforms = {
            uTime: { value: 0 }, uRes: { value: res }, uParticle: { value: 0 },
            uFull: { value: l.name === "protal" ? 1 : 0 },
            uColor: { value: new THREE.Vector4(...l.color.map((c, i) => l.name === "protal" && i < 3 ? c * BG_GAIN : c)) },
            uDyn0: { value: new THREE.Vector4(...l.dyn0) },
            uDyn1: { value: new THREE.Vector4(...l.dyn1) },
            uQuat: { value: new THREE.Vector4(...l.quat) },
            uScale: { value: new THREE.Vector3(...l.scale) },
            uOffset: { value: new THREE.Vector3() }
        };
        for (const k of ["Base", "Second", "Mask", "Dissolve", "Noise"])
            uniforms[`t${k}`] = { value: await texture(l.textures[k], k === "Noise") };

        const fragmentFile = l.name === "protal" ? "portal" : l.name;
        const material = new THREE.ShaderMaterial({
            uniforms, vertexShader,
            fragmentShader: await fetch(`${SHADERS}${fragmentFile}.glsl`).then(r => r.text()),
            transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
            blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor,
            blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor
        });

        if (l.name === "base") { // the sparkle particles' material
            sparkles = createSparkles(sparkleData, material, geometry);
            continue;
        }
        const mesh = new THREE.Mesh(geometry, material);
        mesh.renderOrder = order[l.name];
        mesh.frustumCulled = false;
        scene.add(mesh);
        layers.push(mesh);
    }
}

function createSparkles(data, material, geometry) {
    const meshes = Array.from({ length: SLOTS }, () => {
        const m = material.clone();
        for (const [k, u] of Object.entries(material.uniforms))
            if (u.value?.isTexture || k === "uRes") m.uniforms[k] = u; // share, don't copy
        m.uniforms.uParticle.value = 1;
        m.uniforms.uDyn0.value.set(0, 0, 1, 1);
        m.uniforms.uDyn1.value.set(1, 1, 0, 1);
        const mesh = new THREE.Mesh(geometry, m);
        mesh.renderOrder = 5;
        mesh.frustumCulled = false;
        scene.add(mesh);
        return mesh;
    });

    return time => {
        for (const m of meshes) m.visible = false;
        const list = data.particles[VERSION], last = Math.floor(time * data.rate);
        for (let n = last; n >= 0 && n > last - SLOTS; n--) {
            const p = list[(n * 37) % list.length], age = time - n / data.rate;
            if (age >= p.life) continue;
            const f = Math.min(age * data.fps, p.frames.length - 1), i = Math.floor(f), j = Math.min(i + 1, p.frames.length - 1);
            const [x, y, z, s, r, g, b, a] = p.frames[i].map((v, c) => v + (p.frames[j][c] - v) * (f - i));
            const mesh = meshes[n % SLOTS], u = mesh.material.uniforms;
            mesh.visible = true;
            u.uTime.value = age;
            u.uColor.value.set(r, g, b, a);
            u.uOffset.value.set(-y, z, x).multiplyScalar(ORBIT_SCALE);
            u.uScale.value.setScalar(Math.max(s, 0) * 100 * DOT_SCALE);
        }
    };
}

function findTips({ geometry, material }) {
    const pos = geometry.attributes.position, idx = geometry.index;
    let min = -1, max = -1;

    for (const group of geometry.groups) {
        if (material[group.materialIndex].name !== "Fx") continue;

        for (let i = group.start; i < group.start + group.count; i++) {
            const v = idx ? idx.getX(i) : i;
            if (min < 0 || pos.getX(v) < pos.getX(min)) min = v;
            if (max < 0 || pos.getX(v) > pos.getX(max)) max = v;
        }
    }

    return min < 0 ? null : [min, max];
}

function skinnedPosition(mesh, i, target) {
    target.fromBufferAttribute(mesh.geometry.attributes.position, i);
    return mesh.applyBoneTransform(i, target).applyMatrix4(mesh.matrixWorld);
}

export async function setupDeniaBlackHole(mesh, charOrOutfit, fbxLoader) {
    await (loading ??= loadScene(fbxLoader));

    rifts.set(mesh, {
        geometry: null,
        tips: null //  the rift's leftmost and rightmost vertices in bind pose
    }); 
}

export function updateDeniaBlackHole(renderer, mainCam, mesh, bloomPass, t) {
    const rift = rifts.get(mesh);
    if (!rift) return;

    if (rift.geometry !== mesh.geometry) {
        rift.geometry = mesh.geometry;
        rift.tips = findTips(mesh);
    }
    if (!rift.tips) return;

    skinnedPosition(mesh, rift.tips[0], left);
    skinnedPosition(mesh, rift.tips[1], right);
    center.addVectors(left, right).multiplyScalar(0.5);
    const width = left.distanceTo(right);
    forward.subVectors(right, left).cross(UP).normalize();
    if (forward.dot(toCam.subVectors(mainCam.position, center)) < -width) return; // seen from behind

    center.addScaledVector(forward, -DEPTH * width).addScaledVector(UP, -DROP * width);
    const unit = SIZE * width;

    // Same view as the main camera, in the demo's units with the hole at the origin
    cam.position.subVectors(mainCam.position, center).divideScalar(unit);
    cam.quaternion.copy(mainCam.quaternion);
    cam.fov = mainCam.fov;
    cam.aspect = mainCam.aspect;
    cam.zoom = mainCam.zoom;
    cam.updateProjectionMatrix();

    renderer.getDrawingBufferSize(size);
    if (!size.equals(res)) {
        res.copy(size);
        hdr.setSize(res.x, res.y);
        output.setSize(res.x, res.y);
        for (const { n, t } of pyramid)
            for (const target of t) target.setSize(Math.ceil(res.x / n), Math.ceil(res.y / n));
    }

    for (const layer of layers) layer.material.uniforms.uTime.value = t;
    sparkles?.(t);

    const clearAlpha = renderer.getClearAlpha();
    renderer.getClearColor(clearColor);
    renderer.setClearColor(0x000000, 1);
    renderer.setRenderTarget(hdr);
    renderer.render(scene, cam);

    const pixelsPerUnit = res.y * 0.5 * cam.projectionMatrix.elements[5] / cam.position.length();
    display(renderer, Math.min(pixelsPerUnit / DEMO_PPU, 1.5), bloomPass?.enabled);

    renderer.setClearColor(clearColor, clearAlpha);
    renderer.setRenderTarget(null);
}