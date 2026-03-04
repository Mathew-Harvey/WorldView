/**
 * WorldView — Satellite Orbital Tracking Layer
 * Fetches TLE data from CelesTrak, propagates orbits with satellite.js (SGP4),
 * and renders satellites with orbital arcs on the globe.
 */

import * as Cesium from 'cesium';
import * as satellite from 'satellite.js';

const CELESTRAK_URL = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle';
const UPDATE_INTERVAL = 30000; // Update positions every 30s
const MAX_SATELLITES = 200;

// Notable satellite groups for highlighting
const NOTABLE_SATS = {
  'ISS (ZARYA)': { color: '#FFD700', group: 'ISS' },
  'ISS': { color: '#FFD700', group: 'ISS' },
  'STARLINK': { color: '#88AAFF', group: 'Starlink' },
  'GOES': { color: '#44FF88', group: 'Weather' },
  'NOAA': { color: '#44FF88', group: 'Weather' },
  'NROL': { color: '#FF4444', group: 'Reconnaissance' },
  'USA': { color: '#FF8844', group: 'Military' },
  'COSMOS': { color: '#FF6666', group: 'Military' },
  'GAOFEN': { color: '#FF6666', group: 'Reconnaissance' },
};

export class SatelliteLayer {
  constructor(viewer) {
    this.viewer = viewer;
    this.dataSource = new Cesium.CustomDataSource('satellites');
    this.viewer.dataSources.add(this.dataSource);
    this.orbitPrimitives = new Cesium.PrimitiveCollection();
    this.viewer.scene.primitives.add(this.orbitPrimitives);
    this.satellites = []; // Array of { name, satrec, tle1, tle2 }
    this.updateTimer = null;
    this.visible = true;
    this.objectCount = 0;
    this.showOrbits = true;
  }

  async start() {
    await this.fetchTLEData();
    this.updatePositions();
    this.updateTimer = setInterval(() => this.updatePositions(), UPDATE_INTERVAL);
    this.updateStatus('active');
    console.log('[Satellites] Layer started');
  }

  stop() {
    if (this.updateTimer) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
    }
    this.updateStatus('');
  }

  show() {
    this.visible = true;
    this.dataSource.show = true;
    this.orbitPrimitives.show = true;
    if (!this.updateTimer && this.satellites.length > 0) {
      this.updateTimer = setInterval(() => this.updatePositions(), UPDATE_INTERVAL);
    }
  }

  hide() {
    this.visible = false;
    this.dataSource.show = false;
    this.orbitPrimitives.show = false;
    if (this.updateTimer) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
    }
  }

  getObjectCount() {
    return this.objectCount;
  }

  async fetchTLEData() {
    try {
      const response = await fetch(CELESTRAK_URL);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      this.parseTLE(text);
      this.updateStatus('active');
    } catch (err) {
      console.warn('[Satellites] TLE fetch error:', err.message);
      this.updateStatus('warning');
      // Generate simulated satellite data
      this.generateSimulatedData();
    }
  }

  parseTLE(text) {
    const lines = text.trim().split('\n').map(l => l.trim());
    this.satellites = [];

    for (let i = 0; i < lines.length - 2 && this.satellites.length < MAX_SATELLITES; i += 3) {
      const name = lines[i];
      const tle1 = lines[i + 1];
      const tle2 = lines[i + 2];

      if (tle1 && tle2 && tle1.startsWith('1 ') && tle2.startsWith('2 ')) {
        try {
          const satrec = satellite.twoline2satrec(tle1, tle2);
          this.satellites.push({ name, satrec, tle1, tle2 });
        } catch (e) {
          // Skip invalid TLEs
        }
      }
    }

    this.objectCount = this.satellites.length;
    console.log(`[Satellites] Parsed ${this.satellites.length} satellites`);
  }

  generateSimulatedData() {
    // Generate simulated satellite data when CelesTrak is unavailable
    this.satellites = [];

    const names = [
      'ISS (ZARYA)', 'STARLINK-1007', 'STARLINK-1008', 'STARLINK-2145',
      'GOES 16', 'GOES 17', 'NOAA 15', 'NOAA 18', 'NOAA 19',
      'NROL-82', 'USA 314', 'USA 326',
      'COSMOS 2558', 'LANDSAT 9', 'TERRA', 'AQUA',
      'SENTINEL-2A', 'SENTINEL-2B', 'WORLDVIEW-3',
      'HUBBLE SPACE TELESCOPE',
    ];

    // Create fake but plausible orbital positions
    for (let i = 0; i < 150; i++) {
      const name = i < names.length ? names[i] : `SAT-${1000 + i}`;
      const inclination = 20 + Math.random() * 80; // 20-100 degrees
      const altitude = 300 + Math.random() * 35500; // 300-35800 km (LEO to GEO)
      const raan = Math.random() * 360;
      const meanAnomaly = Math.random() * 360;

      this.satellites.push({
        name,
        satrec: null,
        simulated: true,
        inclination,
        altitude,
        raan,
        meanAnomaly,
        period: 2 * Math.PI * Math.sqrt(Math.pow((6371 + altitude), 3) / 398600.4418), // seconds
      });
    }

    this.objectCount = this.satellites.length;
    console.log(`[Satellites] Generated ${this.satellites.length} simulated satellites`);
  }

  updatePositions() {
    if (!this.visible) return;

    this.dataSource.entities.removeAll();
    this.orbitPrimitives.removeAll();

    const now = new Date();

    for (const sat of this.satellites) {
      let lat, lon, alt;

      if (sat.simulated) {
        // Simple circular orbit simulation
        const elapsed = now.getTime() / 1000;
        const angle = ((elapsed / sat.period) * 360 + sat.meanAnomaly) % 360;
        const angleRad = angle * Math.PI / 180;
        const raanRad = sat.raan * Math.PI / 180;
        const incRad = sat.inclination * Math.PI / 180;

        lat = Math.asin(Math.sin(incRad) * Math.sin(angleRad)) * 180 / Math.PI;
        lon = (Math.atan2(
          Math.cos(incRad) * Math.sin(angleRad),
          Math.cos(angleRad)
        ) * 180 / Math.PI + sat.raan - (elapsed / 86400) * 360) % 360;
        if (lon > 180) lon -= 360;
        if (lon < -180) lon += 360;
        alt = sat.altitude * 1000; // Convert km to m
      } else {
        // SGP4 propagation
        const posVel = satellite.propagate(sat.satrec, now);
        if (!posVel.position) continue;

        const gmst = satellite.gstime(now);
        const geo = satellite.eciToGeodetic(posVel.position, gmst);

        lat = satellite.degreesLat(geo.latitude);
        lon = satellite.degreesLong(geo.longitude);
        alt = geo.height * 1000; // km to m
      }

      if (isNaN(lat) || isNaN(lon) || isNaN(alt)) continue;

      const satInfo = this.getSatelliteInfo(sat.name);
      const color = Cesium.Color.fromCssColorString(satInfo.color);

      // Create satellite entity
      const entity = this.dataSource.entities.add({
        position: Cesium.Cartesian3.fromDegrees(lon, lat, alt),
        point: {
          pixelSize: satInfo.group === 'ISS' ? 8 : 3,
          color: color,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 1,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: new Cesium.NearFarScalar(1e5, 1.5, 5e7, 0.4),
        },
        label: {
          text: sat.name,
          font: '9px JetBrains Mono',
          fillColor: color,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(10, -4),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: new Cesium.NearFarScalar(1e5, 1.0, 2e7, 0.0),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1e7),
        },
      });

      // Store metadata
      const velocity = sat.simulated
        ? Math.sqrt(398600.4418 / (6371 + sat.altitude)) // km/s
        : 7.5; // approximate for LEO
      const period = sat.simulated
        ? sat.period / 60 // minutes
        : 90; // approximate

      entity._worldviewData = {
        type: 'satellite',
        name: sat.name,
        group: satInfo.group,
        altitude: alt / 1000, // km
        velocity: velocity,
        inclination: sat.simulated ? sat.inclination : 0,
        period: period,
        lat,
        lon,
        noradId: sat.tle1 ? sat.tle1.substring(2, 7).trim() : 'SIM',
      };

      // Draw orbital arc (simplified: show a partial great circle)
      if (this.showOrbits) {
        this.drawOrbitArc(sat, now, color, alt);
      }
    }
  }

  drawOrbitArc(sat, now, color, currentAlt) {
    // Draw predicted orbit for next 90 minutes
    const positions = [];
    const steps = 60;
    const timeStep = 90 * 60 / steps; // 90 minutes divided into steps

    for (let i = 0; i <= steps; i++) {
      const futureTime = new Date(now.getTime() + i * timeStep * 1000);
      let lat, lon, alt;

      if (sat.simulated) {
        const elapsed = futureTime.getTime() / 1000;
        const angle = ((elapsed / sat.period) * 360 + sat.meanAnomaly) % 360;
        const angleRad = angle * Math.PI / 180;
        const incRad = sat.inclination * Math.PI / 180;

        lat = Math.asin(Math.sin(incRad) * Math.sin(angleRad)) * 180 / Math.PI;
        lon = (Math.atan2(
          Math.cos(incRad) * Math.sin(angleRad),
          Math.cos(angleRad)
        ) * 180 / Math.PI + sat.raan - (elapsed / 86400) * 360) % 360;
        if (lon > 180) lon -= 360;
        if (lon < -180) lon += 360;
        alt = sat.altitude * 1000;
      } else {
        const posVel = satellite.propagate(sat.satrec, futureTime);
        if (!posVel.position) continue;
        const gmst = satellite.gstime(futureTime);
        const geo = satellite.eciToGeodetic(posVel.position, gmst);
        lat = satellite.degreesLat(geo.latitude);
        lon = satellite.degreesLong(geo.longitude);
        alt = geo.height * 1000;
      }

      if (!isNaN(lat) && !isNaN(lon) && !isNaN(alt)) {
        positions.push(Cesium.Cartesian3.fromDegrees(lon, lat, alt));
      }
    }

    if (positions.length > 2) {
      const fadeColor = color.withAlpha(0.2);
      this.orbitPrimitives.add(new Cesium.Primitive({
        geometryInstances: new Cesium.GeometryInstance({
          geometry: new Cesium.PolylineGeometry({
            positions: positions,
            width: 1.0,
          }),
          attributes: {
            color: Cesium.ColorGeometryInstanceAttribute.fromColor(fadeColor),
          },
        }),
        appearance: new Cesium.PolylineColorAppearance(),
      }));
    }
  }

  getSatelliteInfo(name) {
    const upper = name.toUpperCase();
    for (const [prefix, info] of Object.entries(NOTABLE_SATS)) {
      if (upper.includes(prefix)) {
        return info;
      }
    }
    return { color: '#88AACC', group: 'Other' };
  }

  updateStatus(status) {
    const el = document.getElementById('status-satellites');
    if (el) {
      el.className = 'layer-status';
      if (status) el.classList.add(status);
    }
  }

  // God mode: show all orbital arcs
  showAllOrbits() {
    this.showOrbits = true;
    this.updatePositions();
  }

  hideAllOrbits() {
    this.showOrbits = false;
    this.orbitPrimitives.removeAll();
  }

  // Get satellites currently overhead (within 30 degrees of zenith)
  getOverheadSatellites(cameraLat, cameraLon) {
    return this.satellites.filter(sat => {
      const data = sat._lastPosition;
      if (!data) return false;
      const dist = Math.sqrt(Math.pow(data.lat - cameraLat, 2) + Math.pow(data.lon - cameraLon, 2));
      return dist < 30;
    });
  }
}
