#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>

vec3 getMorph2(const in int baseIndex, const in int morphTargetIndex, const in int offset) {
	int texelIndex = baseIndex + offset;
	int width = int(morphTargetsTextureSize.x);

	int y = texelIndex / width;
	int x = texelIndex - y * width;

	ivec3 morphUV = ivec3(x, y, morphTargetIndex);
	return texelFetch(morphTargetsTexture, morphUV, 0).xyz;
}

varying vec2 vUv;
#if defined(IS_FUR) || defined(IS_AEMEATH_FX)
varying vec2 vUv2;
#elif defined(IS_TACET)
attribute vec2 uv4;
varying vec2 vUv4;
#endif

varying vec4 vViewPos;
varying vec3 vViewDir;

varying vec3 vNormal;
#if defined(USE_TANGENT_BASIS)
attribute vec4 tangent;
varying vec3 vTangent;
varying vec3 vBitangent;
#endif

#ifdef IS_BANGS
varying vec4 vClipPos;
#endif

#ifdef IS_OUTLINE

	#ifdef OVERRIDE_VERTEX_COLORS
uniform float colorG;
	#else
attribute vec3 color;
	#endif

uniform float outlineBaseDistance;
uniform float outlineInvBaseDistance;

uniform float outlineWidth;
uniform float outlineWidthMult;
uniform float minOutlineWidth;

#endif

void main() {
	vUv = uv;
#if defined(IS_FUR) || defined(IS_AEMEATH_FX)
	vUv2 = uv2;
#elif defined(IS_TACET)
	vUv4 = uv4;
#endif

	#include <beginnormal_vertex>

	int morphBaseIndex = gl_VertexID; // morphTextureStride // geometry.morphAttributes - position: 1, normal: 2, color: 3

	for (int i = 0; i < MORPHTARGETS_COUNT; i++) { // morphnormal_vertex
		if (morphTargetInfluences[i] > 0.0) objectNormal += getMorph2(morphBaseIndex, i, 1) * morphTargetInfluences[i];
	}

	#include <begin_vertex>

	for (int i = 0; i < MORPHTARGETS_COUNT; i++) { // morphtarget_vertex
		if (morphTargetInfluences[i] > 0.0) transformed += getMorph2(morphBaseIndex, i, 0) * morphTargetInfluences[i];
	}

	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <skinning_vertex>

	vNormal = normalize(normalMatrix * objectNormal);

#if defined(USE_TANGENT_BASIS)
	vec3 objectTangent = tangent.xyz;
#ifdef USE_SKINNING
	objectTangent = (skinMatrix * vec4(objectTangent, 0.0)).xyz;
#endif
	vec3 T = normalize(normalMatrix * objectTangent);
	T = normalize(T - vNormal * dot(vNormal, T)); // re-orthogonalize against the skinned normal
	vTangent = T;
	vBitangent = normalize(cross(vNormal, T) * tangent.w);
#endif

	vViewPos = modelViewMatrix * vec4(transformed, 1.0);

#ifdef IS_OUTLINE
#ifndef OVERRIDE_VERTEX_COLORS
	float colorG = color.g;
#endif

	float distScale = 1.0 + abs(-vViewPos.z * outlineInvBaseDistance - 1.0);
	if (-vViewPos.z > outlineBaseDistance) distScale = min(distScale, 2.0);

	vec2 outlineDir = vNormal.xy * inversesqrt(dot(vNormal.xy, vNormal.xy) + EPSILON);
	vViewPos.xy += outlineDir * max(outlineWidth * colorG * outlineWidthMult, minOutlineWidth) * distScale;
#endif

	vViewDir = normalize(-vViewPos.xyz);
	gl_Position = projectionMatrix * vViewPos;
#ifdef IS_BANGS
	vClipPos = gl_Position;
#endif
}