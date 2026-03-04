/**
 * WorldView — Vehicle Particle Flow Layer
 * Simulates vehicle traffic flow along road networks using particle systems.
 * Uses predefined road network paths (not live data).
 */

import * as Cesium from 'cesium';

const PARTICLE_COUNT = 500;
const UPDATE_INTERVAL = 50; // 50ms = 20 FPS for smooth particle movement

// Pre-defined road networks for major cities
// Each road is a sequence of [lon, lat] waypoints
const ROAD_NETWORKS = {
  austin: {
    center: [-97.7431, 30.2672],
    roads: [
      // I-35 corridor
      [[-97.7284, 30.2050], [-97.7350, 30.2300], [-97.7380, 30.2500], [-97.7410, 30.2700], [-97.7431, 30.2900], [-97.7480, 30.3100], [-97.7520, 30.3400]],
      // MoPac / Loop 1
      [[-97.7750, 30.2050], [-97.7730, 30.2300], [-97.7700, 30.2500], [-97.7680, 30.2700], [-97.7650, 30.2900], [-97.7620, 30.3100]],
      // US-183
      [[-97.8000, 30.2000], [-97.7800, 30.2200], [-97.7600, 30.2400], [-97.7400, 30.2600], [-97.7200, 30.2800], [-97.7000, 30.3000]],
      // TX-71 / Ben White
      [[-97.8200, 30.2200], [-97.8000, 30.2250], [-97.7800, 30.2280], [-97.7600, 30.2300], [-97.7400, 30.2320], [-97.7200, 30.2340], [-97.7000, 30.2360]],
      // Lamar Blvd
      [[-97.7550, 30.2300], [-97.7540, 30.2500], [-97.7530, 30.2700], [-97.7525, 30.2800], [-97.7520, 30.3000]],
      // Congress Ave
      [[-97.7431, 30.2400], [-97.7431, 30.2500], [-97.7431, 30.2600], [-97.7431, 30.2700], [-97.7431, 30.2800]],
      // Cesar Chavez / 1st St
      [[-97.7700, 30.2630], [-97.7600, 30.2630], [-97.7500, 30.2630], [-97.7400, 30.2630], [-97.7300, 30.2630]],
      // 6th Street
      [[-97.7600, 30.2680], [-97.7500, 30.2680], [-97.7400, 30.2680], [-97.7300, 30.2680]],
      // 290 East
      [[-97.7200, 30.2672], [-97.7000, 30.2700], [-97.6800, 30.2750], [-97.6600, 30.2800], [-97.6400, 30.2850]],
      // 360 Loop
      [[-97.8000, 30.3000], [-97.7950, 30.2800], [-97.7900, 30.2600], [-97.7850, 30.2400], [-97.7800, 30.2200]],
    ],
  },
};

export class VehicleLayer {
  constructor(viewer) {
    this.viewer = viewer;
    this.dataSource = new Cesium.CustomDataSource('vehicles');
    this.viewer.dataSources.add(this.dataSource);
    this.particles = [];
    this.updateTimer = null;
    this.visible = true;
    this.objectCount = 0;
    this.network = ROAD_NETWORKS.austin;
  }

  async start() {
    this.initParticles();
    this.updateTimer = setInterval(() => this.updateParticles(), UPDATE_INTERVAL);
    this.updateStatus('active');
    console.log('[Vehicles] Layer started');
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
    if (!this.updateTimer) {
      this.updateTimer = setInterval(() => this.updateParticles(), UPDATE_INTERVAL);
    }
  }

  hide() {
    this.visible = false;
    this.dataSource.show = false;
    if (this.updateTimer) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
    }
  }

  getObjectCount() {
    return this.objectCount;
  }

  initParticles() {
    this.particles = [];
    const roads = this.network.roads;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const roadIndex = Math.floor(Math.random() * roads.length);
      const road = roads[roadIndex];
      const segmentIndex = Math.floor(Math.random() * (road.length - 1));
      const progress = Math.random();
      const direction = Math.random() > 0.5 ? 1 : -1;
      const speed = 0.002 + Math.random() * 0.006; // Speed along segment (0-1 per update)

      // Determine road type based on index (first few are highways, rest are surface streets)
      const isHighway = roadIndex < 4;

      this.particles.push({
        roadIndex,
        segmentIndex,
        progress,
        direction,
        speed: isHighway ? speed * 1.5 : speed,
        isHighway,
        id: `VEH-${String(i).padStart(4, '0')}`,
      });
    }

    this.objectCount = PARTICLE_COUNT;
    this.renderParticles();
  }

  updateParticles() {
    if (!this.visible) return;

    const roads = this.network.roads;

    for (const p of this.particles) {
      p.progress += p.speed * p.direction;

      // Move to next segment if we've passed the end
      if (p.progress >= 1.0) {
        p.progress = 0;
        p.segmentIndex += 1;
        if (p.segmentIndex >= roads[p.roadIndex].length - 1) {
          // Wrap around or reverse
          if (Math.random() > 0.5) {
            p.segmentIndex = 0;
          } else {
            p.segmentIndex = roads[p.roadIndex].length - 2;
            p.direction = -1;
          }
        }
      } else if (p.progress <= 0) {
        p.progress = 1.0;
        p.segmentIndex -= 1;
        if (p.segmentIndex < 0) {
          if (Math.random() > 0.5) {
            p.segmentIndex = roads[p.roadIndex].length - 2;
          } else {
            p.segmentIndex = 0;
            p.direction = 1;
          }
        }
      }
    }

    this.renderParticles();
  }

  renderParticles() {
    this.dataSource.entities.removeAll();
    const roads = this.network.roads;

    for (const p of this.particles) {
      const road = roads[p.roadIndex];
      if (!road || p.segmentIndex >= road.length - 1) continue;

      const start = road[p.segmentIndex];
      const end = road[p.segmentIndex + 1];

      // Interpolate position
      const lon = start[0] + (end[0] - start[0]) * p.progress;
      const lat = start[1] + (end[1] - start[1]) * p.progress;

      // Add small random offset to simulate lane width
      const offset = (Math.random() - 0.5) * 0.0003;

      const color = p.isHighway
        ? Cesium.Color.fromCssColorString('#FFaa22').withAlpha(0.8)
        : Cesium.Color.fromCssColorString('#FFDD44').withAlpha(0.6);

      const entity = this.dataSource.entities.add({
        position: Cesium.Cartesian3.fromDegrees(lon + offset, lat + offset, 5),
        point: {
          pixelSize: p.isHighway ? 3 : 2,
          color: color,
          outlineWidth: 0,
          heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: new Cesium.NearFarScalar(100, 1.5, 5e5, 0.3),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 5e5),
        },
      });

      entity._worldviewData = {
        type: 'vehicle',
        id: p.id,
        lat,
        lon,
        road: p.isHighway ? 'Highway' : 'Surface Street',
        speed: Math.round(p.speed * 10000) + ' (sim)',
      };
    }
  }

  updateStatus(status) {
    const el = document.getElementById('status-vehicles');
    if (el) {
      el.className = 'layer-status';
      if (status) el.classList.add(status);
    }
  }

  // God mode: return all particle positions for detection overlay
  getDetections() {
    const roads = this.network.roads;
    return this.particles.map(p => {
      const road = roads[p.roadIndex];
      if (!road || p.segmentIndex >= road.length - 1) return null;
      const start = road[p.segmentIndex];
      const end = road[p.segmentIndex + 1];
      const lon = start[0] + (end[0] - start[0]) * p.progress;
      const lat = start[1] + (end[1] - start[1]) * p.progress;
      return { id: p.id, lat, lon };
    }).filter(Boolean);
  }
}
