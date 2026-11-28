// Unified Mobile Touch (Ergonomic Floating Thumbstick + Swipe Camera + Dual-Mode Action Orbs) & Desktop Controller
export class InputController {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.cb = callbacks; // { onPrimary, onJumpOrUp, onDashOrBoost, onSurgeOrDown, onAnyInteract }

    this.moveX = 0;
    this.moveY = 0;
    this.camDeltaYaw = 0;
    this.camDeltaPitch = 0;
    this.zoomDelta = 0;
    this.activeTouches = new Map();
    this.lastPinchDist = null;

    // Flight hold states (Climb / Dive / Boost accelerator)
    this.climbHeld = false;
    this.diveHeld = false;
    this.fireHeld = false;
    this.boostHeld = false;
    this.walkToggle = false;

    this.keys = new Set();

    this.joyPointerId = null;
    this.joyOrigin = { x: 0, y: 0 };
    this.joyMaxRadius = 60;
    this.camPointerId = null;
    this.camLast = { x: 0, y: 0 };
    this.mouseDragging = false;

    this.joyBaseEl = document.getElementById('joy-base');
    this.joyKnobEl = document.getElementById('joy-knob');

    this._bindKeyboard();
    this._bindPointerCameraAndJoystick();
    this._bindTouchButtons();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.cb.onAnyInteract?.();
      const k = e.code;
      this.keys.add(k);

      if (k === 'Space') {
        e.preventDefault();
        this.climbHeld = true;
        this.cb.onJump?.();
      } else if (k === 'KeyJ') {
        this.fireHeld = true;
        this.cb.onPrimary?.();
      } else if (k === 'ShiftLeft' || k === 'ShiftRight' || k === 'KeyK') {
        this.boostHeld = true;
        this.cb.onDash?.();
      } else if (k === 'KeyQ' || k === 'KeyE') {
        this.cb.onSurge?.();
      } else if (k === 'KeyF') {
        this.cb.onToggleMonara?.();
      } else if (k === 'Escape' || k === 'KeyP') {
        this.cb.onTogglePause?.();
      } else if (k === 'KeyR') {
        this.walkToggle = !this.walkToggle;
      } else if (k === 'KeyC' || k === 'ControlLeft') {
        this.diveHeld = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      const k = e.code;
      this.keys.delete(k);
      if (k === 'Space') this.climbHeld = false;
      if (k === 'KeyJ') this.fireHeld = false;
      if (k === 'ShiftLeft' || k === 'ShiftRight' || k === 'KeyK') this.boostHeld = false;
      if (k === 'KeyC' || k === 'ControlLeft') this.diveHeld = false;
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.climbHeld = false;
      this.diveHeld = false;
      this.fireHeld = false;
      this._resetJoystick();
    });
  }

  _bindPointerCameraAndJoystick() {
    const touchZone = document.getElementById('touch-surface');

    touchZone.addEventListener(
      'pointerdown',
      (e) => {
        if (e.target.closest('.hud-interactive')) return;
        this.cb.onAnyInteract?.();

        const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
        if (isTouch) {
          this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
          // Two-finger pinch on right/open screen -> smooth Zoom In / Zoom Out!
          if (this.activeTouches.size === 2 && this.joyPointerId === null) {
            const pts = Array.from(this.activeTouches.values());
            this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            this.camPointerId = null;
            return;
          }
          // Left 48% of screen -> Comfortable Floating Virtual Thumbstick
          if (e.clientX < window.innerWidth * 0.48 && this.joyPointerId === null) {
            this.joyPointerId = e.pointerId;
            this.joyOrigin.x = e.clientX;
            this.joyOrigin.y = e.clientY;
            if (this.joyBaseEl) {
              const half = (this.joyBaseEl.getBoundingClientRect().width || 102) / 2;
              this.joyMaxRadius = Math.max(36, half * 0.92);
              this.joyBaseEl.style.left = `${e.clientX}px`;
              this.joyBaseEl.style.top = `${e.clientY}px`;
              this.joyBaseEl.style.marginLeft = `${-half}px`;
              this.joyBaseEl.style.marginTop = `${-half}px`;
              this.joyBaseEl.classList.add('active');
            }
            touchZone.setPointerCapture(e.pointerId);
          } else if (this.camPointerId === null) {
            this.camPointerId = e.pointerId;
            this.camLast.x = e.clientX;
            this.camLast.y = e.clientY;
            touchZone.setPointerCapture(e.pointerId);
          }
        } else {
          if (e.button === 2) {
            this.cb.onSurge?.();
            return;
          }
          if (e.button === 0) {
            this.camPointerId = e.pointerId;
            this.camLast.x = e.clientX;
            this.camLast.y = e.clientY;
            this.mouseDownPos = { x: e.clientX, y: e.clientY };
            this.mouseDragging = false;
            touchZone.setPointerCapture(e.pointerId);
          }
        }
      },
      { passive: false }
    );

    touchZone.addEventListener(
      'pointermove',
      (e) => {
        if (this.activeTouches.has(e.pointerId)) {
          this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (this.activeTouches.size === 2 && this.joyPointerId === null) {
            const pts = Array.from(this.activeTouches.values());
            const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            if (this.lastPinchDist !== null) {
              this.zoomDelta -= (dist - this.lastPinchDist) * 0.032;
            }
            this.lastPinchDist = dist;
            return;
          }
        }
        if (e.pointerId === this.joyPointerId) {
          const dx = e.clientX - this.joyOrigin.x;
          const dy = e.clientY - this.joyOrigin.y;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(dist, this.joyMaxRadius);
          const ang = Math.atan2(dy, dx);
          const dead = e.pointerType === 'touch' || e.pointerType === 'pen' ? 10 : 5;
          const nx = dist > dead ? (Math.cos(ang) * clamped) / this.joyMaxRadius : 0;
          const ny = dist > dead ? (Math.sin(ang) * clamped) / this.joyMaxRadius : 0;

          this.moveX = nx;
          this.moveY = -ny;

          if (this.joyBaseEl) {
            this.joyBaseEl.classList.toggle('running', clamped / this.joyMaxRadius > 0.58);
          }
          if (this.joyKnobEl) {
            this.joyKnobEl.style.transform = `translate(${nx * this.joyMaxRadius}px, ${ny * this.joyMaxRadius}px)`;
          }
        } else if (e.pointerId === this.camPointerId) {
          const dx = e.clientX - this.camLast.x;
          const dy = e.clientY - this.camLast.y;
          this.camLast.x = e.clientX;
          this.camLast.y = e.clientY;

          if (e.pointerType === 'mouse' && this.mouseDownPos) {
            if (Math.hypot(e.clientX - this.mouseDownPos.x, e.clientY - this.mouseDownPos.y) > 6) {
              this.mouseDragging = true;
            }
          }
          const sens = e.pointerType === 'touch' ? 0.0052 : 0.005;
          this.camDeltaYaw -= dx * sens;
          this.camDeltaPitch += dy * sens;
        }
      },
      { passive: false }
    );

    const endPointer = (e) => {
      this.activeTouches.delete(e.pointerId);
      if (this.activeTouches.size < 2) this.lastPinchDist = null;
      if (e.pointerId === this.joyPointerId) {
        this._resetJoystick();
      } else if (e.pointerId === this.camPointerId) {
        if (e.pointerType === 'mouse' && !this.mouseDragging && e.button === 0) {
          this.cb.onPrimary?.();
        }
        this.camPointerId = null;
        this.mouseDragging = false;
      }
    };

    touchZone.addEventListener('pointerup', endPointer);
    touchZone.addEventListener('pointercancel', endPointer);
    touchZone.addEventListener('contextmenu', (e) => e.preventDefault());
    // Desktop Mouse Wheel / Trackpad Pinch Zoom!
    window.addEventListener(
      'wheel',
      (e) => {
        if (e.target.closest?.('.overlay-modal, .coach-card, .npc-chat-card, .tour-dock')) return;
        e.preventDefault();
        this.zoomDelta += e.deltaY * 0.012;
      },
      { passive: false }
    );
  }

  _resetJoystick() {
    this.joyPointerId = null;
    this.moveX = 0;
    this.moveY = 0;
    if (this.joyBaseEl) {
      this.joyBaseEl.classList.remove('active', 'running');
      this.joyBaseEl.style.left = '';
      this.joyBaseEl.style.top = '';
      this.joyBaseEl.style.marginLeft = '';
      this.joyBaseEl.style.marginTop = '';
    }
    if (this.joyKnobEl) this.joyKnobEl.style.transform = 'translate(0px, 0px)';
  }

  _bindTouchButtons() {
    const bindHoldBtn = (id, onDown, onUp) => {
      const el = document.getElementById(id);
      if (!el) return;
      let heldId = null;
      const release = (e) => {
        if (heldId === null) return;
        if (e && e.pointerId !== undefined && e.pointerId !== heldId) return;
        heldId = null;
        el.classList.remove('pressed');
        onUp?.();
      };
      el.addEventListener(
        'pointerdown',
        (e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          e.preventDefault();
          e.stopPropagation();
          this.cb.onAnyInteract?.();
          heldId = e.pointerId;
          el.classList.add('pressed');
          try {
            el.setPointerCapture(e.pointerId);
          } catch {
            /* pointer already gone */
          }
          onDown?.();
        },
        { passive: false }
      );
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
    };

    // Primary: Strike (on foot) / Fire Surya Bolt (flying)
    bindHoldBtn(
      'btn-primary',
      () => {
        this.fireHeld = true;
        this.cb.onPrimary?.();
      },
      () => {
        this.fireHeld = false;
      }
    );

    // Jump (on foot) / Climb Up (flying)
    bindHoldBtn(
      'btn-jump',
      () => {
        this.climbHeld = true;
        this.cb.onJump?.();
      },
      () => {
        this.climbHeld = false;
      }
    );

    // Dash (on foot) / Hold-to-Accelerate Boost (flying)
    bindHoldBtn(
      'btn-dash',
      () => {
        this.boostHeld = true;
        this.cb.onDash?.();
      },
      () => {
        this.boostHeld = false;
      }
    );

    // Surge (on foot) / Dive Down (flying)
    bindHoldBtn(
      'btn-surge',
      () => {
        this.diveHeld = true;
        this.cb.onSurge?.();
      },
      () => {
        this.diveHeld = false;
      }
    );
  }

  releaseHeldButtons() {
    this.climbHeld = false;
    this.diveHeld = false;
    this.fireHeld = false;
    this.boostHeld = false;
    this.walkToggle = false;
    document.querySelectorAll('.action-orb.pressed').forEach((el) => el.classList.remove('pressed'));
  }

  getMoveInput() {
    let x = this.moveX;
    let y = this.moveY;
    let kx = 0;
    let ky = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky -= 1;

    if (kx !== 0 || ky !== 0) {
      const kLen = Math.hypot(kx, ky);
      const scale = this.walkToggle || this.keys.has('AltLeft') ? 0.45 : 1.0;
      x = (kx / kLen) * scale;
      y = (ky / kLen) * scale;
    }

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  getClimbBias() {
    return (this.climbHeld ? 1 : 0) - (this.diveHeld ? 1 : 0);
  }

  consumeCameraDelta() {
    const out = { yaw: this.camDeltaYaw, pitch: this.camDeltaPitch, zoom: this.zoomDelta };
    this.camDeltaYaw = 0;
    this.camDeltaPitch = 0;
    this.zoomDelta = 0;
    return out;
  }
}
