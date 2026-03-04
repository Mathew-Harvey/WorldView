/**
 * WorldView — God Mode / Panoptic Overlay
 * Activates all detection overlays simultaneously:
 * - Vehicle detection bounding boxes
 * - Military flight highlights
 * - Satellite awareness overlay
 * - CCTV frustum cones
 */

export class GodMode {
  constructor(viewer, layers, app) {
    this.viewer = viewer;
    this.layers = layers;
    this.app = app;
    this.active = false;
    this.detectionOverlay = null;
  }

  toggle(enabled) {
    this.active = enabled;

    if (enabled) {
      this.activate();
    } else {
      this.deactivate();
    }
  }

  activate() {
    console.log('[GodMode] PANOPTIC VIEW ACTIVATED');

    // 1. Vehicle Detection Overlay
    if (this.layers.vehicles) {
      // Vehicle layer already shows particles; in god mode we just ensure visibility
      this.layers.vehicles.show();
    }

    // 2. Military Flight Overlay
    if (this.layers.aircraft) {
      this.layers.aircraft.show();
      this.layers.aircraft.showMilitaryOverlay();
    }

    // 3. Satellite Awareness Overlay
    if (this.layers.satellites) {
      this.layers.satellites.show();
      this.layers.satellites.showAllOrbits();
    }

    // 4. CCTV Frustum Overlay
    if (this.layers.cctv) {
      this.layers.cctv.show();
      this.layers.cctv.showFrustums();
    }

    // Enable all layers in the UI
    for (const name of ['aircraft', 'satellites', 'vehicles', 'cctv']) {
      this.app.layerStates[name] = true;
      const checkbox = document.getElementById(`layer-${name}`);
      if (checkbox) checkbox.checked = true;
    }

    // Update HUD
    this.app.hud.updateLayerCount();
    this.app.hud.updateObjectCount();
  }

  deactivate() {
    console.log('[GodMode] Panoptic view deactivated');

    // Remove enhanced overlays
    if (this.layers.aircraft) {
      this.layers.aircraft.hideMilitaryOverlay();
    }

    if (this.layers.cctv) {
      this.layers.cctv.hideFrustums();
    }
  }
}
