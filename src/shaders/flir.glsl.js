/**
 * FLIR Thermal Imaging Shaders
 * White Hot: hot objects appear white, cold appear black
 * Black Hot: inverted thermal palette
 * Includes edge enhancement and thermal color ramp.
 */

export const FLIR_SHADER = /* glsl */ `
uniform sampler2D colorTexture;
uniform float u_time;
uniform float u_edgeStrength;

in vec2 v_textureCoordinates;

// Thermal color ramp: black → purple → red → orange → yellow → white
vec3 thermalRamp(float t) {
  // Clamp input
  t = clamp(t, 0.0, 1.0);

  // Multi-stop gradient
  if (t < 0.2) {
    // Black to dark purple
    float f = t / 0.2;
    return mix(vec3(0.0, 0.0, 0.0), vec3(0.2, 0.0, 0.3), f);
  } else if (t < 0.4) {
    // Dark purple to red
    float f = (t - 0.2) / 0.2;
    return mix(vec3(0.2, 0.0, 0.3), vec3(0.8, 0.1, 0.1), f);
  } else if (t < 0.6) {
    // Red to orange
    float f = (t - 0.4) / 0.2;
    return mix(vec3(0.8, 0.1, 0.1), vec3(1.0, 0.5, 0.0), f);
  } else if (t < 0.8) {
    // Orange to yellow
    float f = (t - 0.6) / 0.2;
    return mix(vec3(1.0, 0.5, 0.0), vec3(1.0, 1.0, 0.2), f);
  } else {
    // Yellow to white
    float f = (t - 0.8) / 0.2;
    return mix(vec3(1.0, 1.0, 0.2), vec3(1.0, 1.0, 1.0), f);
  }
}

// Simple Sobel edge detection
float edgeDetect(sampler2D tex, vec2 uv, vec2 texelSize) {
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

void main() {
  vec2 uv = v_textureCoordinates;
  vec2 texelSize = vec2(1.0 / 1920.0, 1.0 / 1080.0); // Approximate

  vec4 color = texture(colorTexture, uv);

  // Convert to luminance (thermal intensity)
  float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));

  // Slight blur to simulate lower thermal sensor resolution
  float blurLum = 0.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 offset = vec2(float(x), float(y)) * texelSize * 2.0;
      blurLum += dot(texture(colorTexture, uv + offset).rgb, vec3(0.299, 0.587, 0.114));
    }
  }
  blurLum /= 9.0;
  lum = mix(lum, blurLum, 0.4);

  // Apply thermal color ramp (White Hot: high luminance = white/hot)
  vec3 thermal = thermalRamp(lum);

  // Edge enhancement
  float edge = edgeDetect(colorTexture, uv, texelSize);
  thermal += edge * u_edgeStrength * vec3(0.8, 0.8, 0.6);

  // Slight noise for sensor realism
  float noise = fract(sin(dot(uv * 1000.0 + u_time, vec2(12.9898, 78.233))) * 43758.5453) * 0.02;
  thermal += noise;

  // Vignette
  vec2 center = uv - 0.5;
  float vignette = 1.0 - dot(center, center) * 0.8;
  thermal *= vignette;

  out_FragColor = vec4(clamp(thermal, 0.0, 1.0), 1.0);
}
`;

export const FLIR_BLACKHOT_SHADER = /* glsl */ `
uniform sampler2D colorTexture;
uniform float u_time;
uniform float u_edgeStrength;

in vec2 v_textureCoordinates;

float edgeDetect(sampler2D tex, vec2 uv, vec2 texelSize) {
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

void main() {
  vec2 uv = v_textureCoordinates;
  vec2 texelSize = vec2(1.0 / 1920.0, 1.0 / 1080.0);

  vec4 color = texture(colorTexture, uv);

  // Convert to luminance and invert (Black Hot: high luminance = dark/cold)
  float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));
  lum = 1.0 - lum;

  // Slight blur
  float blurLum = 0.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 offset = vec2(float(x), float(y)) * texelSize * 2.0;
      blurLum += 1.0 - dot(texture(colorTexture, uv + offset).rgb, vec3(0.299, 0.587, 0.114));
    }
  }
  blurLum /= 9.0;
  lum = mix(lum, blurLum, 0.4);

  // Grayscale output for black hot
  vec3 thermal = vec3(lum);

  // Edge enhancement
  float edge = edgeDetect(colorTexture, uv, texelSize);
  thermal += edge * u_edgeStrength;

  // Noise
  float noise = fract(sin(dot(uv * 1000.0 + u_time, vec2(12.9898, 78.233))) * 43758.5453) * 0.02;
  thermal += noise;

  // Vignette
  vec2 center = uv - 0.5;
  float vignette = 1.0 - dot(center, center) * 0.8;
  thermal *= vignette;

  out_FragColor = vec4(clamp(thermal, 0.0, 1.0), 1.0);
}
`;
