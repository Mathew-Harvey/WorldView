/**
 * WorldView — Targeting Reticle
 * Configurable crosshair overlay with bearing and range readouts.
 */

export class Reticle {
  constructor() {
    this.element = document.getElementById('hud-reticle');
    this.visible = true;
  }

  show() {
    if (this.element) {
      this.element.style.display = '';
      this.visible = true;
    }
  }

  hide() {
    if (this.element) {
      this.element.style.display = 'none';
      this.visible = false;
    }
  }

  toggle() {
    if (this.visible) {
      this.hide();
    } else {
      this.show();
    }
  }

  // Update reticle style for different shader modes
  setMode(mode) {
    if (!this.element) return;

    // Reset classes
    this.element.className = '';

    switch (mode) {
      case 'nightvision':
        this.element.style.setProperty('--reticle-color', '#00FF33');
        break;
      case 'flir':
        this.element.style.setProperty('--reticle-color', '#FFFFFF');
        break;
      case 'crt':
        this.element.style.setProperty('--reticle-color', '#00FF66');
        break;
      case 'anime':
        this.element.style.setProperty('--reticle-color', '#FF6699');
        break;
      default:
        this.element.style.setProperty('--reticle-color', '#00F0FF');
        break;
    }
  }
}
