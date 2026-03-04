/**
 * WorldView — Info Panel
 * Context-sensitive panel showing details for selected objects
 * (aircraft, satellites, CCTV cameras, vehicles).
 */

export class InfoPanel {
  constructor() {
    this.panel = document.getElementById('info-panel');
    this.titleEl = document.getElementById('info-title');
    this.bodyEl = document.getElementById('info-body');
    this.closeBtn = document.getElementById('info-close');

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.hide());
    }

    console.log('[InfoPanel] Initialized');
  }

  show(data) {
    if (!this.panel || !data) return;

    this.panel.classList.remove('hidden');

    switch (data.type) {
      case 'aircraft':
        this.showAircraft(data);
        break;
      case 'satellite':
        this.showSatellite(data);
        break;
      case 'cctv':
        this.showCCTV(data);
        break;
      case 'vehicle':
        this.showVehicle(data);
        break;
      default:
        this.showGeneric(data);
    }
  }

  hide() {
    if (this.panel) {
      this.panel.classList.add('hidden');
    }
  }

  showAircraft(data) {
    this.titleEl.textContent = 'AIRCRAFT';
    const altFt = Math.round(data.altitude * 3.281);
    const speedKts = Math.round(data.velocity * 1.944);
    const vRateFpm = Math.round(data.verticalRate * 196.85);

    this.bodyEl.innerHTML = `
      ${this.row('Callsign', data.callsign, data.isMilitary ? 'danger' : 'highlight')}
      ${this.row('ICAO24', data.icao24)}
      ${this.row('Country', data.originCountry)}
      ${this.row('Type', data.isMilitary ? '<span style="color:#FF4444">MILITARY</span>' : 'CIVILIAN')}
      ${this.row('Altitude', `${altFt.toLocaleString()} ft`)}
      ${this.row('Speed', `${speedKts} kts`)}
      ${this.row('Heading', `${data.heading.toFixed(1)}°`)}
      ${this.row('V/Rate', `${vRateFpm > 0 ? '+' : ''}${vRateFpm} fpm`)}
      ${this.row('Position', `${data.lat.toFixed(4)}°, ${data.lon.toFixed(4)}°`)}
    `;
  }

  showSatellite(data) {
    this.titleEl.textContent = 'SATELLITE';
    this.bodyEl.innerHTML = `
      ${this.row('Name', data.name, 'highlight')}
      ${this.row('NORAD ID', data.noradId)}
      ${this.row('Group', data.group)}
      ${this.row('Altitude', `${data.altitude.toFixed(1)} km`)}
      ${this.row('Velocity', `${data.velocity.toFixed(2)} km/s`)}
      ${this.row('Inclination', `${data.inclination.toFixed(1)}°`)}
      ${this.row('Period', `${data.period.toFixed(1)} min`)}
      ${this.row('Position', `${data.lat.toFixed(4)}°, ${data.lon.toFixed(4)}°`)}
    `;
  }

  showCCTV(data) {
    this.titleEl.textContent = 'CCTV CAMERA';
    this.bodyEl.innerHTML = `
      ${this.row('Name', data.name, 'highlight')}
      ${this.row('Position', `${data.lat.toFixed(4)}°, ${data.lon.toFixed(4)}°`)}
      ${this.row('Feed', data.url ? '<span style="color:#22FF66">AVAILABLE</span>' : '<span style="color:#FF3344">NO SIGNAL</span>')}
      <div style="margin-top: 10px; text-align: center;">
        <button id="cctv-view-feed" style="
          background: rgba(0, 240, 255, 0.1);
          border: 1px solid #00F0FF;
          color: #00F0FF;
          padding: 6px 16px;
          font-family: var(--font-mono);
          font-size: 10px;
          letter-spacing: 1px;
          cursor: pointer;
        ">VIEW FEED</button>
      </div>
    `;

    // Attach feed viewer
    const viewBtn = document.getElementById('cctv-view-feed');
    if (viewBtn) {
      viewBtn.addEventListener('click', () => {
        const cctvLayer = window._worldviewApp?.layers?.cctv;
        if (cctvLayer) {
          cctvLayer.openFeed(data);
        }
      });
    }
  }

  showVehicle(data) {
    this.titleEl.textContent = 'VEHICLE DETECTION';
    this.bodyEl.innerHTML = `
      ${this.row('ID', data.id, 'highlight')}
      ${this.row('Type', 'SIMULATED')}
      ${this.row('Road', data.road)}
      ${this.row('Speed', data.speed)}
      ${this.row('Position', `${data.lat.toFixed(4)}°, ${data.lon.toFixed(4)}°`)}
    `;
  }

  showGeneric(data) {
    this.titleEl.textContent = 'OBJECT';
    this.bodyEl.innerHTML = Object.entries(data)
      .filter(([key]) => key !== 'type')
      .map(([key, value]) => this.row(key, String(value)))
      .join('');
  }

  row(label, value, valueClass = '') {
    const cls = valueClass ? ` class="info-value ${valueClass}"` : ' class="info-value"';
    return `
      <div class="info-row">
        <span class="info-label">${label}</span>
        <span${cls}>${value}</span>
      </div>
    `;
  }
}
