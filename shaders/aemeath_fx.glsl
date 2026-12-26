vec3 viewDirTs = vec3(
   dot(vViewDir, vTangent),
   dot(vViewDir, vBitangent),
   dot(vViewDir, vNormal)
);

vec2 d = (viewDirTs.xy / viewDirTs.z) * parallaxScale;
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

if (enableColorGrading) {
    heart *= heartExposure;
    aemeathFx *= emissionScale;
}

float g = 1.0 - max(dot(vec3(0.0, 0.0, 1.0), viewDirTs), 0.0);
float g2 = g * g;
float F = 0.04 + 0.96 * (g2 * g2 * g);
heart = mix(heart, vec3(1.0), F);

gl_FragColor = vec4(mix(aemeathFx, heart, step(0.5, vUv2.x)), baseTex.a);