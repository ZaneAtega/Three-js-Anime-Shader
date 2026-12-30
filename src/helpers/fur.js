import * as THREE from "three";
import { config as cfg } from "../config/config.js";

const FUR_IDS = { Cloth: 3 };

async function _loadPixels(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error();

    const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext("2d");
    ctx.drawImage(bmp, 0, 0);
    return ctx.getImageData(0, 0, bmp.width, bmp.height);
}

export async function setupFur(mesh, outlineMesh, skin) {
    const idMaps = {};
    let layers;

    const mats = mesh.material.map((base, i) => {
        if (!("HAS_FUR" in base.defines)) return base;

        const mat = base.clone();
        delete mat.defines.IS_BODY;
        layers ??= Math.round(1 / mat.uniforms.invFurLayers.value);

        delete base.defines.HAS_FUR;
        delete outlineMesh.material[i].defines.HAS_FUR;
        base.needsUpdate = outlineMesh.material[i].needsUpdate = true;

        return mat;
    });

    if (!layers) return;

    await Promise.all(mats.filter(mat => "HAS_FUR" in mat.defines).map(async mat => {
        idMaps[mat.name] = await _loadPixels(`${cfg.TEXTURES_PATH}${skin.folder}/${skin.texPrefix}${mat.name}_RGID.png`);
    }));

    const geo = new THREE.InstancedBufferGeometry();
    geo.attributes = mesh.geometry.attributes;
    geo.instanceCount = layers;

    const { index, groups, attributes: { uv, color } } = mesh.geometry;
    const indices = [];

    for (const g of groups) {
        const mat = mats[g.materialIndex];
        if (!("HAS_FUR" in mat.defines)) continue;

        const idPixels = idMaps[mat.name];
        const { width, height, data } = idPixels;
        const start = indices.length;

        for (let i = g.start; i < g.start + g.count; i += 3) {
            const tri = [i, i + 1, i + 2].map(j => index ? index.getX(j) : j);

            const u = (uv.getX(tri[0]) + uv.getX(tri[1]) + uv.getX(tri[2])) / 3;
            const v = (uv.getY(tri[0]) + uv.getY(tri[1]) + uv.getY(tri[2])) / 3;
            const x = THREE.MathUtils.clamp(Math.floor(u * width), 0, width - 1);
            const y = THREE.MathUtils.clamp(Math.floor((1 - v) * height), 0, height - 1);

            const painted = tri.every(j => color.getW(j) > 63 / 255);
            if (data[(y * width + x) * 4] === FUR_IDS[mat.name] && !painted) indices.push(...tri);
        }

        geo.addGroup(start, indices.length - start, g.materialIndex);
    }
    geo.setIndex(indices);

    const fur = new THREE.SkinnedMesh(geo, mats)
    fur.bind(mesh.skeleton, mesh.bindMatrix)
    fur.renderOrder = -1;
    fur.name = "furShells";
    mesh.add(fur)
}

// unused
function _setupFurRootToTip(mesh) { 
    const geo = mesh.geometry;
    const pos = geo.attributes.position;
    const furUv = geo.attributes.uv2;
    const idx = geo.index ? geo.index.array : [...Array(pos.count).keys()];

    const furIdx = [];
    for (const g of geo.groups) {
        if (mesh.material[g.materialIndex].name !== "Fur") continue;
        const end = Math.min(g.start + g.count, idx.length);
        for (let i = g.start; i < end; i++) furIdx.push(idx[i]);
    }
    if (!furIdx.length) return;

    const parent = new Map();

    const find = (k) => {
        if (!parent.has(k)) parent.set(k, k);

        // Shorten the chain so future find() calls reach the group ID faster
        while (parent.get(k) !== k) {
            parent.set(k, parent.get(parent.get(k)));
            k = parent.get(k);
        }

        return k;
    };

    // Identify vertices by position and UV so duplicated vertices can be recognized
    const key = (v) => [pos.getX(v), pos.getY(v), pos.getZ(v), furUv.getX(v), furUv.getY(v)].join();

    // Merge the three vertices of each triangle into the same group
    for (let i = 0; i < furIdx.length; i += 3) {
        const a = find(key(furIdx[i]));
        parent.set(find(key(furIdx[i + 1])), a);
        parent.set(find(key(furIdx[i + 2])), a);
    }

    const range = new Map();
    for (const v of furIdx) {
        const root = find(key(v)), y = furUv.getY(v);
        const r = range.get(root) ?? [y, y];
        range.set(root, [Math.min(r[0], y), Math.max(r[1], y)]);
    }

    const furRootToTip = new Float32Array(pos.count);
    const p = new THREE.Vector3(), hit = {};
    for (const v of new Set(furIdx)) {
        const [min, max] = range.get(find(key(v)));
        furRootToTip[v] = (furUv.getY(v) - min) / Math.max(max - min, 0.000001); // normalize
    }
    geo.setAttribute("furRootToTip", new THREE.BufferAttribute(furRootToTip, 1));
}