/**
 * WorldView — Globe Setup
 * Initializes CesiumJS viewer with Google Photorealistic 3D Tiles,
 * atmosphere, and camera controls.
 */

import * as Cesium from 'cesium';

// Default Cesium Ion token — user should replace with their own
Cesium.Ion.defaultAccessToken = 'YOUR_CESIUM_ION_TOKEN';

/**
 * Initialize the CesiumJS viewer with photorealistic 3D tiles
 * @param {string} containerId - DOM container ID
 * @returns {Cesium.Viewer}
 */
export async function initGlobe(containerId) {
  // Create the viewer with minimal default widgets
  const viewer = new Cesium.Viewer(containerId, {
    // Disable default UI elements (we build our own)
    animation: false,
    timeline: false,
    fullscreenButton: false,
    vrButton: false,
    geocoder: false,
    homeButton: false,
    infoBox: false,
    sceneModePicker: false,
    selectionIndicator: false,
    navigationHelpButton: false,
    baseLayerPicker: false,

    // Terrain
    terrain: Cesium.Terrain.fromWorldTerrain(),

    // Rendering options
    msaaSamples: 4,
    useBrowserRecommendedResolution: true,
    orderIndependentTranslucency: true,
    shadows: false,
    shouldAnimate: true,
  });

  // Enable atmosphere and lighting
  viewer.scene.globe.enableLighting = true;
  viewer.scene.globe.showGroundAtmosphere = true;
  viewer.scene.skyAtmosphere.show = true;

  // Set up atmosphere glow
  viewer.scene.skyAtmosphere.brightnessShift = 0.0;
  viewer.scene.skyAtmosphere.hueShift = 0.0;
  viewer.scene.skyAtmosphere.saturationShift = -0.1;

  // Enable fog for depth cue at distance
  viewer.scene.fog.enabled = true;
  viewer.scene.fog.density = 2.0e-4;

  // Globe appearance
  viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#0a0a1a');
  viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#000008');

  // Try loading Google Photorealistic 3D Tiles
  try {
    const tileset = await Cesium.createGooglePhotorealistic3DTileset();
    viewer.scene.primitives.add(tileset);
    console.log('[Globe] Google Photorealistic 3D Tiles loaded');
  } catch (err) {
    console.warn('[Globe] Could not load Google 3D Tiles (API key may be needed):', err.message);
    // Fall back to default imagery
    console.log('[Globe] Using default globe imagery');
  }

  // Camera settings
  viewer.scene.screenSpaceCameraController.minimumZoomDistance = 50;
  viewer.scene.screenSpaceCameraController.maximumZoomDistance = 50000000;
  viewer.scene.screenSpaceCameraController.enableTilt = true;
  viewer.scene.screenSpaceCameraController.enableLook = true;

  // Set initial camera position — overview of Earth
  viewer.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(-97.75, 30.25, 8000000),
    orientation: {
      heading: 0.0,
      pitch: Cesium.Math.toRadians(-90),
      roll: 0.0,
    },
  });

  // Fly to a nice initial view (Austin, TX — CCTV demo city)
  setTimeout(() => {
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(-97.7431, 30.2672, 50000),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-45),
        roll: 0.0,
      },
      duration: 4.0,
    });
  }, 2000);

  // Performance: request render only when needed
  viewer.scene.requestRenderMode = false; // Keep continuous for live data
  viewer.scene.maximumRenderTimeChange = Infinity;

  // Day/night terminator - lighting is already handled by enableLighting
  // The globe will show day/night based on current time automatically

  console.log('[Globe] Viewer initialized');
  return viewer;
}
