/**
 * WorldView — HUD Overlay System
 * Displays camera info, UTC clock, compass, layer status, and mode indicator.
 * Updates every frame via Cesium's preUpdate event.
 */

import * as Cesium from 'cesium';

const MODE_NAMES = {
  standard: 'STANDARD',
  nightvision: 'NVG — AN/PVS-14',
  flir: 'FLIR THERMAL',
  crt: 'CRT TERMINAL',
  anime: 'CEL-SHADE',
};

export class HUD {
  constructor(viewer, app) {
    this.viewer = viewer;
    this.app = app;

    // Cache DOM elements
    this.utcEl = document.getElementById('hud-utc');
    this.cameraInfoEl = document.getElementById('hud-camera-info');
    this.layerCountEl = document.getElementById('hud-layer-count');
    this.objectCountEl = document.getElementById('hud-object-count');
    this.modeIndicatorEl = document.getElementById('hud-mode-indicator');
    this.feedStatusEl = document.getElementById('hud-feed-status');
    this.compassEl = document.getElementById('hud-compass');

    this.lastUpdate = 0;
    this.updateInterval = 100; // Throttle HUD updates to 10 FPS

    console.log('[HUD] Initialized');
  }

  update() {
    const now = performance.now();
    if (now - this.lastUpdate < this.updateInterval) return;
    this.lastUpdate = now;

    this.updateUTC();
    this.updateCameraInfo();
    this.updateCompass();
  }

  updateUTC() {
    if (!this.utcEl) return;
    const now = new Date();
    const utc = now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
    this.utcEl.textContent = utc;
  }

  updateCameraInfo() {
    if (!this.cameraInfoEl) return;

    try {
      const camera = this.viewer.camera;
      const cartographic = Cesium.Cartographic.fromCartesian(camera.position);

      if (cartographic) {
        const lat = Cesium.Math.toDegrees(cartographic.latitude);
        const lon = Cesium.Math.toDegrees(cartographic.longitude);
        const alt = cartographic.height;

        const latStr = Math.abs(lat).toFixed(4) + '°' + (lat >= 0 ? 'N' : 'S');
        const lonStr = Math.abs(lon).toFixed(4) + '°' + (lon >= 0 ? 'E' : 'W');

        let altStr;
        if (alt > 100000) {
          altStr = (alt / 1000).toFixed(0) + ' km';
        } else if (alt > 1000) {
          altStr = (alt / 1000).toFixed(1) + ' km';
        } else {
          altStr = alt.toFixed(0) + ' m';
        }

        this.cameraInfoEl.textContent = `${latStr} ${lonStr} ALT:${altStr}`;
      }
    } catch (e) {
      // Camera may not be ready
    }
  }

  updateCompass() {
    if (!this.compassEl) return;

    try {
      const heading = Cesium.Math.toDegrees(this.viewer.camera.heading);
      const cardinal = this.getCardinalDirection(heading);
      this.compassEl.textContent = `${heading.toFixed(0)}° ${cardinal}`;
    } catch (e) {
      // Camera may not be ready
    }
  }

  getCardinalDirection(heading) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(heading / 45) % 8;
    return dirs[index];
  }

  updateLayerCount() {
    if (!this.layerCountEl) return;
    const count = this.app.getActiveLayerCount();
    this.layerCountEl.textContent = `LAYERS: ${count}/4`;
  }

  updateObjectCount() {
    if (!this.objectCountEl) return;
    const count = this.app.getTrackedObjectCount();
    this.objectCountEl.textContent = `TRACKING: ${count}`;
  }

  updateModeIndicator(mode) {
    if (!this.modeIndicatorEl) return;
    this.modeIndicatorEl.textContent = MODE_NAMES[mode] || 'STANDARD';
  }

  updateFeedStatus(statuses) {
    if (!this.feedStatusEl) return;
    // statuses: { aircraft: 'green', satellites: 'green', ... }
    const parts = [];
    for (const [name, status] of Object.entries(statuses)) {
      const icon = status === 'active' ? '●' : status === 'warning' ? '●' : '●';
      const color = status === 'active' ? '#22FF66' : status === 'warning' ? '#FFaa22' : '#FF3344';
      parts.push(`<span style="color:${color}">${icon}</span> ${name.toUpperCase()}`);
    }
    this.feedStatusEl.innerHTML = parts.join(' &nbsp; ');
  }

  updateGodMode(active) {
    const banner = document.getElementById('god-mode-banner');
    if (banner) {
      if (active) {
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    }

    // Update object count more frequently in god mode
    if (active) {
      this.updateObjectCount();
    }
  }
}
