/**
 * WorldView — Post-Processing Shader Pipeline
 * Manages visual modes: Standard, Night Vision, FLIR, CRT, Anime
 * Uses Cesium's PostProcessStage system for real-time shader effects.
 */

import * as Cesium from 'cesium';
import { NIGHTVISION_SHADER } from './nightvision.glsl.js';
import { FLIR_SHADER, FLIR_BLACKHOT_SHADER } from './flir.glsl.js';
import { CRT_SHADER } from './crt.glsl.js';
import { ANIME_SHADER } from './anime.glsl.js';

export class ShaderPipeline {
  constructor(viewer) {
    this.viewer = viewer;
    this.currentMode = 'standard';
    this.stages = {};
    this.flirSubmode = 'whitehot';

    this.initStages();
    console.log('[Shaders] Pipeline initialized');
  }

  initStages() {
    const scene = this.viewer.scene;

    // Night Vision (NVG)
    this.stages.nightvision = new Cesium.PostProcessStage({
      fragmentShader: NIGHTVISION_SHADER,
      uniforms: {
        u_time: () => performance.now() / 1000.0,
        u_grainIntensity: 0.15,
        u_bloomStrength: 0.3,
      },
    });
    this.stages.nightvision.enabled = false;
    scene.postProcessStages.add(this.stages.nightvision);

    // FLIR Thermal (White Hot)
    this.stages.flir = new Cesium.PostProcessStage({
      fragmentShader: FLIR_SHADER,
      uniforms: {
        u_time: () => performance.now() / 1000.0,
        u_edgeStrength: 0.5,
      },
    });
    this.stages.flir.enabled = false;
    scene.postProcessStages.add(this.stages.flir);

    // FLIR Thermal (Black Hot)
    this.stages.flir_blackhot = new Cesium.PostProcessStage({
      fragmentShader: FLIR_BLACKHOT_SHADER,
      uniforms: {
        u_time: () => performance.now() / 1000.0,
        u_edgeStrength: 0.5,
      },
    });
    this.stages.flir_blackhot.enabled = false;
    scene.postProcessStages.add(this.stages.flir_blackhot);

    // CRT / Retro Terminal
    this.stages.crt = new Cesium.PostProcessStage({
      fragmentShader: CRT_SHADER,
      uniforms: {
        u_time: () => performance.now() / 1000.0,
        u_scanlineIntensity: 0.3,
        u_curvature: 0.03,
        u_flickerSpeed: 30.0,
      },
    });
    this.stages.crt.enabled = false;
    scene.postProcessStages.add(this.stages.crt);

    // Anime / Cel-Shading
    this.stages.anime = new Cesium.PostProcessStage({
      fragmentShader: ANIME_SHADER,
      uniforms: {
        u_outlineThreshold: 0.15,
        u_quantizeLevels: 4.0,
        u_saturationBoost: 1.4,
      },
    });
    this.stages.anime.enabled = false;
    scene.postProcessStages.add(this.stages.anime);
  }

  setMode(mode) {
    // Disable all stages
    for (const stage of Object.values(this.stages)) {
      stage.enabled = false;
    }

    this.currentMode = mode;

    // Enable the selected mode's stage(s)
    switch (mode) {
      case 'nightvision':
        this.stages.nightvision.enabled = true;
        this.showNVGOverlay(true);
        break;
      case 'flir':
        if (this.flirSubmode === 'blackhot') {
          this.stages.flir_blackhot.enabled = true;
        } else {
          this.stages.flir.enabled = true;
        }
        this.showNVGOverlay(false);
        break;
      case 'crt':
        this.stages.crt.enabled = true;
        this.showNVGOverlay(false);
        break;
      case 'anime':
        this.stages.anime.enabled = true;
        this.showNVGOverlay(false);
        break;
      default:
        // Standard mode — no post-processing
        this.showNVGOverlay(false);
        break;
    }
  }

  setFlirSubmode(submode) {
    this.flirSubmode = submode;
    if (this.currentMode === 'flir') {
      this.setMode('flir');
    }
  }

  showNVGOverlay(show) {
    const canvas = document.getElementById('nvg-overlay');
    if (!canvas) return;

    if (show) {
      canvas.classList.remove('hidden');
      this.drawNVGMask(canvas);
    } else {
      canvas.classList.add('hidden');
    }
  }

  drawNVGMask(canvas) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');

    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw binocular vignette mask
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = Math.min(cx, cy) * 0.85;

    // Create circular gradient for binocular effect
    const gradient = ctx.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(0.85, 'rgba(0, 0, 0, 0.5)');
    gradient.addColorStop(1.0, 'rgba(0, 0, 0, 0.95)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Outer black border
    ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.beginPath();
    ctx.rect(0, 0, canvas.width, canvas.height);
    ctx.arc(cx, cy, radius, 0, Math.PI * 2, true);
    ctx.fill();
  }

  getMode() {
    return this.currentMode;
  }
}
