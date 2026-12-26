#include <common>
#include <skinning_pars_vertex>

varying vec2 vUv0;
varying vec2 vUv1;
varying vec2 vUv2;
varying vec2 vUv3;

varying vec3 vNormal;
varying vec3 vViewPos;
varying vec2 vScreenUv;

void main() {
    vUv0 = uv;
    vUv1 = uv1;
    vUv2 = uv2;
    vUv3 = uv3;

    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>

    #include <begin_vertex>
    #include <skinning_vertex>

    vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
    vViewPos = mvPosition.xyz;
    vNormal = normalize(transformedNormal);

    gl_Position = projectionMatrix * mvPosition;

    vec2 ndc = gl_Position.xy / gl_Position.w;
    float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
    vScreenUv = vec2(ndc.x * 0.5 * aspect + 0.5, ndc.y * 0.5 + 0.5);
}