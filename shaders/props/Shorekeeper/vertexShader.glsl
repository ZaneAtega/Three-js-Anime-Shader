#include <common>
#include <skinning_pars_vertex>

varying vec2 vUv0;
varying vec2 vUv1;
varying vec2 vUv2;
varying vec2 vUv3;

varying vec3 vNormal;
varying vec3 vViewPos;

varying vec4 vScreen;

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
    vScreen = vec4(gl_Position.xy, gl_Position.w, projectionMatrix[1][1] / projectionMatrix[0][0]);
}