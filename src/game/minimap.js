// Handcrafted Cartographic Mini Live Map of Heladiva (Pre-baked island terrain + live 60 FPS overlay!)
const LANDMARK_SHORT = [
  'Sigiriya',
  'Pidurangala',
  'Kandy',
  'Nine Arch',
  'Anuradhapura',
  'Sri Pada',
  'Ravana Cave',
  'Galle',
  'Dambulla',
  'Koneswaram'
];

// World bounds covering all 10 Sri Lankan landmarks (-215..+215 X, -225..+225 Z)
const WORLD_CENTER_X = 0;
const WORLD_CENTER_Z = -6;
const WORLD_RADIUS = 222;

export class HeladivaMiniMap {
  constructor(canvasEl, wrapEl) {
    this.canvas = canvasEl;
    this.wrap = wrapEl;
    this.ctx = canvasEl.getContext('2d');
    this.size = 240; // Internal HiDPI resolution
    this.canvas.width = this.size;
    this.canvas.height = this.size;
    this.expanded = false;
    this._baseCanvas = null;
    this._lastState = null;

    this._bakeBaseTerrain();
    this.ctx.drawImage(this._baseCanvas, 0, 0);
    if (this.wrap) {
      this.wrap.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleExpanded();
      });
    }
  }

  toggleExpanded(force) {
    this.expanded = force !== undefined ? !!force : !this.expanded;
    if (this.wrap) this.wrap.classList.toggle('expanded', this.expanded);
    if (this._lastState) this.update(this._lastState);
  }

  _toMap(wx, wz) {
    const half = this.size * 0.5;
    const scale = (half - 14) / WORLD_RADIUS;
    return [half + (wx - WORLD_CENTER_X) * scale, half + (wz - WORLD_CENTER_Z) * scale];
  }

  _bakeBaseTerrain() {
    const c = document.createElement('canvas');
    c.width = this.size;
    c.height = this.size;
    const ctx = c.getContext('2d');
    const half = this.size * 0.5;

    // 1. Deep Antique Sea Base
    const seaGrad = ctx.createRadialGradient(half, half, 20, half, half, half);
    seaGrad.addColorStop(0, '#19353c');
    seaGrad.addColorStop(0.75, '#122830');
    seaGrad.addColorStop(1, '#0b181e');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, this.size, this.size);

    // 2. Organic Heladiva Island Landmass Silhouette
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const rWorld =
        192 +
        Math.sin(a * 3 + 0.5) * 12 +
        Math.cos(a * 5 - 0.8) * 7 +
        (Math.sin(a) > 0.35 ? 10 : 0); // Southern Galle bay curve
      const [mx, my] = this._toMap(Math.cos(a) * rWorld, -10 + Math.sin(a) * rWorld);
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
    ctx.closePath();
    const landGrad = ctx.createRadialGradient(half, half - 8, 12, half, half, half * 0.86);
    landGrad.addColorStop(0, '#344734');
    landGrad.addColorStop(0.68, '#263829');
    landGrad.addColorStop(1, '#1d2b22');
    ctx.fillStyle = landGrad;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(198, 161, 91, 0.42)';
    ctx.stroke();

    // 3. Southern Golden Galle Beach Strip
    const [gx, gy] = this._toMap(0, 174);
    ctx.fillStyle = 'rgba(208, 174, 114, 0.72)';
    ctx.beginPath();
    ctx.ellipse(gx, gy, 24, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4. Winding Mahaweli-Inspired River across the valley
    const riverPts = [
      [-96, -44], [-68, -12], [-56, 36], [-28, 74],
      [24, 78], [64, 48], [112, 62], [168, 84]
    ];
    ctx.beginPath();
    riverPts.forEach(([rx, rz], idx) => {
      const [mx, my] = this._toMap(rx, rz);
      if (idx === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.strokeStyle = 'rgba(66, 152, 172, 0.65)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 5. Sri Pada 4-Stage Pilgrim Trail Dotted Gold Line (SW Peak)
    const [spBaseX, spBaseY] = this._toMap(-102, 128);
    const [spTopX, spTopY] = this._toMap(-168, 128);
    ctx.save();
    ctx.setLineDash([2.5, 2.5]);
    ctx.strokeStyle = 'rgba(232, 198, 122, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(spBaseX, spBaseY);
    ctx.lineTo(spTopX, spTopY);
    ctx.stroke();
    ctx.restore();

    // 6. Subtle Cartographic Brass Crosshair & Inner Hairline Ring
    ctx.strokeStyle = 'rgba(198, 161, 91, 0.14)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(half, 14);
    ctx.lineTo(half, this.size - 14);
    ctx.moveTo(14, half);
    ctx.lineTo(this.size - 14, half);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(half, half, half - 9, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(198, 161, 91, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Crisp North 'N' Compass Mark
    ctx.fillStyle = '#d4ae66';
    ctx.font = '700 11px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('N', half, 4);

    ctx.restore();
    this._baseCanvas = c;
  }

  update(state) {
    this._lastState = state;
    const { playerPos, headingYaw, camYaw, flying, danduPos, landmarks, waypoint, showWaypoint, time } = state;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.size, this.size);
    ctx.drawImage(this._baseCanvas, 0, 0);

    // 1. All 10 Sri Lankan Landmarks (Hollow brass = undiscovered, Glowing gold = discovered!)
    if (landmarks) {
      for (let i = 0; i < landmarks.length; i++) {
        const lm = landmarks[i];
        const [lx, ly] = this._toMap(lm.pos.x, lm.pos.z);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(Math.PI / 4);
        const r = lm.discovered ? 3.5 : 2.8;
        if (lm.discovered) {
          ctx.fillStyle = '#e8c474';
          ctx.fillRect(-r, -r, r * 2, r * 2);
          ctx.strokeStyle = '#181410';
          ctx.lineWidth = 1;
          ctx.strokeRect(-r, -r, r * 2, r * 2);
        } else {
          ctx.strokeStyle = 'rgba(220, 188, 120, 0.72)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(-r, -r, r * 2, r * 2);
        }
        ctx.restore();

        // Crisp readable landmark labels when user taps to expand the map!
        if (this.expanded) {
          const shortName = LANDMARK_SHORT[i] || lm.en.split(' ')[0];
          ctx.font = '600 9px Inter, sans-serif';
          ctx.textAlign = lx > this.size * 0.72 ? 'right' : lx < this.size * 0.28 ? 'left' : 'center';
          ctx.textBaseline = 'top';
          const ox = lx > this.size * 0.72 ? -5 : lx < this.size * 0.28 ? 5 : 0;
          ctx.fillStyle = 'rgba(12, 10, 8, 0.85)';
          ctx.fillText(shortName, lx + ox + 1, ly + 6);
          ctx.fillStyle = lm.discovered ? '#f4ead2' : 'rgba(224, 210, 180, 0.75)';
          ctx.fillText(shortName, lx + ox, ly + 5);
        }
      }
    }

    // 2. Active Story Objective / Sky Target Pulse
    if (showWaypoint && waypoint) {
      const [wx, wy] = this._toMap(waypoint.x, waypoint.z);
      const pulse = 5 + Math.sin(time * 5) * 2;
      ctx.beginPath();
      ctx.arc(wx, wy, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(218, 92, 62, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // 3. Parked Dandu Monara Marker (when exploring on foot)
    if (!flying && danduPos) {
      const [dx, dy] = this._toMap(danduPos.x, danduPos.z);
      ctx.beginPath();
      ctx.arc(dx, dy, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#38b29a';
      ctx.fill();
      ctx.strokeStyle = '#f4ead2';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // 4. Live Player Position + Soft Camera View Cone + Directional Arrow!
    const [px, py] = this._toMap(playerPos.x, playerPos.z);

    // Camera view wedge (points along camera look direction: fwdX = -sin(camYaw), fwdZ = -cos(camYaw))
    const lookAngle = Math.atan2(-Math.cos(camYaw), -Math.sin(camYaw));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 24, lookAngle - 0.52, lookAngle + 0.52);
    ctx.closePath();
    const coneGrad = ctx.createRadialGradient(px, py, 2, px, py, 24);
    coneGrad.addColorStop(0, 'rgba(241, 232, 214, 0.28)');
    coneGrad.addColorStop(1, 'rgba(241, 232, 214, 0)');
    ctx.fillStyle = coneGrad;
    ctx.fill();
    ctx.restore();

    // Player Directional Arrow (forward vector in world is (sin(yaw), cos(yaw)) -> canvas (+X, +Y))
    const moveAngle = Math.atan2(Math.cos(headingYaw), Math.sin(headingYaw));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(moveAngle);
    ctx.beginPath();
    ctx.moveTo(7.5, 0);
    ctx.lineTo(-5.2, -4.6);
    ctx.lineTo(-2.6, 0);
    ctx.lineTo(-5.2, 4.6);
    ctx.closePath();
    ctx.fillStyle = flying ? '#4de0c4' : '#fff5d8';
    ctx.fill();
    ctx.strokeStyle = '#181410';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
}
