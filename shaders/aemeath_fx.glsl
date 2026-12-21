float parallaxSteps = float(PARALLAX_STEPS);
float layerDepth = 1.0 / parallaxSteps;

vec3 viewDirTs = vec3(
   dot(vViewDir, vTangent),
   dot(vViewDir, vBitangent),
   dot(vViewDir, vNormal)
);

vec2 d = (viewDirTs.xy / viewDirTs.z) * 0.9238 / (parallaxSteps * 10.0);
vec2 heartUv = vUv;
float h = 0.0;

for (int i = 0; i < PARALLAX_STEPS; i++) {
    float belowSurface = step(h, texture2D(idMap, heartUv).b);
    heartUv -= d * belowSurface;
    h += layerDepth * belowSurface;
}

float currentDepth = texture2D(idMap, heartUv).b - h;
float prevDepth = texture2D(idMap, heartUv + d).b - (h - layerDepth);
heartUv = mix(heartUv, heartUv + d, currentDepth / (currentDepth - prevDepth));

vec4 baseTex = texture2D(base, heartUv);
vec3 aemeathFx = baseTex.rgb;
vec3 heart = aemeathFx;
if (enableFxColorGrading) heart *= heartExposure;

vec3 pane = mix(
    heart,
    vec3(0.4, 0.93, 1.0), // glass color
    clamp(0.12 + pow(1.0 - clamp(viewDirTs.z, 0.0, 1.0), 2.0) * 0.2, 0.0, 1.0) // extra at grazing angles
); 

vec2 across = vec2(0.819, 0.574);
float sheen = dot(vUv, across) * 20.0 + dot(viewDirTs.xy, across) * 2.5;
pane = mix(pane, vec3(1.0), smoothstep(0.2, 1.0, sin(sheen)) * 0.12);
heart = mix(heart, pane, 0.7);

float heartMask = step(0.625, vUv2.x) * (1.0 - step(0.95, vUv2.x)) * step(0.492, vUv2.y) * (1.0 - step(0.825, vUv2.y));
gl_FragColor = vec4(mix(aemeathFx * fxExposure, heart, heartMask), baseTex.a);