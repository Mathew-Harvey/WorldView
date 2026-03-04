/**
 * Night Vision (NVG) — AN/PVS-14 style phosphor green shader
 * Converts scene to green monochrome with grain, bloom, and vignette.
 */

export const NIGHTVISION_SHADER = /* glsl */ `
uniform sampler2D colorTexture;
uniform float u_time;
uniform float u_grainIntensity;
uniform float u_bloomStrength;

in vec2 v_textureCoordinates;

// Hash function for noise
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Film grain noise
float grain(vec2 uv, float t) {
  return hash(uv * 1000.0 + t * 100.0) * 2.0 - 1.0;
}

void main() {
  vec2 uv = v_textureCoordinates;
  vec4 color = texture(colorTexture, uv);

  // Convert to luminance
  float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));

  // Boost bright areas (bloom simulation)
  float bloom = smoothstep(0.5, 1.0, lum) * u_bloomStrength;
  lum += bloom;

  // Apply phosphor green color
  // AN/PVS-14 phosphor green: approximately #00FF33
  vec3 nvgColor = vec3(0.0, lum * 1.0, lum * 0.2);

  // Add slight green tinting to mid-tones
  nvgColor.g = pow(lum, 0.8) * 1.1;
  nvgColor.b = pow(lum, 1.2) * 0.15;

  // Film grain
  float grainNoise = grain(uv, u_time) * u_grainIntensity;
  nvgColor += vec3(grainNoise * 0.3, grainNoise, grainNoise * 0.2);

  // Vignette (circular falloff from center)
  vec2 center = uv - 0.5;
  float vignette = 1.0 - dot(center, center) * 1.8;
  vignette = clamp(vignette, 0.0, 1.0);
  vignette = pow(vignette, 0.8);
  nvgColor *= vignette;

  // Slight scan line effect
  float scanline = sin(uv.y * 800.0) * 0.04 + 1.0;
  nvgColor *= scanline;

  // Gamma correction for phosphor response
  nvgColor = pow(nvgColor, vec3(0.9));

  out_FragColor = vec4(clamp(nvgColor, 0.0, 1.0), 1.0);
}
`;
