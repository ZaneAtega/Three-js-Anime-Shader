#include <common>
#include <skinning_pars_vertex>

#ifdef USE_MORPHTARGETS
#include <morphtarget_pars_vertex>

vec3 getMorph2(const in int baseIndex, const in int morphTargetIndex, const in int offset) {
	int texelIndex = baseIndex + offset;
	int width = int(morphTargetsTextureSize.x);

	int y = texelIndex / width;
	int x = texelIndex - y * width;

	ivec3 morphUV = ivec3(x, y, morphTargetIndex);
	return texelFetch(morphTargetsTexture, morphUV, 0).xyz;
}
#endif

varying vec2 vUv;
#if defined(IS_FUR) || defined(IS_AEMEATH_FX)
varying vec2 vUv2;
#elif defined(IS_TACET)
attribute vec2 uv4;
varying vec2 vUv4;
#endif

varying vec3 vViewDir;
#if defined(USE_SCREEN_SPACE_RIM) || defined(HAS_DENIA_FX)
varying float vViewPosZ;
#endif

varying vec3 vNormal;
#ifdef USE_TANGENT_BASIS
attribute vec4 tangent;
varying vec3 vTangent;
varying vec3 vBitangent;
#endif

#ifdef IS_BANGS
varying vec2 vClipUv;
#endif

#ifdef HAS_FUR

uniform float invFurLayers;
uniform float furLength;
varying float vFurDepth;

#elif defined(IS_OUTLINE)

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

#ifdef USE_MORPHTARGETS
	int morphBaseIndex = gl_VertexID; // morphTextureStride // geometry.morphAttributes - position: 1, normal: 2, color: 3

	for (int i = 0; i < MORPHTARGETS_COUNT; i++) { // morphnormal_vertex
		if (morphTargetInfluences[i] != 0.0) objectNormal += getMorph2(morphBaseIndex, i, 1) * morphTargetInfluences[i];
	}
#endif

	#include <begin_vertex>


#ifdef USE_MORPHTARGETS
	for (int i = 0; i < MORPHTARGETS_COUNT; i++) { // morphtarget_vertex
		if (morphTargetInfluences[i] != 0.0) transformed += getMorph2(morphBaseIndex, i, 0) * morphTargetInfluences[i];
	}
#endif

	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <skinning_vertex>

#ifdef HAS_FUR
	vFurDepth = float(gl_InstanceID + 1) * invFurLayers;
	transformed += normalize(objectNormal) * vFurDepth * furLength;
#endif

	vNormal = normalize(normalMatrix * objectNormal);

#ifdef USE_TANGENT_BASIS
	vec3 objectTangent = tangent.xyz;
#ifdef USE_SKINNING
	objectTangent = (skinMatrix * vec4(objectTangent, 0.0)).xyz;
#endif
	vec3 T = normalize(mat3(modelViewMatrix) * objectTangent);
	T = normalize(T - vNormal * dot(vNormal, T)); // re-orthogonalize
	vTangent = T;
	vBitangent = normalize(cross(vNormal, T) * tangent.w);
#endif

	vec4 viewPos = modelViewMatrix * vec4(transformed, 1.0);
#if defined(USE_SCREEN_SPACE_RIM) || defined(HAS_DENIA_FX)
	vViewPosZ = viewPos.z;
#endif

#ifdef IS_OUTLINE
#ifndef OVERRIDE_VERTEX_COLORS
	float colorG = color.g;
#endif

	float distScale = 1.0 + abs(-viewPos.z * outlineInvBaseDistance - 1.0);
	if (-viewPos.z > outlineBaseDistance) distScale = min(distScale, 2.0);

	vec2 outlineDir = vNormal.xy * inversesqrt(dot(vNormal.xy, vNormal.xy) + EPSILON);
	viewPos.xy += outlineDir * max(outlineWidth * colorG * outlineWidthMult, minOutlineWidth) * distScale;
#endif

	vViewDir = normalize(-viewPos.xyz);
	gl_Position = projectionMatrix * viewPos;
#ifdef IS_BANGS
	vClipUv = 0.5 + 0.5 * gl_Position.xy / gl_Position.w;
#endif
}