/**
 * WorldView — Aircraft Tracking Layer
 * Fetches live aircraft data from OpenSky Network and renders
 * aircraft as 3D entities with callsign, altitude, and heading info.
 */

import * as Cesium from 'cesium';

const OPENSKY_API = 'https://opensky-network.org/api/states/all';
const POLL_INTERVAL = 10000; // 10 seconds (OpenSky rate limit)

// Aircraft type classification by callsign prefix patterns
const MILITARY_PREFIXES = [
  'RCH', 'REACH', 'EVAC', 'DUKE', 'TOPCAT', 'NCHO', 'JAKE',
  'VALOR', 'COBRA', 'VIPER', 'HAWK', 'FURY', 'DOOM', 'KNIFE',
  'RRR', 'ISTRY', 'NAF', 'IAM', 'BAF', 'GAF', 'FAF', 'RFR',
  'FORTE', 'LAGR', 'HOMER', 'SNTRY', 'ORDER', 'CASA',
];

export class AircraftLayer {
  constructor(viewer) {
    this.viewer = viewer;
    this.dataSource = new Cesium.CustomDataSource('aircraft');
    this.viewer.dataSources.add(this.dataSource);
    this.pollTimer = null;
    this.aircraftData = [];
    this.visible = true;
    this.objectCount = 0;
  }

  async start() {
    await this.fetchData();
    this.pollTimer = setInterval(() => this.fetchData(), POLL_INTERVAL);
    this.updateStatus('active');
    console.log('[Aircraft] Layer started');
  }

  stop() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.updateStatus('');
  }

  show() {
    this.visible = true;
    this.dataSource.show = true;
    if (!this.pollTimer) this.start();
  }

  hide() {
    this.visible = false;
    this.dataSource.show = false;
    this.stop();
  }

  getObjectCount() {
    return this.objectCount;
  }

  async fetchData() {
    try {
      const response = await fetch(OPENSKY_API);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      if (data.states) {
        this.aircraftData = data.states;
        this.objectCount = data.states.length;
        this.renderAircraft(data.states);
        this.updateStatus('active');
      }
    } catch (err) {
      console.warn('[Aircraft] Fetch error:', err.message);
      this.updateStatus('warning');
      // Generate simulated data on fetch failure
      this.generateSimulatedData();
    }
  }

  generateSimulatedData() {
    // Generate realistic simulated aircraft data when API is unavailable
    const simulated = [];
    const cities = [
      { lat: 40.6413, lon: -73.7781 },  // JFK
      { lat: 33.9425, lon: -118.4081 }, // LAX
      { lat: 51.4700, lon: -0.4543 },   // LHR
      { lat: 25.2532, lon: 55.3657 },   // DXB
      { lat: 35.5494, lon: 139.7798 },  // NRT
      { lat: -33.9461, lon: 151.1772 }, // SYD
      { lat: 30.2672, lon: -97.7431 },  // AUS
      { lat: 48.3538, lon: 11.7861 },   // MUC
      { lat: 1.3644, lon: 103.9915 },   // SIN
      { lat: 49.0097, lon: 2.5479 },    // CDG
    ];

    const callsigns = [
      'UAL123 ', 'DAL456 ', 'AAL789 ', 'BAW101 ', 'DLH202 ',
      'SWA303 ', 'RCH404 ', 'FDX505 ', 'UAE606 ', 'SIA707 ',
      'QFA808 ', 'AFR909 ', 'ACA010 ', 'THY111 ', 'KLM212 ',
      'JAL313 ', 'CPA414 ', 'RYR515 ', 'EZY616 ', 'FORTE10',
    ];

    for (let i = 0; i < 200; i++) {
      const baseCity = cities[Math.floor(Math.random() * cities.length)];
      const lat = baseCity.lat + (Math.random() - 0.5) * 30;
      const lon = baseCity.lon + (Math.random() - 0.5) * 30;
      const alt = 3000 + Math.random() * 12000; // 3000-15000m
      const velocity = 150 + Math.random() * 250; // 150-400 m/s
      const heading = Math.random() * 360;
      const vRate = (Math.random() - 0.5) * 10;
      const callsign = callsigns[i % callsigns.length].trim() + (i < 20 ? '' : String(i));

      simulated.push([
        callsign.substring(0, 6), // icao24
        callsign,                 // callsign
        'US',                     // origin_country
        null,                     // time_position
        null,                     // last_contact
        lon,                      // longitude
        lat,                      // latitude
        alt,                      // baro_altitude
        false,                    // on_ground
        velocity,                 // velocity
        heading,                  // true_track
        vRate,                    // vertical_rate
        null,                     // sensors
        alt,                      // geo_altitude
        null,                     // squawk
        false,                    // spi
        0,                        // position_source
      ]);
    }

    this.aircraftData = simulated;
    this.objectCount = simulated.length;
    this.renderAircraft(simulated);
  }

  renderAircraft(states) {
    this.dataSource.entities.removeAll();

    for (const state of states) {
      const [icao24, callsign, originCountry, , , lon, lat, baroAlt, onGround, velocity, heading, verticalRate] = state;

      // Skip aircraft without position or on ground
      if (lon == null || lat == null || onGround) continue;

      const alt = baroAlt || 10000;
      const cs = (callsign || '').trim();
      const isMilitary = this.isMilitaryCallsign(cs);
      const color = isMilitary
        ? Cesium.Color.fromCssColorString('#FF4444')
        : Cesium.Color.fromCssColorString('#44AAFF');

      const entity = this.dataSource.entities.add({
        position: Cesium.Cartesian3.fromDegrees(lon, lat, alt),
        point: {
          pixelSize: isMilitary ? 6 : 4,
          color: color,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 1,
          heightReference: Cesium.HeightReference.NONE,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: new Cesium.NearFarScalar(1e3, 1.5, 1e7, 0.5),
        },
        label: {
          text: cs || icao24,
          font: '10px JetBrains Mono',
          fillColor: color,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(12, -4),
          heightReference: Cesium.HeightReference.NONE,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: new Cesium.NearFarScalar(1e3, 1.0, 5e6, 0.3),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 2e6),
        },
      });

      // Store data for info panel
      entity._worldviewData = {
        type: 'aircraft',
        callsign: cs || icao24,
        icao24,
        originCountry: originCountry || 'Unknown',
        altitude: alt,
        velocity: velocity || 0,
        heading: heading || 0,
        verticalRate: verticalRate || 0,
        isMilitary,
        lat,
        lon,
      };
    }
  }

  isMilitaryCallsign(callsign) {
    if (!callsign) return false;
    const upper = callsign.toUpperCase();
    return MILITARY_PREFIXES.some(prefix => upper.startsWith(prefix));
  }

  updateStatus(status) {
    const el = document.getElementById('status-aircraft');
    if (el) {
      el.className = 'layer-status';
      if (status) el.classList.add(status);
    }
  }

  // God mode: get military aircraft for highlighting
  getMilitaryAircraft() {
    return this.aircraftData.filter(state => {
      const callsign = (state[1] || '').trim();
      return this.isMilitaryCallsign(callsign);
    });
  }

  // God mode: add persistent labels and heading lines for military aircraft
  showMilitaryOverlay() {
    for (const entity of this.dataSource.entities.values) {
      const data = entity._worldviewData;
      if (data && data.isMilitary) {
        // Make label always visible
        if (entity.label) {
          entity.label.distanceDisplayCondition = undefined;
          entity.label.text = `${data.callsign}\nALT: ${Math.round(data.altitude * 3.281)}ft\nSPD: ${Math.round(data.velocity * 1.944)}kts`;
          entity.label.font = '9px JetBrains Mono';
        }
        // Enlarge point
        if (entity.point) {
          entity.point.pixelSize = 8;
        }
      }
    }
  }

  hideMilitaryOverlay() {
    for (const entity of this.dataSource.entities.values) {
      const data = entity._worldviewData;
      if (data && data.isMilitary) {
        if (entity.label) {
          entity.label.distanceDisplayCondition = new Cesium.DistanceDisplayCondition(0, 2e6);
          entity.label.text = data.callsign;
          entity.label.font = '10px JetBrains Mono';
        }
        if (entity.point) {
          entity.point.pixelSize = 6;
        }
      }
    }
  }
}
