// Haptics + Kinesthetic Visual Feedback Manager (Android Vibration API + iOS Safari switch fallback + Camera/Vignette Punch)
export class HapticsEngine {
  constructor() {
    this.enabled = true;
    this.onVisualPulse = null; // ({ shake, hitStop, color, intensity, fovKick }) => void
    this.iosSwitchLabel = null;
    this._setupIosSwitchFallback();
  }

  _setupIosSwitchFallback() {
    // Hidden iOS Safari 17.4+ switch control that emits subtle system Taptic pulse on label click inside user gestures
    if (typeof document === 'undefined') return;
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;pointer-events:none;';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = '__lankesh_haptic_switch';
    input.setAttribute('switch', '');
    const label = document.createElement('label');
    label.htmlFor = input.id;
    wrapper.appendChild(input);
    wrapper.appendChild(label);
    document.body.appendChild(wrapper);
    this.iosSwitchLabel = label;
  }

  _vibrate(pattern) {
    if (!this.enabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
        return;
      } catch {
        // ignore
      }
    }
    // Deferred subtle iOS Taptic trigger so it never steals pointerup from active touch buttons!
    if (this.iosSwitchLabel && /iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      requestAnimationFrame(() => {
        try {
          this.iosSwitchLabel.click();
        } catch {
          // ignore
        }
      });
    }
  }

  _emitVisual(opts) {
    if (this.onVisualPulse) this.onVisualPulse(opts);
  }

  step() {
    this._vibrate(8);
  }

  jump() {
    this._vibrate(14);
    this._emitVisual({ shake: 0.04, fovKick: 2.0 });
  }

  land(strength = 0.6) {
    this._vibrate(Math.round(18 + strength * 22));
    this._emitVisual({ shake: 0.14 * strength });
  }

  dash() {
    this._vibrate([16, 18, 22]);
    this._emitVisual({ shake: 0.12, fovKick: 6.5, color: 'gold', intensity: 0.28 });
  }

  slash(comboStep = 0) {
    this._vibrate(comboStep === 2 ? [18, 12, 34] : 16);
    this._emitVisual({ shake: 0.09 + comboStep * 0.04 });
  }

  hit(heavy = false) {
    this._vibrate(heavy ? [35, 20, 65] : [22, 14, 30]);
    this._emitVisual({
      shake: heavy ? 0.42 : 0.22,
      hitStop: heavy ? 0.065 : 0.032,
      color: 'ember',
      intensity: heavy ? 0.55 : 0.3,
      fovKick: heavy ? -4.5 : -1.5
    });
  }

  shatter() {
    this._vibrate([45, 22, 35, 18, 70]);
    this._emitVisual({
      shake: 0.55,
      hitStop: 0.07,
      color: 'gold',
      intensity: 0.65,
      fovKick: 5.0
    });
  }

  dashananSurge() {
    this._vibrate([30, 25, 45, 20, 80, 25, 55]);
    this._emitVisual({
      shake: 0.48,
      hitStop: 0.05,
      color: 'gold',
      intensity: 0.72,
      fovKick: 8.0
    });
  }

  damage() {
    this._vibrate([65, 30, 85]);
    this._emitVisual({
      shake: 0.58,
      hitStop: 0.06,
      color: 'crimson',
      intensity: 0.85
    });
  }

  lore() {
    this._vibrate([15, 25, 25]);
    this._emitVisual({ color: 'gold', intensity: 0.35 });
  }

  takeoff() {
    this._vibrate([25, 20, 45, 20, 75]);
    this._emitVisual({ shake: 0.38, color: 'gold', intensity: 0.6, fovKick: 10 });
  }

  suryaBolt() {
    this._vibrate(14);
    this._emitVisual({ shake: 0.08, fovKick: 1.5 });
  }

  skyRing() {
    this._vibrate([14, 16, 24]);
    this._emitVisual({ color: 'gold', intensity: 0.42, fovKick: 7.5 });
  }
}
