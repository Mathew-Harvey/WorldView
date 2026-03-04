/**
 * CRT / Retro Terminal Shader
 * Simulates a 1980s radar terminal / early GIS workstation.
 * Includes scan lines, chromatic aberration, barrel distortion, phosphor glow, and flicker.
 */

export const CRT_SHADER = /* glsl */ `
uniform sampler2D colorTexture;
uniform float u_time;
uniform float u_scanlineIntensity;
uniform float u_curvature;
uniform float u_flickerSpeed;

in vec2 v_textureCoordinates;

// Barrel distortion for CRT screen curvature
vec2 barrelDistortion(vec2 uv, float k) {
  vec2 centered = uv - 0.5;
  float r2 = dot(centered, centered);
  vec2 distorted = centered * (1.0 + k * r2);
  return distorted + 0.5;
}

void main() {
  vec2 uv = v_textureCoordinates;

  // Apply barrel distortion (screen curvature)
  vec2 distUv = barrelDistortion(uv, u_curvature);

  // Check if we're outside the screen after distortion
  if (distUv.x < 0.0 || distUv.x > 1.0 || distUv.y < 0.0 || distUv.y > 1.0) {
    out_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  // Chromatic aberration — offset R, G, B channels slightly
  float aberration = 0.002;
  float r = texture(colorTexture, distUv + vec2(aberration, 0.0)).r;
  float g = texture(colorTexture, distUv).g;
  float b = texture(colorTexture, distUv - vec2(aberration, 0.0)).b;

  // Convert to green monochrome (terminal style)
  float lum = r * 0.299 + g * 0.587 + b * 0.114;
  vec3 color = vec3(lum * 0.2, lum * 1.0, lum * 0.3); // Green phosphor

  // Scan lines
  float scanline = sin(distUv.y * 800.0) * 0.5 + 0.5;
  scanline = mix(1.0, scanline, u_scanlineIntensity);
  color *= scanline;

  // Horizontal scan line (moving)
  float movingScan = smoothstep(0.0, 0.005, abs(fract(distUv.y - u_time * 0.05) - 0.5) - 0.495);
  color += vec3(0.0, 0.03, 0.01) * (1.0 - movingScan);

  // Phosphor glow / bloom
  float bloom = 0.0;
  for (int i = -2; i <= 2; i++) {
    for (int j = -2; j <= 2; j++) {
      vec2 offset = vec2(float(i), float(j)) * 0.002;
      float s = dot(texture(colorTexture, distUv + offset).rgb, vec3(0.299, 0.587, 0.114));
      bloom += s;
    }
  }
  bloom /= 25.0;
  color += vec3(0.0, bloom * 0.15, bloom * 0.05);

  // Flicker
  float flicker = 1.0 + sin(u_time * u_flickerSpeed) * 0.015;
  color *= flicker;

  // Random noise (subtle)
  float noise = fract(sin(dot(distUv * 500.0 + u_time * 10.0, vec2(12.9898, 78.233))) * 43758.5453);
  color += vec3(0.0, noise * 0.02, 0.0);

  // Edge darkening (CRT bezel shadow)
  vec2 center = distUv - 0.5;
  float edgeDark = 1.0 - dot(center, center) * 2.0;
  edgeDark = clamp(edgeDark, 0.0, 1.0);
  color *= edgeDark;

  // Ensure minimum visibility
  color = max(color, vec3(0.0, 0.005, 0.0));

  out_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;
