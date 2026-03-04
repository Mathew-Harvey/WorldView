/**
 * WorldView — UI Controls
 * Manages the control panel: shader mode selection, data layer toggles,
 * search/fly-to, and God Mode button.
 */

export class Controls {
  constructor(app) {
    this.app = app;
    this.panelCollapsed = false;

    this.setupShaderButtons();
    this.setupFlirSubmodes();
    this.setupLayerToggles();
    this.setupGodModeButton();
    this.setupSearch();
    this.setupPanelToggle();

    console.log('[Controls] UI initialized');
  }

  setupShaderButtons() {
    const buttons = document.querySelectorAll('.shader-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        this.setShaderMode(mode);
      });
    });
  }

  setShaderMode(mode) {
    // Update button states
    document.querySelectorAll('.shader-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    // Show/hide FLIR submodes
    const flirSubmodes = document.getElementById('flir-submodes');
    if (flirSubmodes) {
      if (mode === 'flir') {
        flirSubmodes.classList.remove('hidden');
      } else {
        flirSubmodes.classList.add('hidden');
      }
    }

    // Apply shader mode
    this.app.setShaderMode(mode);
  }

  setupFlirSubmodes() {
    const buttons = document.querySelectorAll('.flir-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const submode = btn.dataset.submode;
        document.querySelectorAll('.flir-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (this.app.shaderPipeline) {
          this.app.shaderPipeline.setFlirSubmode(submode);
        }
      });
    });
  }

  setupLayerToggles() {
    const layers = ['aircraft', 'satellites', 'vehicles', 'cctv'];
    for (const name of layers) {
      const checkbox = document.getElementById(`layer-${name}`);
      if (checkbox) {
        checkbox.addEventListener('change', () => {
          this.app.toggleLayer(name, checkbox.checked);
        });
      }
    }
  }

  setupGodModeButton() {
    const btn = document.getElementById('god-mode-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        this.app.toggleGodMode();
        this.updateGodModeButton(this.app.isGodMode);
      });
    }
  }

  updateGodModeButton(active) {
    const btn = document.getElementById('god-mode-btn');
    if (btn) {
      btn.classList.toggle('active', active);
    }
  }

  setupSearch() {
    const input = document.getElementById('search-input');
    const btn = document.getElementById('search-btn');

    const doSearch = () => {
      const query = input.value.trim();
      if (query) {
        this.app.flyTo(query);
        input.value = '';
        input.blur();
      }
    };

    if (btn) {
      btn.addEventListener('click', doSearch);
    }

    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          doSearch();
        }
      });
    }
  }

  setupPanelToggle() {
    const btn = document.getElementById('panel-toggle');
    if (btn) {
      btn.addEventListener('click', () => this.togglePanel());
    }
  }

  togglePanel() {
    const panel = document.getElementById('control-panel');
    if (panel) {
      this.panelCollapsed = !this.panelCollapsed;
      panel.classList.toggle('collapsed', this.panelCollapsed);
    }
  }
}
