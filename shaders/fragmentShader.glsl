precision highp sampler2D;

#include <common>
#include <packing>
#include <lights_pars_begin>

#define LUM vec3(0.2126, 0.7152, 0.0722)

// Visual Controls

uniform vec3 lightTint;
uniform vec3 rimTint;
uniform vec3 ambientTint;
uniform vec3 shadowTint;

uniform float specularExp;
uniform float emissionGamma;

uniform float exposure;
uniform float invGamma;
uniform float saturation;
uniform bool enableColorGrading;

#ifdef IS_BODY
uniform vec3 middleTint;
uniform float metallicBrightness;
#elif defined(IS_HAIR)
uniform float hairSaturation;
uniform float hairSatThreshold;
#endif

#ifdef USE_SCREEN_SPACE_RIM

uniform float rimWidth;
uniform float rimLightStartOffset;
uniform float ssRimLightThreshold;
uniform float ssRimThreshold;
uniform float rimBrightness;

#else

uniform float rimLightThreshold;
uniform float rimThreshold;

#endif

#ifdef IS_OUTLINE

uniform vec3 outlineColor;
uniform bool hasOutlineColor;
uniform bool useOutlineColorAsTint;

    #ifdef USE_COLOR_BURN_OUTLINES

uniform float outlineLightInfluence;
uniform float outlineBurnStrength;
uniform float outlineMaxBrightness;
uniform float outlineColorsBlend;

    #endif

#endif

#if defined(RAY_STEPS) || defined(IS_FACE)

uniform float ssShadowOffset;
uniform float ssShadowBrightness;
uniform float ssShadowSaturation;

    #ifdef RAY_STEPS

uniform float invRaySteps;
uniform float rmEdge;
uniform float rmWidth;

    #endif

#endif

// Textures

uniform sampler2D base;
uniform bool useMainTexA;
uniform float aCutoff;

uniform sampler2D nrm;
uniform bool hasNrm;

uniform bool hasEmission;
uniform vec3 emissionColor;
uniform float emissionStrength;

#ifdef HAS_VISIBILITY_MASK
uniform sampler2D visibilityMask;
uniform bool useVisibilityMask;
#endif

#ifdef IS_OUTLINE
uniform sampler2D outlineMask;
uniform bool hasOutlineMask;
#endif

#if defined(USE_SCREEN_SPACE_RIM) || defined(RAY_STEPS) || defined(IS_FACE) || defined (IS_DENIA_CHEST)

uniform highp sampler2D depthTex;
uniform vec3 depthCam;
uniform vec2 screenSize;

    #ifdef RAY_STEPS
uniform sampler2D upDepth;
uniform float maxRayDistance;
    #endif

#endif

#ifdef IS_TACET
uniform bool useUv4;
#elif defined(IS_FACE)

uniform sampler2D faceSdf;
uniform sampler2D earMask;
uniform float faceShadowWidth;

uniform vec3 headRight;
uniform vec3 headForward;

uniform sampler2D bangsDepth;

uniform sampler2D faceHet;
    #if !defined(SEE_THROUGH_BANGS) || defined(IS_EYE_OVERLAY)
uniform sampler2D eyebrowsHet;
    #endif

#elif defined(IS_EYE)

uniform sampler2D eyeEm;
uniform float eyeDepth;

    #ifdef USE_EYE_HIGHLIGHTS

uniform sampler2D eyeHighlight;
uniform sampler2D eyeHighlight2;
uniform vec3 eyeHighlightColor;
uniform bool useMmdEyeHighlights;

    #endif

    #ifdef IS_EYE_OVERLAY
uniform sampler2D eyeHet;
    #endif

#elif defined(IS_HAIR) 

    #ifdef IS_BANGS
uniform sampler2D eyesOverlay;
uniform float eyeVisibility;
    #endif

uniform sampler2D hairHm;

uniform bool hasRamp;
uniform bool disableHairHighlights;

uniform vec3 hairShadow;
uniform vec3 hairOffset;
uniform vec2 hairSolid;

uniform sampler2D bandUv;
uniform sampler2D bandNoise;
uniform sampler2D bandRamp;
uniform bool hasBands;
uniform bool disableThirdBand;

uniform vec3 bandFlow;
uniform vec3 bandEdge;
uniform vec3 bandPos;

uniform vec3 bandArea;
uniform vec3 bandScale;

uniform float bandTiling[6];

uniform vec3 bandWidth;
uniform vec3 bandMute;
uniform vec3 bandDown;
uniform vec3 bandUp;
uniform vec3 bandNoiseOffset;
uniform vec3 bandUseNoise;

uniform vec3 bandMask;
uniform vec3 bandHidden;
uniform vec3 bandDark;
uniform vec3 bandBright;

uniform float bandAdd;

#elif defined(IS_BODY)

uniform sampler2D ftm;
uniform bool hasFtm;
uniform bool enableFtmDiscard;

uniform vec3 rampSolid;
uniform float rampSolidStrength;

uniform sampler2D metallicMatCap;
uniform bool useAllMetalness;
uniform bool useAllMetalnessForFx;
uniform bool useNormalsForMetallic;

uniform sampler2D idMap;
uniform bool hasId;

uniform vec3 subsurfaceColor;
uniform bool hasSubsurfaceColor;

uniform vec3 skinSubsurfaceColor;
uniform bool hasSkinSubsurfaceColor;

#elif defined(IS_FUR)

uniform sampler2D furAtlas;
uniform float furBlendIntensity;
uniform float furUseMainTexAlpha;
uniform float furAlphaIntensity;

uniform bool furTangentClip;
uniform float furRimFadeMin;
uniform float furRimFadeMax;

#elif defined(HAS_FUR)

uniform sampler2D furFlowMap;
uniform sampler2D furNoise;

uniform float furFlowScale;
uniform float furTiling;
uniform float furFlowInt;
uniform float furStretch;
uniform float furThreshold;

#elif defined(IS_AEMEATH_FX)

uniform sampler2D idMap;
uniform float parallaxScale;
uniform float layerDepth;
uniform float heartGamma;

#elif defined(IS_DENIA_CHEST)
uniform sampler2D blackHole;
#endif

#if defined(HAS_MILKWAY) || defined(HAS_DENIA_FX)

uniform float time;

    #if defined(HAS_MILKWAY) || defined(HAS_DENIA_FX)

uniform sampler2D sparkle;
uniform float sparkleTimeSpeed;
uniform float starTiling;

        #ifdef HAS_MILKWAY
uniform sampler2D milkway;
uniform sampler2D milkwayMask;
uniform float sparkleTiling;
uniform bool shouldGlowRed;
        #endif

        #ifdef HAS_DENIA_FX
uniform sampler2D fx;
uniform bool addStars;
uniform float invSparkleTiling;
        #endif

    #endif

#endif

varying vec2 vUv;
#if defined(IS_FUR) || defined(IS_AEMEATH_FX)
varying vec2 vUv2;
#elif defined(IS_TACET)
varying vec2 vUv4;
#endif

varying vec3 vNormal;
#ifdef USE_TANGENT_BASIS
varying vec3 vTangent;
varying vec3 vBitangent;
#endif

varying vec3 vViewDir;
#if defined(USE_SCREEN_SPACE_RIM) || defined(HAS_DENIA_FX)
varying float vViewPosZ;
#endif

#ifdef IS_BANGS
varying vec2 vClipUv;
#elif defined(HAS_FUR)
varying float vFurDepth;
#endif

vec3 adjustSat(vec3 c, float sat) { return mix(vec3(dot(c, LUM)), c, sat); }
float smootherstep(float e0, float e1, float x);
float GTTonemap(float x);

#if defined(USE_SCREEN_SPACE_RIM) || defined(RAY_STEPS) || defined(IS_FACE)

float linearizeDepth(float z);
float linearizeDepth(sampler2D depth, vec2 uv);

    #if defined(RAY_STEPS) || defined(IS_FACE)
float screenSpaceShadow(bool rayMarch, vec2 dir, sampler2D tex, vec2 uv, float mask, inout float lightIntensity);
        #ifdef RAY_STEPS
float ssOcclusion(float d);
        #endif
    #endif

#endif

#ifdef IS_HAIR
vec3 hairBand(vec3 c, vec3 ramp, float mask, float light);
#endif

void main() {
#ifdef HAS_VISIBILITY_MASK
    if (useVisibilityMask && texture2D(visibilityMask, vUv).g  != 1.0) discard;
#elif defined(IS_TACET)
    gl_FragColor = texture2D(base, useUv4 ? vUv4 : vUv);
    return;
#endif

#ifndef SEE_THROUGH_BANGS
#ifdef IS_FACE
    gl_FragDepth = gl_FragCoord.z - texture2D(eyebrowsHet, vUv).r * 0.2;
#else
    gl_FragDepth = gl_FragCoord.z;
#endif
#endif

#ifdef IS_EYE
    vec2 eyeUv = vUv - vec2(dot(vViewDir, vTangent), dot(vViewDir, vBitangent)) * eyeDepth;
    eyeUv = mix(eyeUv, vUv, texture2D(eyeEm, vUv).g);
    vec4 baseTex = texture2D(base, eyeUv);

#ifdef USE_EYE_HIGHLIGHTS
    vec3 eyeHighlights = (
        texture2D(eyeHighlight, vUv)[useMmdEyeHighlights ? 3 : 0] +
        (useMmdEyeHighlights ? 0.0 : texture2D(eyeHighlight2, vUv).r)
    ) * eyeHighlightColor;
#endif
#elif defined(IS_AEMEATH_FX)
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
#else
    vec4 baseTex = texture2D(base, vUv);
#endif

    vec3 baseColor = baseTex.rgb;
    if (baseTex.a < aCutoff) discard;

#ifdef IS_BODY
    vec2 ftm = hasFtm ? texture2D(ftm, vUv).rg : vec2(1.0, 0.0);
    if (hasFtm && enableFtmDiscard && useMainTexA && ftm.r < 0.5) discard;
#elif defined(IS_DENIA_CHEST)
    gl_FragColor = vec4(texture2D(blackHole, gl_FragCoord.xy / screenSize).rgb, 1.0);
    return;
#endif

#ifdef IS_OUTLINE
    if (hasOutlineMask && texture2D(outlineMask, vUv).r == 0.0) discard;

    vec3 olColor = hasOutlineColor ? outlineColor * (useOutlineColorAsTint ? baseColor : vec3(1.0)) : vec3(0.0);
#ifndef USE_COLOR_BURN_OUTLINES
    gl_FragColor = vec4(olColor, 1.0);
    return;
#endif
#endif

#ifdef IS_FACE
    float eyeArea = texture2D(faceHet, vUv).r;
#endif

#ifdef IS_EYE_OVERLAY
    float eyeVisibility = 0.0;

#ifdef IS_FACE
    float eyebrows = texture2D(eyebrowsHet, vUv).r;
    eyeVisibility += eyebrows * 0.48;
    eyeVisibility += (eyeArea - eyebrows) * 0.37;
#elif defined(IS_EYE)
    float iris = texture2D(eyeHet, eyeUv).r;
    eyeVisibility += iris * 0.32;
    eyeVisibility += (1.0 - iris) * 0.14;

#ifdef USE_EYE_HIGHLIGHTS
    baseColor += eyeHighlights;
#endif
#endif

    gl_FragColor = vec4(baseColor * eyeVisibility, eyeVisibility);
    return;
#elif defined(IS_BANGS)
    vec4 eyes = texture2D(eyesOverlay, vClipUv);
    baseColor = baseColor * (1.0 - eyeVisibility * eyes.a) + eyeVisibility * eyes.rgb;
#endif

    vec3 normal = vNormal;

    vec4 nrm = hasNrm ? texture2D(nrm, vUv) : vec4(0.5, 0.5, 0.0, 0.0);
    float invNrmA = 1.0 - nrm.a;

#ifdef IS_BODY
    float fxMetalness = 0.0;
    float metalness = 0.0;
#endif

    if (hasNrm) {
#ifdef USE_TANGENT_BASIS
        vec3 tangentNormal = vec3(nrm.rg * 2.0 - 1.0, 0.0);
        tangentNormal.z = sqrt(1.0 - dot(tangentNormal.xy, tangentNormal.xy));

        mat3 tbn = mat3(vTangent, vBitangent, normal);
        normal = normalize(tbn * tangentNormal);
#endif

#ifdef IS_BODY
        float metalnessB = nrm.b * step(0.5, nrm.b);
        float metalnessA = invNrmA * step(0.425, invNrmA);
        fxMetalness = useAllMetalnessForFx ? max(metalnessB, metalnessA) : metalnessB;
        metalness = useAllMetalness ? max(metalnessB, metalnessA) : metalnessB;
#endif
    }

    float NdotV = dot(normal, vViewDir);
    float facing = 1.0 - max(NdotV, 0.0);

#if defined(HAS_MILKWAY) || defined(HAS_DENIA_FX)
    float animTime = time == 0.0 ? 1.0 : time * sparkleTimeSpeed;
    vec2 timeUvOffset = vec2(animTime, -animTime);
#endif

#ifdef HAS_MILKWAY
    vec3 milkwayTex = texture2D(milkway, vViewDir.xy * starTiling + timeUvOffset).rgb;
    milkwayTex += vec3(0.108, 0.386, 1.0) * texture2D(sparkle, vViewDir.xy * sparkleTiling + timeUvOffset).r;

    if (shouldGlowRed)
        milkwayTex += vec3(1.0, 0.0, 0.18) * (facing * facing * 0.81636);

    if (texture2D(milkwayMask, vUv).g > 0.5) {
        gl_FragColor = vec4(baseColor + milkwayTex, 1.0);
        return;
    }
#endif

    vec3 lightDir = directionalLights[0].direction;
    float NdotL = max(dot(normal, lightDir), 0.0);
    float halfNdotL = NdotL * 0.5;

#ifndef IS_HAIR
    float aoShadow = 1.0 - smoothstep(0.0, 0.2, useMainTexA ? baseTex.a : 0.5);
    float baseShadow = smootherstep(0.2, 0.0, halfNdotL);
    float shadow = mix(baseShadow, 1.0, aoShadow);
    float lightIntensity = 1.0 - shadow;
#else 
    float shadow;
    float lightIntensity;
#endif

#if defined(IS_FACE) || defined(RAY_STEPS) || defined(USE_SCREEN_SPACE_RIM)
    vec2 screenUv = gl_FragCoord.xy / screenSize;
#endif

#ifdef IS_FACE
    float RdotL = dot(headRight, lightDir);
    RdotL = (RdotL < 0.0 ? -1.0 : 1.0) * max(abs(RdotL), 0.05); // The nose should always have some shadow on one side

    vec2 headLightDir = vec2(RdotL, dot(headForward, lightDir));
    headLightDir *= inversesqrt(max(dot(headLightDir, headLightDir), EPSILON));
    float angle = acos(headLightDir.y) * 0.63662; // 2.0 / PI

    vec4 sdf = texture2D(faceSdf, vec2(RdotL >= 0.0 ? vUv.x : 1.0 - vUv.x, vUv.y));

    float thresholdF = mix(-faceShadowWidth, 1.0 + faceShadowWidth, clamp(angle, 0.0, 1.0));
    float thresholdB = mix(-faceShadowWidth, 1.0 + faceShadowWidth, clamp(angle - 1.0, 0.0, 1.0));

    float sdfBlend = smoothstep(0.88, 1.12, angle);
    float thr = mix(thresholdF, thresholdB, sdfBlend);
    float faceLit = smoothstep(thr - faceShadowWidth, thr + faceShadowWidth, mix(sdf.r, sdf.a, sdfBlend));
    lightIntensity = mix(faceLit, lightIntensity, texture2D(earMask, vUv).r);

    vec2 bangsDir = normalize(lightDir.xy * NdotL + vec2(0.0, 1.0) * 0.5); // artistic top-light contribution
    float bangsShadowMask = screenSpaceShadow(false, bangsDir, bangsDepth, screenUv, eyeArea, lightIntensity);
#elif defined(IS_HAIR)
    vec3 hm = texture2D(hairHm, vUv).rgb;

#ifdef USE_TANGENT_BASIS
    // The hair group feeds a constant (0, 1, 1) "normal map" through WuwaNormals: a fixed tilt along T and B
    float hairHalfNdotL = dot(normalize(-vTangent + vBitangent + vNormal), lightDir) * 0.5;
#else
    float hairHalfNdotL = halfNdotL;
#endif

    float highlight;

    if (!hasRamp || !hasBands) {
        shadow = mix(
            smootherstep(0.06, 0.0, hairHalfNdotL),
            1.0,
            useMainTexA ? 1.0 - smoothstep(0.0, 0.26, baseTex.a) : 0.0
        );

        if (!disableHairHighlights)
            highlight = max(hm.r - shadow, 0.0) * smoothstep(0.5, 1.0, NdotV);
    }

    if (hasRamp) {
        float halfLambert = hairHalfNdotL + 0.5;
        float offset = hairOffset.x * pow(hm.g * hairOffset.y, hairOffset.z);

        float solid = 1.0;

        if (useMainTexA) {
            // Solid shadow, from both captured draws: alpha over 0.5 and Process, through a Width band centered on 0.5.
            solid = min(min(baseTex.a, 0.5) * 2.0 / hairSolid.x, 1.0) - (0.5 - hairSolid.y * 0.5);
            solid = clamp(solid / hairSolid.y, 0.0, 1.0);
        }

        lightIntensity = smoothstep(0.0, 1.0, (halfLambert - hairShadow.x + hairShadow.y + offset) / (hairShadow.y * 2.0)) * solid;
    } else {
        lightIntensity = 1.0 - shadow;
    }
#elif defined(IS_BODY)
    if (useMainTexA) {
        float solid = (min(min(baseTex.a, 0.5) * 2.0 / rampSolid.y, 1.0) - (0.5 - rampSolid.z * 0.5)) / rampSolid.z;
        lightIntensity *= mix(1.0, clamp(solid, 0.0, 1.0), rampSolidStrength);
    }
#endif

#ifdef RAY_STEPS
    float hatShadowMask = screenSpaceShadow(true, vec2(0.0, 1.0), upDepth, screenUv, 0.0, lightIntensity);
#endif

    float rimIntensity = 0.0;

#ifdef USE_SCREEN_SPACE_RIM
    float cm = -vViewPosZ * 100.0;

    float nearFade = (3000.0 - min(cm, 3000.0)) * 0.00033333333; // Reduces rim width as the camera moves farther away
    nearFade *= nearFade;
    nearFade *= nearFade;
    nearFade *= nearFade;

    float near = 0.5 * ((50.0 - min(cm, 50.0)) * 0.02 - 1.0 + nearFade);
    float backlightFactor = smoothstep(0.0, 1.0, (-0.5 - dot(lightDir, vViewDir)) * 2.0);
    float reach = ((NdotL + 1.0) * 0.00375 + 0.0075) * max(facing - 0.2, 0.0) * (backlightFactor + 1.0) * (near + 1.0);

    vec2 rimDir = normal.xy * inversesqrt(dot(normal.xy, normal.xy) + EPSILON) * vec2(1.0, 0.5) * (rimWidth * reach);
    float gap = (linearizeDepth(depthTex, screenUv + rimDir) - -vViewPosZ);

    if (ssRimLightThreshold == 0.0) {
        rimIntensity = gap;
    } else {
        float lightInfluence = min(NdotL + max(0.0, (1.0 - NdotL) * rimLightStartOffset), 1.0);
        rimIntensity = gap * (ssRimLightThreshold == 1.0 ? lightInfluence : pow(lightInfluence, ssRimLightThreshold));
    }

    rimIntensity = smoothstep(ssRimThreshold - 0.01, ssRimThreshold + 0.01, rimIntensity) * rimBrightness;
#endif

#ifdef IS_HAIR
    if (hasRamp)
#endif
    shadow = 1.0 - lightIntensity;
    shadow -= min(rimIntensity, 1.0);

    vec3 lightColor = directionalLights[0].color * lightTint;
    vec3 directionalLight = lightIntensity * lightColor;

    // Specular (Blinn-Phong)
    float NdotH = max(dot(normal, normalize(lightDir + vViewDir)), 0.0);
    float spec = pow(NdotH, specularExp) * (invNrmA + 0.03) * lightIntensity;
    spec = (-0.3 + clamp((spec - 0.01) * 1.96078, 0.0, 1.0) * 5.52) * 0.1; // Suppress weak highlights, boost stronger ones
    spec *= invNrmA + 1.0;

    // Fresnel terms
    float grazing = 1.0 - NdotV;
    float grazing2 = grazing * grazing;
    float schlickFactor = grazing2 * grazing2 * grazing;

    vec3 specular = lightColor;

#ifdef IS_BODY
    metalness = max(metalness, smootherstep(0.7, 1.0, ftm.g));
    fxMetalness = max(fxMetalness, metalness);

    if (metalness > 0.0 || fxMetalness > 0.0) {
        vec2 mcUv;

        if (useNormalsForMetallic) {
            mcUv = normal.xy * 0.5 + 0.5;
        } else {
            vec3 r = normalize(
                reflect(vViewDir, normal) +
                reflect(lightDir, normal) * NdotL
            );
            float m = 2.0 * sqrt(
                r.x * r.x +
                r.y * r.y +
                (r.z + 1.0) * (r.z + 1.0)
            );
            mcUv = r.xy / m + 0.5;
        }

        vec4 mc = texture2D(metallicMatCap, mcUv);

        float ramp = 1.07 + smootherstep(0.3, 1.0, mc.a) * (-2.58 - 1.07) - shadow;
        float metalSpec = mix(ramp * nrm.a, 1.5, step(0.99, ramp) * invNrmA);
        metalSpec *= mix(1.0, 0.2, shadow);
        spec = mix(spec, metalSpec, fxMetalness);

        baseColor = mix(baseColor, baseColor * adjustSat(mc.rgb, 0.0).r, metalness);
        baseColor *= 1.0 + metalness * metallicBrightness;

        vec3 F0 = mix(vec3(0.04), baseColor, fxMetalness);
        vec3 F = F0 + (1.0 - F0) * schlickFactor;
        specular *= spec * F;
    } else {
#endif
    specular *= spec * (0.04 + 0.96 * schlickFactor);
#ifdef IS_BODY
    }
#endif

#ifndef USE_SCREEN_SPACE_RIM
    rimIntensity = facing * pow(NdotL, rimLightThreshold);
    rimIntensity = smoothstep(rimThreshold - 0.01, rimThreshold + 0.01, rimIntensity);
#endif

    vec3 rim = rimIntensity * directionalLights[0].color * rimTint;

    vec3 finalLighting = directionalLight + specular + rim;
    finalLighting += ambientLightColor * ambientTint;
    finalLighting *= mix(vec3(1.0), shadowTint, shadow);

#if defined(IS_OUTLINE) && defined(USE_COLOR_BURN_OUTLINES)
    vec3 burnOlColor = mix(vec3(1.0), finalLighting, outlineLightInfluence);

    vec3 colorBurn = 1.0 - (1.0 - baseColor) / max(baseColor, EPSILON);
    burnOlColor *= mix(baseColor, colorBurn, outlineBurnStrength);

    float brightness = max(burnOlColor.r, max(burnOlColor.g, burnOlColor.b));
    burnOlColor *= min(outlineMaxBrightness / max(brightness, EPSILON), 1.0);

    if (hasOutlineColor && outlineColorsBlend > 0.0)
        gl_FragColor = vec4(mix(burnOlColor, olColor, outlineColorsBlend), 1.0);
    else
        gl_FragColor = vec4(burnOlColor, 1.0);

    return;
#endif

    vec3 color = baseColor;

#ifdef IS_HAIR
    if (!disableHairHighlights && hasBands) {
        vec2 uvMap = texture2D(bandUv, vUv).rg;

        vec2 horizontalNormal = normal.xz * inversesqrt(dot(normal.xz, normal.xz) + EPSILON);
        float horizontalFacing = dot(horizontalNormal, vViewDir.xz);

        float pitch = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).z;
        vec3 pos = uvMap.y - bandFlow * pitch + bandEdge * grazing;
        vec3 d = pos - bandPos;
        vec3 above = step(bandPos, pos);

        vec3 soft = clamp(bandArea * (horizontalFacing * 2.0 - 1.0) + (1.0 - horizontalFacing), bandScale, vec3(1.0));
        float n0 = (texture2D(bandNoise, vec2(bandTiling[0] * uvMap.x + bandTiling[1], 0.5)).r * 2.0 - 1.0) * bandTiling[2];
        float n1 = (texture2D(bandNoise, vec2(bandTiling[3] * uvMap.x + bandTiling[4], 0.5)).r * 2.0 - 1.0) * bandTiling[5] - n0;
        vec3 mute = (clamp(abs(d) / max(bandWidth, EPSILON), 0.0, 1.0) - 1.0) * bandMute + 1.0;
        vec3 shift = mix(bandDown, bandUp, above) * (n1 * (above * bandNoiseOffset + bandUseNoise) + n0) * mute;
        vec3 u = clamp((d + soft * bandWidth + shift) / max(bandWidth * soft * 2.0, EPSILON), 0.0, 1.0);

        vec2 rim = texture2D(bandRamp, vec2(NdotV, 0.875)).rg;
        vec3 masks = mix(hm.rrr, hm.bbb, bandMask) * mix(rim.rrr, rim.ggg, bandHidden);
        vec3 light = mix(bandDark, bandBright, lightIntensity);

        color = hairBand(baseColor, texture2D(bandRamp, vec2(u.x, 0.125)).rgb, masks.x, light.x);
        color = hairBand(color, texture2D(bandRamp, vec2(u.y, 0.375)).rgb, masks.y, light.y);

        if (!disableThirdBand)
            color = hairBand(color, texture2D(bandRamp, vec2(u.z, 0.625)).rgb, masks.z, light.z);
    } else if (!disableHairHighlights) {
        // Highlight Old, but its colour is hand-picked per character in the blend:
        // a fixed near-white turns dark hair into plastic, so the sheen follows the hair colour instead
        color = mix(baseColor, baseColor * 2.0 + 0.05, highlight * 0.5); // ponytail: 2.0, 0.05 and 0.5 eyeballed
    }
#elif defined(IS_BODY)
    if (hasSubsurfaceColor || hasSkinSubsurfaceColor) {
        float skin = hasFtm ? step(ftm.g, 0.0) : hasId ? texture2D(idMap, vUv).r : 0.0;
        float sss = (smootherstep(0.25, 0.0, halfNdotL) - baseShadow) * 3.0 - aoShadow - fxMetalness;

        if (hasSubsurfaceColor)
            color = mix(baseColor, subsurfaceColor * middleTint, clamp(sss - skin, 0.0, 1.0));

        if (hasSkinSubsurfaceColor)
            color = mix(color, skinSubsurfaceColor * middleTint, clamp(sss - (1.0 - skin), 0.0, 1.0));
    }
#endif

    color *= finalLighting;

#ifdef IS_FACE
    color = mix(color, adjustSat(color * ssShadowBrightness, ssShadowSaturation), bangsShadowMask);
#endif
#ifdef RAY_STEPS
    color = mix(color, adjustSat(color * ssShadowBrightness, ssShadowSaturation), hatShadowMask);
#endif

#ifdef IS_EYE
#ifdef USE_EYE_HIGHLIGHTS
    color += eyeHighlights;
#endif
#else
    if (hasEmission) {
        float mask = clamp((baseTex.a - 0.9) * 10.0, 0.0, 1.0);
        vec3 em = baseColor * emissionColor * (emissionStrength * mask);
        em = pow(em, vec3(emissionGamma));
        color += em;
    }
#endif

    color = clamp(color, 0.0, 4.0);
    if (enableColorGrading) color *= exposure;
    color = vec3(GTTonemap(color.r), GTTonemap(color.g), GTTonemap(color.b));

#ifdef IS_AEMEATH_FX
    float heartMask = step(0.5, vUv2.x);
#endif

    if (enableColorGrading) {
        color = pow(color, vec3(invGamma));

#ifdef IS_AEMEATH_FX
        color = pow(color, mix(vec3(1.0), vec3(heartGamma), heartMask));
#elif defined(IS_HAIR)
        if (hairSaturation != 1.0) {
            float maxC = max(max(color.r, color.g), color.b);
            float minC = min(min(color.r, color.g), color.b);
            float hairSat = maxC > 0.0 ? (maxC - minC) / maxC : 0.0;

            float satMask = 1.0 - smoothstep(hairSatThreshold, 1.0, hairSat);
            color = adjustSat(color, mix(1.0, hairSaturation, satMask));
        }
#else
        if (saturation != 1.0) color = adjustSat(color, saturation);
#endif
    }

#ifdef IS_FUR
    float tuft = texture2D(furAtlas, vUv2).g;
    float feather = furBlendIntensity > 0.0 ? smoothstep(0.08, 0.34, tuft) : 1.0;
    float furAngle = 1.0;

    if (furTangentClip)
        furAngle -= smoothstep(furRimFadeMin, max(furRimFadeMin + EPSILON, furRimFadeMax), abs(NdotV));

    float furAlpha = mix(1.0, baseTex.a, furUseMainTexAlpha) * mix(1.0, tuft, furAngle) * furAlphaIntensity;

    gl_FragColor = vec4(color, feather * clamp(furAlpha, 0.0, 1.0));
    return;
#elif defined(HAS_FUR)
    vec2 flow = texture2D(furFlowMap, vUv * furFlowScale).rg * 2.0 - 1.0;
    vec2 strandUv = vUv * furTiling - flow * (furFlowInt * vFurDepth);
    float furHeight = texture2D(furNoise, strandUv, 1.5).g;

    float strandHeight = pow(furHeight, max(0.4, 0.2 * furStretch));
    float tipFade = smoothstep(0.5, 1.0, vFurDepth);
    if (strandHeight * (1.0 - 0.3 * tipFade) <= vFurDepth * furThreshold) discard;
#elif defined(IS_AEMEATH_FX)
    gl_FragColor = vec4(mix(color, vec3(1.0), schlickFactor * heartMask), baseTex.a);
    return;
#elif defined(HAS_DENIA_FX)
    vec2 starUv = vUv * starTiling;
    vec2 starUvAnimated = starUv + timeUvOffset;

    if (addStars) {
        color += texture2D(fx, starUvAnimated).r * texture2D(fx, vUv).a;
    } else {
        float stars = texture2D(fx, starUv).r * texture2D(fx, vUv).a;

        vec2 sparkleUv = vViewDir.xy * abs(vViewPosZ) * invSparkleTiling + timeUvOffset;
        sparkleUv = mix(sparkleUv, starUvAnimated, 0.75);

        color += pow(texture2D(sparkle, sparkleUv).r, 0.2) * step(0.15, stars);
    }
#endif

#ifdef IS_BODY
    gl_FragColor = vec4(color, useMainTexA ? 1.0 : (hasFtm ? ftm.r : baseTex.a));
#else
    gl_FragColor = vec4(color, 1.0);
#endif
}

float smootherstep(float e0, float e1, float x) {
    x = clamp((x - e0)/(e1 - e0), 0.0, 1.0);
    return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

// GT Tonemap

const float P = 1.0; // max brightness
const float a = 1.0; // contrast
const float m = 0.22; // linear section start
const float l = 0.40; // linear section length
const float c = 1.33; // black tightness
const float b = 0.0; // pedestal

const float invP = 1.0;
const float invM = 4.54545;

const float l0 = 0.312; // (P - m) * l / a;
const float S1 = 0.532; // m + a * l0;
const float C2 = 2.13675; // a * P / (P - S1);
const float S0 = 0.532; // m + l0;

float GTTonemap(float x) {
    float S_x = P - (P - S1) * exp(-C2 * (x - S0) * invP);
    float L_x = m + a * (x - m);
    float w2_x = step(S0, x);
    float w0_x = 1.0 - smoothstep(0.0, m, x);
    float w1_x = 1.0 - w0_x - w2_x;
    float T_x = m * pow(x * invM, c) + b;
    return T_x * w0_x + L_x * w1_x + S_x * w2_x;
}

#if defined(USE_SCREEN_SPACE_RIM) || defined(RAY_STEPS) || defined(IS_FACE)

// Convert a sampled depth-buffer value into view-space depth (distance from the camera)
float linearizeDepth(float z) {
    float n = depthCam.x;
    float f = depthCam.y;
    return n * f / (f - z * (f - n));
}

float linearizeDepth(sampler2D depth, vec2 uv) {
    return linearizeDepth(texture2D(depth, uv).r);
}

    #if defined(RAY_STEPS) || defined(IS_FACE)

float screenSpaceShadow(bool rayMarch, vec2 dir, sampler2D tex, vec2 uv, float mask, inout float lightIntensity) {
    float receiverZ = linearizeDepth(gl_FragCoord.z);
    float ssShadow = 1.0;

#ifdef RAY_STEPS
    if (rayMarch) {
        vec2 rayOffset = dir * (maxRayDistance * 2.0 / (screenSize * receiverZ));
        float occlusion = 0.0;

        for (int i = 0; i < RAY_STEPS; i++) {
            float t = (float(i) + 0.5) * invRaySteps;
            vec2 suv = uv + rayOffset * t;
            if (any(lessThan(suv, vec2(0.0))) || any(greaterThan(suv, vec2(1.0)))) break;

            float depthRaw = texture2D(tex, suv).r;
            if (depthRaw == 1.0) continue;

            occlusion = max(occlusion, step(EPSILON, receiverZ - linearizeDepth(depthRaw)));
            if (occlusion >= 1.0 - rmEdge + rmWidth) break;
        }

        ssShadow = smoothstep(rmEdge - rmWidth, rmEdge + rmWidth, 1.0 - occlusion);
    } else {
#endif
    vec2 uvOffset = dir * (ssShadowOffset / screenSize) * (2.0 / receiverZ);
    float depthRaw = texture2D(tex, uv + uvOffset).r;
    if (depthRaw != 1.0) ssShadow = linearizeDepth(depthRaw) - receiverZ + 1.0;
#ifdef RAY_STEPS
    }
#endif

    ssShadow = clamp(ssShadow + mask, 0.0, 1.0);
    float ssShadowMask = (1.0 - ssShadow) * (1.0 - lightIntensity);
    lightIntensity *= ssShadow;
    return ssShadowMask;
}

    #endif

#endif

#ifdef IS_HAIR

vec3 hairBand(vec3 c, vec3 ramp, float mask, float light) {
    vec3 r = ramp * 2.0 - 1.0;
    vec3 added = r * (mask * light);

    // Dark ramp values multiply, bright ones add or screen
    return mix(
        c * (1.0 + mask * r),
        mix(1.0 - (1.0 - added) * (1.0 - c), added + c, bandAdd),
        step(vec3(0.5), ramp)
    );
}

#endif