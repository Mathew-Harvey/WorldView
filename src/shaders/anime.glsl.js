/**
 * Anime / Cel-Shading Shader
 * Quantized lighting, Sobel edge detection, saturated colors.
 * Inspired by Studio Ghibli — muted pastels, soft shadows, warm atmosphere.
 */

export const ANIME_SHADER = /* glsl */ `
uniform sampler2D colorTexture;
uniform float u_outlineThreshold;
uniform float u_quantizeLevels;
uniform float u_saturationBoost;

in vec2 v_textureCoordinates;

// Sobel edge detection
float sobelEdge(sampler2D tex, vec2 uv) {
  vec2 texelSize = vec2(1.0 / 1920.0, 1.0 / 1080.0);

  float tl = dot(texture(tex, uv + vec2(-texelSize.x, texelSize.y)).rgb, vec3(0.299, 0.587, 0.114));
  float t  = dot(texture(tex, uv + vec2(0.0, texelSize.y)).rgb, vec3(0.299, 0.587, 0.114));
  float tr = dot(texture(tex, uv + vec2(texelSize.x, texelSize.y)).rgb, vec3(0.299, 0.587, 0.114));
  float l  = dot(texture(tex, uv + vec2(-texelSize.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
  float r  = dot(texture(tex, uv + vec2(texelSize.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
  float bl = dot(texture(tex, uv + vec2(-texelSize.x, -texelSize.y)).rgb, vec3(0.299, 0.587, 0.114));
  float b  = dot(texture(tex, uv + vec2(0.0, -texelSize.y)).rgb, vec3(0.299, 0.587, 0.114));
  float br = dot(texture(tex, uv + vec2(texelSize.x, -texelSize.y)).rgb, vec3(0.299, 0.587, 0.114));

  float gx = -tl - 2.0*l - bl + tr + 2.0*r + br;
  float gy = -tl - 2.0*t - tr + bl + 2.0*b + br;

  return sqrt(gx*gx + gy*gy);
}

// RGB to HSV
vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0/3.0, 2.0/3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}

// HSV to RGB
vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0/3.0, 1.0/3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

void main() {
  vec2 uv = v_textureCoordinates;
  vec4 color = texture(colorTexture, uv);

  // --- Quantize lighting (cel-shading) ---
  float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));
  float quantized = floor(lum * u_quantizeLevels + 0.5) / u_quantizeLevels;
  float lumScale = (lum > 0.001) ? quantized / lum : 1.0;

  vec3 celColor = color.rgb * lumScale;

  // --- Boost saturation ---
  vec3 hsv = rgb2hsv(celColor);
  hsv.y = min(hsv.y * u_saturationBoost, 1.0);

  // Warm the hue slightly (Ghibli-style warm palette)
  hsv.z = pow(hsv.z, 0.9); // Brighten slightly

  vec3 saturated = hsv2rgb(hsv);

  // --- Soft atmospheric haze ---
  // Add warm tone to shadows
  vec3 warmTint = vec3(0.95, 0.88, 0.78);
  saturated = mix(saturated, saturated * warmTint, 0.2);

  // Add soft atmospheric blue to distant/dark areas
  float atmosphereMix = smoothstep(0.0, 0.3, 1.0 - lum) * 0.15;
  saturated = mix(saturated, vec3(0.6, 0.7, 0.85), atmosphereMix);

  // --- Edge detection (black outlines) ---
  float edge = sobelEdge(colorTexture, uv);
  float outline = smoothstep(u_outlineThreshold * 0.5, u_outlineThreshold, edge);

  // Black outline
  vec3 finalColor = mix(saturated, vec3(0.05, 0.03, 0.08), outline);

  // --- Subtle film grain for painterly effect ---
  float grain = fract(sin(dot(uv * 500.0, vec2(12.9898, 78.233))) * 43758.5453) * 0.02 - 0.01;
  finalColor += grain;

  out_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
}
`;
