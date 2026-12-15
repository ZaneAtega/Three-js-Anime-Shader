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

attribute vec3 color;
attribute vec4 tangent;

varying vec2 vUv;
varying vec2 vUv2;

varying vec4 vViewPos;
varying vec3 vViewDir;

varying vec3 vNormal;
varying vec3 vTangent;
varying vec3 vBitangent;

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

#ifdef IS_OUTLINE
#ifdef OVERRIDE_VERTEX_COLORS
	float outlineWidth = outlineWidth * colorG;
#else
	float outlineWidth = outlineWidth * color.g;
#endif

	float viewDepth = -(modelViewMatrix * vec4(transformed, 1.0)).z;
	float distScale = 1.0 + abs(viewDepth / outlineBaseDistance - 1.0);

	transformed += normalize(objectNormal) * max(outlineWidth, minOutlineWidth) * distScale;
#endif

	vUv = uv;
	vUv2 = uv2;
#ifdef IS_TACET
	vUv4 = uv4;
#endif

	vec4 modelPosition = modelMatrix * vec4(transformed, 1.0);
	vViewPos = viewMatrix * modelPosition;

#ifdef IS_OUTLINE
#ifdef OVERRIDE_VERTEX_COLORS
	vViewPos.xyz += normalize(vViewPos.xyz) * colorB;
#else
	vViewPos.xyz += normalize(vViewPos.xyz) * color.b;
#endif
#endif

	vViewDir = normalize(-vViewPos.xyz);

	vNormal = normalize(normalMatrix * objectNormal);
	vTangent = normalize(normalMatrix * tangent.xyz);
	vBitangent = normalize(cross(vNormal, vTangent) * tangent.w);

	gl_Position = projectionMatrix * vViewPos;

#ifdef IS_BANGS
	vClipPos = gl_Position;
#endif
}