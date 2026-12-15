#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>

uniform int morphTextureStride; // geometry.morphAttributes - position: 1, normal: 2, color: 3

vec3 getMorph2(const in int vertexIndex, const in int morphTargetIndex, const in int offset) {
	int texelIndex = vertexIndex * int(morphTextureStride) + offset;
	int width = int(morphTargetsTextureSize.x);

	int y = texelIndex / width;
	int x = texelIndex - y * width;

	ivec3 morphUV = ivec3(x, y, morphTargetIndex);
	return texelFetch(morphTargetsTexture, morphUV, 0).xyz;
}

attribute vec4 tangent;
attribute vec3 color;

varying vec2 vUv;
varying vec2 vUv2;

varying vec3 vNormal;
varying vec3 vTangent;
varying vec3 vBitangent;

varying vec4 vViewPos;
varying vec3 vViewDir;

#ifdef IS_TACET

attribute vec2 uv4;
varying vec2 vUv4;

#elif defined(IS_BANGS)

varying vec4 vClipPos;

#endif

#ifdef IS_OUTLINE

uniform float outlineBaseDistance;
uniform float outlineWidth;
uniform float minOutlineWidth;

	#ifdef OVERRIDE_VERTEX_COLORS

uniform float colorG;
uniform float colorB;

	#endif

#endif

void main() {
	vUv = uv;
	vUv2 = uv2;
#ifdef IS_TACET
	vUv4 = uv4;
#endif

	#include <beginnormal_vertex>

	for (int i = 0; i < MORPHTARGETS_COUNT; i++) { // morphnormal_vertex
		if (morphTargetInfluences[i] > 0.0) objectNormal += getMorph2(gl_VertexID, i, 1) * morphTargetInfluences[i];
	}

	#include <begin_vertex>

	for (int i = 0; i < MORPHTARGETS_COUNT; i++) { // morphtarget_vertex
		if (morphTargetInfluences[i] > 0.0) transformed += getMorph2(gl_VertexID, i, 0) * morphTargetInfluences[i];
	}

	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <skinning_vertex>

	vNormal = normalize(normalMatrix * objectNormal);
	vTangent = normalize(normalMatrix * tangent.xyz);
	vBitangent = normalize(cross(vNormal, vTangent) * tangent.w);

	vViewPos = modelViewMatrix * vec4(transformed, 1.0);

#ifdef IS_OUTLINE
#ifdef OVERRIDE_VERTEX_COLORS
	float outlineWidth = outlineWidth * colorG;
	float outlinePush = colorB;
#else
	float outlineWidth = outlineWidth * color.g;
	float outlinePush = color.b;
#endif

	float distScale = 1.0 + abs(-vViewPos.z / outlineBaseDistance - 1.0);
	if (-vViewPos.z > outlineBaseDistance) distScale = min(distScale, 2.0);

	vViewPos.xyz += vNormal * max(outlineWidth, minOutlineWidth) * distScale;
	vViewPos.xyz += normalize(vViewPos.xyz) * outlinePush;
#endif

	vViewDir = normalize(-vViewPos.xyz);
	gl_Position = projectionMatrix * vViewPos;
#ifdef IS_BANGS
	vClipPos = gl_Position;
#endif
}