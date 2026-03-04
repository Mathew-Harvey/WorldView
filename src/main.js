/**
 * WorldView — Main Application Entry Point
 * Initializes CesiumJS globe, data layers, shaders, HUD, and UI systems.
 */

import * as Cesium from 'cesium';
import { initGlobe } from './globe.js';
import { AircraftLayer } from './layers/aircraft.js';
import { SatelliteLayer } from './layers/satellites.js';
import { VehicleLayer } from './layers/vehicles.js';
import { CCTVLayer } from './layers/cctv.js';
import { ShaderPipeline } from './shaders/postprocess.js';
import { HUD } from './hud/hud.js';
import { GodMode } from './hud/godmode.js';
import { Controls } from './ui/controls.js';
import { InfoPanel } from './ui/infopanel.js';

class WorldViewApp {
  constructor() {
    this.viewer = null;
    this.layers = {};
    this.shaderPipeline = null;
    this.hud = null;
    this.godMode = null;
    this.controls = null;
    this.infoPanel = null;
    this.currentMode = 'standard';
    this.isGodMode = false;
    this.layerStates = {
      aircraft: true,
      satellites: true,
      vehicles: true,
      cctv: true,
    };
  }

  async init() {
    try {
      this.updateLoadingProgress(20);

      // Initialize the globe
      this.viewer = await initGlobe('cesiumContainer');
      this.updateLoadingProgress(40);

      // Initialize data layers
      this.layers.aircraft = new AircraftLayer(this.viewer);
      this.layers.satellites = new SatelliteLayer(this.viewer);
      this.layers.vehicles = new VehicleLayer(this.viewer);
      this.layers.cctv = new CCTVLayer(this.viewer);
      this.updateLoadingProgress(60);

      // Initialize shader pipeline
      this.shaderPipeline = new ShaderPipeline(this.viewer);
      this.updateLoadingProgress(70);

      // Initialize HUD
      this.hud = new HUD(this.viewer, this);
      this.updateLoadingProgress(80);

      // Initialize God Mode
      this.godMode = new GodMode(this.viewer, this.layers, this);

      // Initialize info panel
      this.infoPanel = new InfoPanel();

      // Initialize UI controls
      this.controls = new Controls(this);
      this.updateLoadingProgress(90);

      // Start all data layers
      await this.startLayers();
      this.updateLoadingProgress(100);

      // Set up keyboard shortcuts
      this.setupKeyboardShortcuts();

      // Set up click handler
      this.setupClickHandler();

      // Start the render/update loop
      this.startUpdateLoop();

      // Hide loading screen
      setTimeout(() => {
        const loading = document.getElementById('loading-screen');
        loading.classList.add('fade-out');
        setTimeout(() => loading.remove(), 1000);
      }, 500);

      console.log('[WorldView] Initialization complete');
    } catch (err) {
      console.error('[WorldView] Init error:', err);
      this.showError(err.message);
    }
  }

  updateLoadingProgress(percent) {
    const bar = document.querySelector('.loading-bar');
    if (bar) bar.style.width = percent + '%';
  }

  async startLayers() {
    const promises = [];
    for (const [name, layer] of Object.entries(this.layers)) {
      if (this.layerStates[name]) {
        promises.push(
          layer.start().catch(err => {
            console.warn(`[WorldView] Layer ${name} start error:`, err);
          })
        );
      }
    }
    await Promise.allSettled(promises);
  }

  setShaderMode(mode) {
    this.currentMode = mode;
    this.shaderPipeline.setMode(mode);
    this.hud.updateModeIndicator(mode);

    // Update body class for CSS-based effects
    document.body.className = '';
    if (mode !== 'standard') {
      document.body.classList.add('mode-' + mode);
    }
  }

  toggleLayer(name, enabled) {
    this.layerStates[name] = enabled;
    const layer = this.layers[name];
    if (layer) {
      if (enabled) {
        layer.show();
      } else {
        layer.hide();
      }
    }
    this.hud.updateLayerCount();
  }

  toggleGodMode() {
    this.isGodMode = !this.isGodMode;
    this.godMode.toggle(this.isGodMode);
    this.hud.updateGodMode(this.isGodMode);
  }

  flyTo(destination) {
    if (!this.viewer) return;

    // Check if it's a lat,lon pair
    const latLonMatch = destination.match(/^\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*$/);
    if (latLonMatch) {
      const lat = parseFloat(latLonMatch[1]);
      const lon = parseFloat(latLonMatch[2]);
      this.viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(lon, lat, 5000),
        duration: 2.0,
      });
      return;
    }

    // Use Cesium's geocoder service for named locations
    const geocoder = new Cesium.IonGeocoderService({ scene: this.viewer.scene });
    geocoder.geocode(destination).then(results => {
      if (results.length > 0) {
        const result = results[0];
        this.viewer.camera.flyTo({
          destination: result.destination,
          duration: 2.0,
        });
      }
    }).catch(() => {
      console.warn('[WorldView] Geocoding failed for:', destination);
    });
  }

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ignore if typing in input
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      switch (e.key) {
        case '1': this.controls.setShaderMode('standard'); break;
        case '2': this.controls.setShaderMode('nightvision'); break;
        case '3': this.controls.setShaderMode('flir'); break;
        case '4': this.controls.setShaderMode('crt'); break;
        case '5': this.controls.setShaderMode('anime'); break;
        case 'g':
        case 'G':
          this.toggleGodMode();
          this.controls.updateGodModeButton(this.isGodMode);
          break;
        case 'f':
        case 'F':
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
          } else {
            document.exitFullscreen();
          }
          break;
        case 'l':
        case 'L':
          this.controls.togglePanel();
          break;
        case 'Escape':
          this.infoPanel.hide();
          break;
      }
    });
  }

  setupClickHandler() {
    const handler = new Cesium.ScreenSpaceEventHandler(this.viewer.scene.canvas);

    // Left click - select objects
    handler.setInputAction((movement) => {
      const picked = this.viewer.scene.pick(movement.position);
      if (Cesium.defined(picked) && picked.id) {
        const entity = picked.id;
        const data = entity._worldviewData;
        if (data) {
          this.infoPanel.show(data);
        }
      } else {
        this.infoPanel.hide();
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // Double click - fly to
    handler.setInputAction((movement) => {
      const cartesian = this.viewer.scene.pickPosition(movement.position);
      if (Cesium.defined(cartesian)) {
        const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
        const lon = Cesium.Math.toDegrees(cartographic.longitude);
        const lat = Cesium.Math.toDegrees(cartographic.latitude);
        this.viewer.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(lon, lat, 2000),
          duration: 1.5,
        });
      }
    }, Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  }

  startUpdateLoop() {
    // Use Cesium's preUpdate event for synchronized updates
    this.viewer.scene.preUpdate.addEventListener(() => {
      this.hud.update();
    });
  }

  getActiveLayerCount() {
    return Object.values(this.layerStates).filter(v => v).length;
  }

  getTrackedObjectCount() {
    let count = 0;
    for (const [name, layer] of Object.entries(this.layers)) {
      if (this.layerStates[name] && layer.getObjectCount) {
        count += layer.getObjectCount();
      }
    }
    return count;
  }

  showError(message) {
    const loading = document.getElementById('loading-screen');
    if (loading) {
      loading.innerHTML = `
        <div class="loading-content">
          <div style="color: var(--danger); font-size: 14px; margin-bottom: 10px;">INITIALIZATION ERROR</div>
          <div style="color: var(--text-secondary); font-size: 11px; max-width: 400px;">${message}</div>
          <div style="color: var(--text-secondary); font-size: 10px; margin-top: 20px;">Check console for details. Ensure API keys are configured.</div>
        </div>
      `;
    }
  }
}

// Boot the application
const app = new WorldViewApp();
app.init();
