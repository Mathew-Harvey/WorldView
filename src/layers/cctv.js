/**
 * WorldView — CCTV Camera Layer
 * Displays public traffic cameras on the 3D globe.
 * Primary source: TxDOT (Austin, TX) public camera feeds.
 */

import * as Cesium from 'cesium';

const TXDOT_CCTV_URL = 'https://its.txdot.gov/data/cctv_extended.json';
const FETCH_INTERVAL = 300000; // Refresh camera list every 5 minutes

// Fallback cameras when API is unavailable
const FALLBACK_CAMERAS = [
  { name: 'I-35 @ Riverside Dr', lat: 30.2538, lon: -97.7358, url: null },
  { name: 'I-35 @ MLK Blvd', lat: 30.2770, lon: -97.7340, url: null },
  { name: 'I-35 @ 11th St', lat: 30.2750, lon: -97.7355, url: null },
  { name: 'I-35 @ 51st St', lat: 30.3100, lon: -97.7210, url: null },
  { name: 'US-183 @ Burnet Rd', lat: 30.3640, lon: -97.7270, url: null },
  { name: 'US-183 @ Research Blvd', lat: 30.3950, lon: -97.7140, url: null },
  { name: 'MoPac @ Barton Springs', lat: 30.2610, lon: -97.7720, url: null },
  { name: 'MoPac @ Far West', lat: 30.3570, lon: -97.7520, url: null },
  { name: 'MoPac @ Slaughter Ln', lat: 30.1950, lon: -97.8060, url: null },
  { name: 'TX-71 @ Riverside Dr', lat: 30.2360, lon: -97.7900, url: null },
  { name: 'SH-130 @ US-290', lat: 30.3200, lon: -97.6300, url: null },
  { name: 'Lamar Blvd @ 38th St', lat: 30.3040, lon: -97.7520, url: null },
  { name: 'Congress Ave @ Oltorf', lat: 30.2450, lon: -97.7480, url: null },
  { name: 'Congress Ave @ 6th St', lat: 30.2680, lon: -97.7431, url: null },
  { name: 'SH-45 @ I-35', lat: 30.1600, lon: -97.7930, url: null },
  { name: 'US-290 @ Oak Hill', lat: 30.2400, lon: -97.8500, url: null },
  { name: '360 @ Bee Cave Rd', lat: 30.2970, lon: -97.8100, url: null },
  { name: 'I-35 @ Stassney Ln', lat: 30.2200, lon: -97.7580, url: null },
  { name: 'Airport Blvd @ Koenig', lat: 30.3200, lon: -97.7100, url: null },
  { name: 'Guadalupe @ Dean Keeton', lat: 30.2870, lon: -97.7420, url: null },
];

export class CCTVLayer {
  constructor(viewer) {
    this.viewer = viewer;
    this.dataSource = new Cesium.CustomDataSource('cctv');
    this.viewer.dataSources.add(this.dataSource);
    this.cameras = [];
    this.fetchTimer = null;
    this.visible = true;
    this.objectCount = 0;
    this.activeFeed = null;
  }

  async start() {
    await this.fetchCameras();
    this.fetchTimer = setInterval(() => this.fetchCameras(), FETCH_INTERVAL);
    this.updateStatus('active');
    console.log('[CCTV] Layer started');
  }

  stop() {
    if (this.fetchTimer) {
      clearInterval(this.fetchTimer);
      this.fetchTimer = null;
    }
    this.updateStatus('');
  }

  show() {
    this.visible = true;
    this.dataSource.show = true;
  }

  hide() {
    this.visible = false;
    this.dataSource.show = false;
    this.closeFeed();
  }

  getObjectCount() {
    return this.objectCount;
  }

  async fetchCameras() {
    try {
      const response = await fetch(TXDOT_CCTV_URL);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      // Filter to Austin area cameras
      this.cameras = [];
      const features = data.features || data.cctv_devices || data;

      if (Array.isArray(features)) {
        for (const cam of features) {
          const lat = cam.latitude || cam.lat || (cam.geometry && cam.geometry.coordinates[1]);
          const lon = cam.longitude || cam.lng || cam.lon || (cam.geometry && cam.geometry.coordinates[0]);
          const name = cam.name || cam.description || cam.location || 'Camera';
          const url = cam.url || cam.streamUrl || cam.imageUrl || null;

          if (lat && lon) {
            // Filter to Austin area (rough bounding box)
            if (lat > 30.0 && lat < 30.6 && lon > -98.0 && lon < -97.4) {
              this.cameras.push({ name, lat, lon, url });
            }
          }
        }
      }

      if (this.cameras.length === 0) {
        throw new Error('No Austin cameras found in response');
      }

      this.objectCount = this.cameras.length;
      this.renderCameras();
      this.updateStatus('active');
    } catch (err) {
      console.warn('[CCTV] Fetch error, using fallback data:', err.message);
      this.cameras = FALLBACK_CAMERAS;
      this.objectCount = this.cameras.length;
      this.renderCameras();
      this.updateStatus('warning');
    }
  }

  renderCameras() {
    this.dataSource.entities.removeAll();

    for (let i = 0; i < this.cameras.length; i++) {
      const cam = this.cameras[i];

      const entity = this.dataSource.entities.add({
        position: Cesium.Cartesian3.fromDegrees(cam.lon, cam.lat, 30),
        billboard: {
          image: this.createCameraIcon(),
          width: 16,
          height: 16,
          heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: new Cesium.NearFarScalar(500, 1.5, 2e5, 0.5),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 2e5),
        },
        label: {
          text: cam.name,
          font: '9px JetBrains Mono',
          fillColor: Cesium.Color.fromCssColorString('#FF4444'),
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(14, 0),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: new Cesium.NearFarScalar(500, 1.0, 1e5, 0.0),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 5e4),
        },
      });

      entity._worldviewData = {
        type: 'cctv',
        name: cam.name,
        lat: cam.lat,
        lon: cam.lon,
        url: cam.url,
        index: i,
      };
    }
  }

  createCameraIcon() {
    // Create a simple camera icon as a data URI
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');

    // Outer glow
    ctx.beginPath();
    ctx.arc(16, 16, 12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 50, 50, 0.3)';
    ctx.fill();

    // Inner circle
    ctx.beginPath();
    ctx.arc(16, 16, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#FF3344';
    ctx.fill();

    // Center dot
    ctx.beginPath();
    ctx.arc(16, 16, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    return canvas.toDataURL();
  }

  openFeed(camera) {
    this.closeFeed();

    const popup = document.createElement('div');
    popup.className = 'cctv-popup';
    popup.id = 'cctv-feed-popup';
    popup.style.top = '50%';
    popup.style.left = '50%';
    popup.style.transform = 'translate(-50%, -50%)';

    if (camera.url) {
      popup.innerHTML = `
        <img src="${camera.url}" alt="${camera.name}" onerror="this.src=''; this.alt='Feed unavailable'" />
        <div class="cctv-label">${camera.name}</div>
        <button onclick="this.parentElement.remove()" style="position:absolute;top:4px;right:4px;background:none;border:none;color:#FF3344;font-size:16px;cursor:pointer;">&times;</button>
      `;
    } else {
      // Show placeholder when no feed URL available
      popup.innerHTML = `
        <div style="width:320px;height:240px;background:#111;display:flex;align-items:center;justify-content:center;flex-direction:column;">
          <div style="color:#FF3344;font-size:12px;letter-spacing:2px;">NO FEED SIGNAL</div>
          <div style="color:#666;font-size:10px;margin-top:8px;">${camera.name}</div>
          <div style="color:#444;font-size:9px;margin-top:4px;">${camera.lat.toFixed(4)}, ${camera.lon.toFixed(4)}</div>
        </div>
        <div class="cctv-label">${camera.name}</div>
        <button onclick="this.parentElement.remove()" style="position:absolute;top:4px;right:4px;background:none;border:none;color:#FF3344;font-size:16px;cursor:pointer;">&times;</button>
      `;
    }

    document.body.appendChild(popup);
    this.activeFeed = popup;
  }

  closeFeed() {
    if (this.activeFeed) {
      this.activeFeed.remove();
      this.activeFeed = null;
    }
    const existing = document.getElementById('cctv-feed-popup');
    if (existing) existing.remove();
  }

  updateStatus(status) {
    const el = document.getElementById('status-cctv');
    if (el) {
      el.className = 'layer-status';
      if (status) el.classList.add(status);
    }
  }

  // God mode: show frustum cones from cameras
  showFrustums() {
    for (const entity of this.dataSource.entities.values) {
      const data = entity._worldviewData;
      if (data && data.type === 'cctv') {
        // Add a simple cone/wedge to represent camera FOV
        entity.ellipse = {
          semiMajorAxis: 200,
          semiMinorAxis: 150,
          height: 30,
          material: Cesium.Color.RED.withAlpha(0.08),
          outline: true,
          outlineColor: Cesium.Color.RED.withAlpha(0.3),
          heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
        };
      }
    }
  }

  hideFrustums() {
    for (const entity of this.dataSource.entities.values) {
      entity.ellipse = undefined;
    }
  }

  getCameras() {
    return this.cameras;
  }
}
