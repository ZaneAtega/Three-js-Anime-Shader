#define EPSILON 0.001

// Textures
uniform sampler2D Base;
uniform sampler2D Second;
uniform sampler2D Noise;
uniform sampler2D Mask;
uniform sampler2D Dissolve;

// Engine-side inputs requiring manual interpretation, tuned against footage
uniform vec3 uLightDirView; // toon key light (view space, pointing to the light)
uniform vec3 uShadowColor; // toon shadow tint
uniform vec2 uToonRamp; // threshold, softness

// Colors
uniform vec4 Base_UVSwitch;
uniform vec4 Base_UV; // xy tiling, zw scroll speed (units / second)
uniform vec4 Base_UV_Offset; // xy static offset
uniform vec4 Base_Refine; // x pivot, y highlight gain, z exponent, w extra mix
uniform vec4 Base_ColorTint;
uniform vec4 Base_EmissiveSwitch; // channel selector for "channel as emissive"
uniform vec4 Base_AlphaSwitch; // w = weight of the texture alpha in the opacity
uniform vec4 Second_UVSwitch;
uniform vec4 Second_UV;
uniform vec4 Second_Contorl; // [sic] x alpha bias, y color intensity, z alpha exponent
uniform vec4 Noise_UVSwitch;
uniform vec4 Noise_UV;
uniform vec4 Mask_UVSwitch;
uniform vec4 Mask_UV;
uniform vec4 Mask_AlphaSwitch;
uniform vec4 Dissolve_UVSwitch;
uniform vec4 Dissolve_UV;
uniform vec4 Dissolve_EdgeColor;
uniform vec4 Rim_Color;

// Scalars
uniform float Base_Alpha_Multiply;
uniform float Base_Emissive_Add;
uniform float Base_bUseChannelAsEmissive;
uniform float Base_bAddSecond;
uniform float Base_Rotation;
uniform float Base_NoiseStrength;
uniform float Second_bScreenUV;
uniform float Second_Rotation;
uniform float Noise_bScreenUV;
uniform float Noise_Offset;
uniform float Noise_Strength;
uniform float Mask_Alpha_Multiply;
uniform float Mask_Invert;
uniform float Mask_Rotation;
uniform float Mask_NoiseStrength;
uniform float Dissolve_Dissolve;
uniform float Dissolve_Smooth;
uniform float Dissolve_MaskLerp;
uniform float DIssolve_Rotation; // [sic]
uniform float Dissolve_NoiseStrength;
uniform float Rim_Intensity;
uniform float Rim_Range;

// Properties.BasePropertyOverrides
uniform float OpacityMaskClipValue;

// Parameters requiring manual interpretation because the JSON doesn't include them (the node graph isn't exported), tuned against footage
uniform float uGlowOpacityGain; // JSON alpha multiply alone reads too thin
uniform float uRefineStrength;
uniform float uSecondGainScale;
uniform float uColorLift; // tuned against footage (glow layer)
uniform float uNoiseWarp; // scales how far noise bends the UVs
uniform float uRimScale;

uniform float time;
uniform float exposure;
uniform float gamma;
uniform bool enableColorGrading;

varying vec2 vUv0;
varying vec2 vUv1;
varying vec2 vUv2;
varying vec2 vUv3;

varying vec3 vNormal;
varying vec3 vViewPos;

varying vec4 vScreen;

vec2 selectUV(vec4 sw);
vec2 xformUV(vec2 uv, vec4 p, vec2 offset) { return uv * p.xy + offset + p.zw * time; } // *_UV = (tileU, tileV, scrollU, scrollV)
vec2 rotUV(vec2 uv, float turns);
float chan(vec4 t, vec4 sw) { return dot(t, sw); }
vec3 refine(vec3 c, vec4 r);
vec3 shoulder(vec3 c);

void main() {
    vec2 ndc = vScreen.xy / vScreen.z;
    vec2 screenUV = vec2(ndc.x * 0.5 * vScreen.w + 0.5, ndc.y * 0.5 + 0.5);

    // N, V, back-face handling
    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(-vViewPos);
    float NdV = clamp(dot(N, V), 0.0, 1.0);

    // Shared scrolling noise (distorts Base / Mask / Dissolve UVs)
    float nC = 0.0;
#ifdef USE_NOISE
    vec2 nUV = mix(selectUV(Noise_UVSwitch), screenUV, Noise_bScreenUV);
    nUV = nUV * Noise_UV.xy + Noise_UV.zw * time;
    nC = (texture2D(Noise, nUV).r + Noise_Offset) * Noise_Strength * uNoiseWarp;
#endif

    // Base
    vec2 bUV = rotUV(xformUV(selectUV(Base_UVSwitch), Base_UV, Base_UV_Offset.xy), Base_Rotation);
    bUV += nC * Base_NoiseStrength;
    vec4 baseT = texture2D(Base, bUV);
    vec3 col = refine(baseT.rgb, Base_Refine) * Base_ColorTint.rgb;
    float alpha = clamp(mix(1.0, baseT.a, Base_AlphaSwitch.w), 0.0, 1.0) * Base_Alpha_Multiply;

    // Second (layered color texture)
#ifdef USE_SECOND
    vec2 sUV = mix(selectUV(Second_UVSwitch), screenUV, Second_bScreenUV);
    sUV = rotUV(xformUV(sUV, Second_UV, vec2(0.0)), Second_Rotation);
#ifdef SECOND_AS_TINT
    // Glow layer: T_Color_140013 is a flat color ramp that tints the pattern
    col *= texture2D(Second, sUV).rgb;
#else
    // Body layer: the painted wing (Md10011_D) is laid over the plain navy backing
    // Second_Contorl = (alpha bias, color intensity, alpha exponent)
    vec4 secT = texture2D(Second, sUV);
    float w = pow(clamp(secT.a + Second_Contorl.x, 0.0, 1.0), max(Second_Contorl.z, EPSILON));
    vec3 sec = secT.rgb * Base_ColorTint.rgb * mix(1.0, 1.0 + (Second_Contorl.y - 1.0) * uSecondGainScale, secT.a * secT.a); // gain ramps up toward the core
    col = mix(col, mix(sec, col + sec, Base_bAddSecond), w);
#endif
#endif

    // Emissive
    float emissive = mix(Base_Emissive_Add, chan(baseT, Base_EmissiveSwitch), Base_bUseChannelAsEmissive);

    // Mask (alpha shaping)
    float maskV = 1.0;
#ifdef USE_MASK
    vec2 mUV = rotUV(xformUV(selectUV(Mask_UVSwitch), Mask_UV, vec2(0.0)), Mask_Rotation);
    mUV += nC * Mask_NoiseStrength;
    float mk = clamp(chan(texture2D(Mask, mUV), Mask_AlphaSwitch), 0.0, 1.0);
    mk = mix(mk, 1.0 - mk, Mask_Invert);
    maskV = clamp(mk * Mask_Alpha_Multiply, 0.0, 1.0);
#endif
    alpha *= maskV;

    // Dissolve
    float edge = 0.0;
#ifdef USE_DISSOLVE
    vec2 dUV = rotUV(xformUV(selectUV(Dissolve_UVSwitch), Dissolve_UV, vec2(0.0)), DIssolve_Rotation);
    dUV += nC * Dissolve_NoiseStrength;
    // The ramp lives in the alpha channel of T_Tile_12002
    float dTex = mix(texture2D(Dissolve, dUV).a, maskV, Dissolve_MaskLerp);
    float x = (Dissolve_Dissolve - dTex) * Dissolve_Smooth;
    alpha *= clamp(x, 0.0, 1.0);
    // Glowing rim of the burn front: strongest in the middle of the 0..1 transition
    edge = smoothstep(0.0, 0.5, x) * (1.0 - smoothstep(0.5, 1.0, x)); // 0 outside the front
#endif

    vec3 outRGB;

#ifdef LAYER_BODY
    if (alpha < OpacityMaskClipValue) discard; // BLEND_Masked

    // MSM_ToonCommon (approximation): two-band cel shading, then lifted by the emissive term
    float nl = dot(N, normalize(uLightDirView)) * 0.5 + 0.5;
    float band = smoothstep(uToonRamp.x - uToonRamp.y, uToonRamp.x + uToonRamp.y, nl);
    vec3 lit = col * mix(uShadowColor, vec3(1.0), band);
    outRGB = mix(lit, col, clamp(emissive, 0.0, 1.0)) + col * max(emissive - 1.0, 0.0);
#else
    // MSM_Unlit, BLEND_Translucent: everything is emissive
    float rim = pow(1.0 - NdV, max(Rim_Range, EPSILON)) * Rim_Intensity * uRimScale;
    outRGB = col * uColorLift + col * emissive;
    outRGB += Rim_Color.rgb * rim;
#endif

    outRGB += Dissolve_EdgeColor.rgb * edge;
    outRGB = shoulder(outRGB);

    if (enableColorGrading) {
        outRGB *= exposure;
        outRGB = pow(outRGB, vec3(gamma));
    }

#ifdef LAYER_BODY
    gl_FragColor = vec4(outRGB, 1.0);
#else
    gl_FragColor = vec4(outRGB, clamp(alpha * uGlowOpacityGain, 0.0, 1.0));
#endif
}

// *_UVSwitch is a one-hot selector over the four UV sets (R,G,B,A -> uv0..uv3)
// An all-zero selector (Second_UVSwitch in the glow layer) falls back to uv0.
vec2 selectUV(vec4 sw) {
    float s = sw.x + sw.y + sw.z + sw.w;
    if (s < 0.001) return vUv0;
    return (vUv0 * sw.x + vUv1 * sw.y + vUv2 * sw.z + vUv3 * sw.w) / s;
}

// Rotation parameters are in turns (1.0 = 360 degrees) around the texture center
vec2 rotUV(vec2 uv, float turns) {
    if (abs(turns) < EPSILON) return uv;
    float a = turns * 6.2831853;
    float c = cos(a);
    float s = sin(a);
    uv -= 0.5;
    uv = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);
    return uv + 0.5;
}

// "Refine": push everything brighter than the pivot into HDR (stars, hot spots).
// x = pivot, y = gain of the brightest pixels, z = exponent of the ramp
vec3 refine(vec3 c, vec4 r) {
    float m = max(c.r, max(c.g, c.b));
    float h = clamp((m - r.x) / max(1.0 - r.x, EPSILON), 0.0, 1.0);
    h = pow(h, max(r.z, EPSILON));
    return c * (1.0 + h * (r.y - 1.0) * uRefineStrength);
}

// Soft shoulder: hot channels roll off toward 1.25 instead of hard-clipping,
// so a cyan core stays cyan-white rather than flattening to pure white.
vec3 shoulder(vec3 c) {
    vec3 hi = 0.75 + 0.5 * (1.0 - exp(-(max(c, 0.75) - 0.75) / 0.5));
    return mix(c, hi, step(0.75, c));
}