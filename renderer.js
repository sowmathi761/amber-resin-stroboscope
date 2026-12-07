(function (global) {
  'use strict';

  class CavernRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = canvas.width;
      this.h = canvas.height;
      this.bgCache = null;
      this.bgLevelId = null;
      this.time = 0;
    }

    buildBackgroundCache(level) {
      const off = document.createElement('canvas');
      off.width = this.w;
      off.height = this.h;
      const c = off.getContext('2d');

      // Deep underground gradient
      const grad = c.createLinearGradient(0, 0, 0, this.h);
      grad.addColorStop(0, level.theme.bgTop);
      grad.addColorStop(1, level.theme.bgBottom);
      c.fillStyle = grad;
      c.fillRect(0, 0, this.w, this.h);

      // Ambient radial cavern glows
      const spots = [
        [240, 180, 240],
        [600, 330, 320],
        [980, 220, 250]
      ];
      for (const [sx, sy, sr] of spots) {
        const rg = c.createRadialGradient(sx, sy, 10, sx, sy, sr);
        rg.addColorStop(0, level.theme.glowHue);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = rg;
        c.fillRect(0, 0, this.w, this.h);
      }

      // Subtle fossilized stone strata & background silhouettes
      c.strokeStyle = 'rgba(245, 166, 35, 0.05)';
      c.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        const baseY = 60 + i * 72;
        c.moveTo(0, baseY);
        for (let x = 0; x <= this.w; x += 80) {
          c.lineTo(x, baseY + Math.sin(x * 0.01 + i + level.id) * 14);
        }
        c.stroke();
      }

      // Background fossilized amber crystal clusters
      const seed = level.id * 37;
      for (let i = 0; i < 16; i++) {
        const cx = ((seed + i * 193) % 1080) + 60;
        const cy = ((seed + i * 131) % 540) + 60;
        const size = 14 + ((i * 7) % 22);
        c.save();
        c.translate(cx, cy);
        c.rotate(((i * 47) % 360) * Math.PI / 180);
        c.fillStyle = 'rgba(245, 166, 35, 0.06)';
        c.strokeStyle = 'rgba(255, 209, 102, 0.09)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(0, -size);
        c.lineTo(size * 0.45, 0);
        c.lineTo(0, size * 0.8);
        c.lineTo(-size * 0.45, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }

      // Faint background fossil spiral (ammonite motif)
      c.save();
      c.translate(600, 330);
      c.strokeStyle = 'rgba(245, 166, 35, 0.04)';
      c.lineWidth = 3;
      c.beginPath();
      for (let a = 0; a < Math.PI * 6; a += 0.15) {
        const r = 10 + a * 11;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (a === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();
      c.restore();

      this.bgCache = off;
      this.bgLevelId = level.id;
    }

    render(state, dt) {
      this.time += dt;
      const ctx = this.ctx;
      const level = state.level;
      if (!level) return;

      if (this.bgLevelId !== level.id || !this.bgCache) {
        this.buildBackgroundCache(level);
      }

      ctx.save();
      if (state.shakeTime > 0) {
        const mag = state.shakeIntensity * (state.shakeTime / 0.35);
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Cached Cavern Background
      ctx.drawImage(this.bgCache, 0, 0);

      // 2. Subtle Gravity Field Streaks
      this.drawGravityField(ctx, state.gravity);

      // 3. Conduits between Nodes -> Gears, and Level 4 Gears -> Core
      this.drawConduits(ctx, state);

      // 4. Outer Cavern Walls & Static Platforms
      this.drawOuterWalls(ctx, level);
      for (const p of level.platforms) {
        this.drawStonePlatform(ctx, p, level.theme);
      }

      // 5. Moving Mechanical Platforms
      for (const mp of state.movingPlatforms) {
        this.drawMovingPlatform(ctx, mp);
      }

      // 6. Central Amber Core (Level 4)
      if (level.isFinalCoreLevel && level.core) {
        this.drawAmberCore(ctx, state);
      }

      // 7. Gears & Safe Boarding Gaps
      for (const g of state.gears) {
        this.drawGear(ctx, g, level.isFinalCoreLevel, state.nextSequenceId);
      }

      // 8. Stroboscope Nodes
      for (const node of level.nodes) {
        this.drawNode(ctx, node, state.gears, state.aimTargetNodeId);
      }

      // 9. Exit Portal
      this.drawExitPortal(ctx, level.exit, state.exitOpen);

      // 10. Hardened Resin & Falling Drips
      this.drawResin(ctx, state.resinManager);

      // 11. Strobe Light Beams
      this.drawStrobeBeams(ctx, state.strobeBeams);

      // 12. Shutter Discs
      for (const disc of state.shutterDiscs) {
        this.drawShutterDisc(ctx, disc);
      }

      // 13. Player
      this.drawPlayer(ctx, state.player, state.gravity, state.mouseWorld);

      // 14. Level 1 Tutorial Hints
      if (level.hints && level.hints.length > 0) {
        this.drawHints(ctx, level.hints);
      }

      // 15. Particles & Floating Text
      this.drawParticles(ctx, state.particles.items);
      this.drawFloatingTexts(ctx, state.floatingTexts.items);

      // 16. Gravity Shift Flash Overlay
      if (state.gravityFlashTimer > 0) {
        const alpha = Math.min(0.28, state.gravityFlashTimer * 0.45);
        ctx.fillStyle = `rgba(255, 196, 82, ${alpha})`;
        ctx.fillRect(0, 0, this.w, this.h);
      }

      ctx.restore();
    }

    drawGravityField(ctx, gravity) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 166, 35, 0.08)';
      ctx.lineWidth = 1.5;
      const speed = 42;
      for (let i = 0; i < 14; i++) {
        const seedX = ((i * 173 + 90) % 1120) + 40;
        const seedY = ((i * 119 + 70) % 580) + 40;
        const offset = (this.time * speed + i * 35) % 120;
        const x = (seedX + gravity.gx * offset + 1200) % 1200;
        const y = (seedY + gravity.gy * offset + 660) % 660;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + gravity.gx * 18, y + gravity.gy * 18);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawOuterWalls(ctx, level) {
      const t = 24;
      const walls = [
        { x: 0, y: 0, w: this.w, h: t },
        { x: 0, y: this.h - t, w: this.w, h: t },
        { x: 0, y: t, w: t, h: this.h - t * 2 },
        { x: this.w - t, y: t, w: t, h: this.h - t * 2 }
      ];
      for (const w of walls) {
        this.drawStonePlatform(ctx, w, level.theme, true);
      }
    }

    drawStonePlatform(ctx, r, theme, isOuter = false) {
      ctx.save();
      const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      grad.addColorStop(0, theme.stoneFill);
      grad.addColorStop(1, '#140c06');
      ctx.fillStyle = grad;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      ctx.strokeStyle = theme.stoneBorder;
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);

      // Glowing amber resin vein highlight on top edge
      if (!isOuter) {
        ctx.fillStyle = 'rgba(245, 166, 35, 0.28)';
        ctx.fillRect(r.x + 2, r.y + 1, r.w - 4, 3);
      }
      ctx.restore();
    }

    drawMovingPlatform(ctx, mp) {
      ctx.save();
      // Guide track line
      ctx.strokeStyle = 'rgba(245, 166, 35, 0.25)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mp.ax + mp.w / 2, mp.ay + mp.h / 2);
      ctx.lineTo(mp.bx + mp.w / 2, mp.by + mp.h / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Platform body
      const grad = ctx.createLinearGradient(mp.x, mp.y, mp.x, mp.y + mp.h);
      grad.addColorStop(0, '#8c531b');
      grad.addColorStop(1, '#47260b');
      ctx.fillStyle = grad;
      ctx.fillRect(mp.x, mp.y, mp.w, mp.h);

      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.strokeRect(mp.x, mp.y, mp.w, mp.h);

      // Brass end gears
      [mp.x + 8, mp.x + mp.w - 8].forEach((gx) => {
        ctx.fillStyle = '#f5a623';
        ctx.beginPath();
        ctx.arc(gx, mp.y + mp.h / 2, 5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    drawConduits(ctx, state) {
      const level = state.level;
      ctx.save();
      for (const node of level.nodes) {
        for (const gid of node.gearIds) {
          const g = state.gears.find((item) => item.id === gid);
          if (!g) continue;
          ctx.strokeStyle = g.frozen ? 'rgba(76, 224, 210, 0.55)' : 'rgba(245, 166, 35, 0.22)';
          ctx.lineWidth = g.frozen ? 3 : 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(g.x, g.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      if (level.isFinalCoreLevel && level.core) {
        for (const g of state.gears) {
          ctx.strokeStyle = g.sequenceLocked
            ? 'rgba(255, 209, 102, 0.92)'
            : 'rgba(245, 166, 35, 0.16)';
          ctx.lineWidth = g.sequenceLocked ? 4 : 2;
          ctx.beginPath();
          ctx.moveTo(g.x, g.y);
          ctx.lineTo(level.core.x, level.core.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    drawGear(ctx, g, isCoreLevel, nextSeqId) {
      ctx.save();
      ctx.translate(g.x, g.y);

      // 1. Stationary Alignment Target Brackets outside the gear
      const bracketAngles = [g.targetAngle, g.targetAngle + Math.PI];
      const bracketColor = g.frozen && g.aligned
        ? '#57e389'
        : g.aligned
          ? '#ffd166'
          : '#4ce0d2';
      for (const ba of bracketAngles) {
        ctx.save();
        ctx.rotate(ba);
        ctx.strokeStyle = bracketColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(g.r + 6, -15);
        ctx.lineTo(g.r + 14, -10);
        ctx.lineTo(g.r + 14, 10);
        ctx.lineTo(g.r + 6, 15);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Rotating Ancient Gear Body (with two opposing Safe Boarding Gap cutouts!)
      ctx.save();
      ctx.rotate(g.angle);

      const isLocked = g.sequenceLocked;
      const rimColor = isLocked
        ? '#ffd166'
        : g.frozen
          ? g.aligned
            ? '#4ce0d2'
            : '#ff7b7b'
          : '#c97b28';
      const innerColor = g.frozen ? '#192a2b' : '#2e1a0c';

      // Draw teeth around circle EXCEPT inside the two safe boarding gaps
      const toothCount = 24;
      for (let i = 0; i < toothCount; i++) {
        const a = (i / toothCount) * Math.PI * 2;
        const normA = ((a % Math.PI) + Math.PI) % Math.PI;
        const distFromGap = Math.min(normA, Math.PI - normA);
        if (distFromGap < g.gapHalfRad * 0.92) continue;

        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = rimColor;
        ctx.fillRect(g.r - 4, -5, 10, 10);
        ctx.restore();
      }

      // Draw two solid ring arcs leaving the safe boarding gaps open
      const arcRanges = [
        [g.gapHalfRad, Math.PI - g.gapHalfRad],
        [Math.PI + g.gapHalfRad, Math.PI * 2 - g.gapHalfRad]
      ];
      for (const [aStart, aEnd] of arcRanges) {
        ctx.beginPath();
        ctx.arc(0, 0, g.r - 2, aStart, aEnd);
        ctx.arc(0, 0, g.innerR, aEnd, aStart, true);
        ctx.closePath();
        ctx.fillStyle = innerColor;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = rimColor;
        ctx.stroke();
      }

      // Safe Boarding Gap Corridor Glow across the diameter
      const gapAlpha = g.frozen && g.aligned ? 0.42 : 0.22;
      ctx.fillStyle = g.aligned
        ? `rgba(87, 227, 137, ${gapAlpha})`
        : `rgba(255, 209, 102, ${gapAlpha})`;
      ctx.fillRect(-g.r + 2, -16, (g.r - 2) * 2, 32);

      // Corridor edge rails
      ctx.strokeStyle = g.aligned ? '#57e389' : '#ffd166';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-g.r + 3, -16);
      ctx.lineTo(g.r - 3, -16);
      ctx.moveTo(-g.r + 3, 16);
      ctx.lineTo(g.r - 3, 16);
      ctx.stroke();

      ctx.restore();

      // 3. If frozen & aligned, highlight the active walkable bridge rails cleanly
      if (g.frozen && g.aligned) {
        ctx.save();
        ctx.rotate(g.targetAngle);
        ctx.fillStyle = 'rgba(87, 227, 137, 0.26)';
        ctx.fillRect(-g.r + 2, -24, (g.r - 2) * 2, 48);
        ctx.fillStyle = '#57e389';
        ctx.fillRect(-g.r + 2, 16, (g.r - 2) * 2, 8);
        ctx.fillRect(-g.r + 2, -24, (g.r - 2) * 2, 8);
        ctx.restore();
      }

      // 4. Freeze countdown ring
      if (g.frozen && !g.sequenceLocked) {
        const ratio = Math.max(0, g.freezeTimer / g.freezeDuration);
        ctx.strokeStyle = g.aligned ? '#57e389' : '#ff7b7b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, g.r + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
      }

      // 5. Center Hub Label
      ctx.fillStyle = isLocked ? '#ffd166' : isCoreLevel && g.id === nextSeqId ? '#4ce0d2' : '#1b1109';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isLocked ? '#fff3c4' : '#f5a623';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = isLocked || (isCoreLevel && g.id === nextSeqId) ? '#140b03' : '#ffd166';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.label, 0, 1);

      // Flash burst ring
      if (g.flashPulse > 0) {
        ctx.strokeStyle = `rgba(76, 224, 210, ${g.flashPulse})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, g.r + (1 - g.flashPulse) * 26, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawNode(ctx, node, gears, aimTargetNodeId) {
      const linked = gears.find((g) => node.gearIds.includes(g.id));
      const isFrozen = linked && linked.frozen;
      const isTargeted = aimTargetNodeId === node.id;

      ctx.save();
      ctx.translate(node.x, node.y);

      const pulse = 1 + Math.sin(this.time * 5) * 0.09;

      // Outer halo
      const rg = ctx.createRadialGradient(0, 0, 4, 0, 0, node.r * 1.9);
      rg.addColorStop(0, isFrozen ? 'rgba(76, 224, 210, 0.45)' : 'rgba(245, 166, 35, 0.45)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, node.r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Target reticle if SPACE will aim here
      if (isTargeted) {
        ctx.strokeStyle = 'rgba(76, 224, 210, 0.7)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, node.r + 9, this.time * 2, this.time * 2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Crystal diamond
      ctx.save();
      ctx.scale(pulse, pulse);
      ctx.fillStyle = isFrozen ? '#4ce0d2' : '#ffd166';
      ctx.strokeStyle = '#fff3d1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -node.r);
      ctx.lineTo(node.r * 0.85, 0);
      ctx.lineTo(0, node.r);
      ctx.lineTo(-node.r * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#140b03';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.id, 0, 1);

      ctx.restore();
    }

    drawAmberCore(ctx, state) {
      const core = state.level.core;
      const lockedCount = state.gears.filter((g) => g.sequenceLocked).length;
      const active = state.coreActivated;

      ctx.save();
      ctx.translate(core.x, core.y);

      const glowR = active ? 95 + Math.sin(this.time * 8) * 12 : 55 + lockedCount * 8;
      const rg = ctx.createRadialGradient(0, 0, 8, 0, 0, glowR);
      rg.addColorStop(0, active ? 'rgba(255, 245, 190, 0.9)' : 'rgba(245, 166, 35, 0.45)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating outer rings for the 4 gears
      for (let i = 0; i < 4; i++) {
        const isOn = i < lockedCount;
        ctx.strokeStyle = isOn ? '#ffd166' : 'rgba(245, 166, 35, 0.24)';
        ctx.lineWidth = isOn ? 3 : 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, core.r + 6 + i * 6, this.time * (i % 2 === 0 ? 1 : -1), this.time * (i % 2 === 0 ? 1 : -1) + Math.PI * 1.5);
        ctx.stroke();
      }

      // Core Octagon
      ctx.fillStyle = active ? '#fff4cc' : '#ffb838';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + this.time * (active ? 2 : 0.4);
        const rx = Math.cos(a) * (core.r * 0.65);
        const ry = Math.sin(a) * (core.r * 0.65);
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // If active, vertical escape beam to portal
      if (active && state.level.exit) {
        const beamGrad = ctx.createLinearGradient(0, 0, 0, state.level.exit.y - core.y);
        beamGrad.addColorStop(0, 'rgba(255, 224, 138, 0.75)');
        beamGrad.addColorStop(1, 'rgba(76, 224, 210, 0.55)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(-14, state.level.exit.y - core.y, 28, core.y - state.level.exit.y);
      }

      ctx.restore();
    }

    drawExitPortal(ctx, exit, isOpen) {
      ctx.save();
      ctx.translate(exit.x, exit.y);

      const pulse = 1 + Math.sin(this.time * 4) * 0.08;
      const color = isOpen ? '#4ce0d2' : '#6f5238';
      const inner = isOpen ? '#ffd166' : '#2a1a0e';

      const rg = ctx.createRadialGradient(0, 0, 4, 0, 0, exit.r * 1.9);
      rg.addColorStop(0, isOpen ? 'rgba(76, 224, 210, 0.55)' : 'rgba(111, 82, 56, 0.2)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, exit.r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(this.time * (isOpen ? 2.2 : 0.3));
      ctx.scale(pulse, pulse);

      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, exit.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.arc(0, 0, exit.r * 0.62, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(-this.time * (isOpen ? 2.2 : 0.3));
      ctx.fillStyle = isOpen ? '#140b03' : '#b59b7d';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isOpen ? 'EXIT' : 'LOCKED', 0, 1);

      ctx.restore();
    }

    drawResin(ctx, resinManager) {
      // Falling drips & telegraphs
      for (const d of resinManager.drips) {
        ctx.save();
        if (d.telegraph > 0) {
          const prog = 1 - d.telegraph / d.maxTelegraph;
          ctx.fillStyle = `rgba(255, 140, 26, ${0.4 + prog * 0.6})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, 4 + prog * 6, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 87, 87, 0.75)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(d.x, d.y, 12 - prog * 4, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#ff921c';
          ctx.shadowColor = '#ff6f00';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffe299';
          ctx.beginPath();
          ctx.arc(d.x - 2, d.y - 2, d.r * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Hardened crystalline resin patches
      for (const h of resinManager.hardened) {
        const flicker = h.life < 1.2 ? (Math.sin(this.time * 24) > 0 ? 0.9 : 0.35) : 1;
        ctx.save();
        ctx.globalAlpha = flicker;
        ctx.fillStyle = '#ff7b1a';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(h.x, h.y, h.w, h.h, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    drawStrobeBeams(ctx, beams) {
      for (const b of beams) {
        ctx.save();
        const alpha = Math.max(0, b.life / b.maxLife);
        ctx.strokeStyle = `rgba(76, 224, 210, ${alpha})`;
        ctx.lineWidth = 6 * alpha + 2;
        ctx.shadowColor = '#4ce0d2';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawShutterDisc(ctx, disc) {
      ctx.save();
      // Motion trail
      for (let i = 0; i < disc.trail.length; i++) {
        const pt = disc.trail[i];
        const a = (i + 1) / disc.trail.length;
        ctx.fillStyle = `rgba(255, 209, 102, ${a * 0.35})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, disc.r * a * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(disc.x, disc.y);
      ctx.rotate(disc.angle);

      ctx.fillStyle = '#4ce0d2';
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, disc.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shutter blades
      ctx.strokeStyle = '#140b03';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(disc.r - 1, 3);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawPlayer(ctx, player, gravity, mouseWorld) {
      if (player.invulnTimer > 0 && Math.floor(this.time * 18) % 2 === 0) {
        return; // Invulnerability blink
      }

      ctx.save();
      ctx.translate(player.cx, player.cy);

      // Subtle aim line toward mouse cursor
      if (mouseWorld) {
        const dx = mouseWorld.x - player.cx;
        const dy = mouseWorld.y - player.cy;
        const dist = Math.hypot(dx, dy);
        if (dist > 18) {
          const ux = dx / dist;
          const uy = dy / dist;
          ctx.strokeStyle = 'rgba(76, 224, 210, 0.28)';
          ctx.setLineDash([4, 5]);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(ux * 18, uy * 18);
          ctx.lineTo(ux * Math.min(dist, 90), uy * Math.min(dist, 90));
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Rotate character smoothly to align feet with gravity
      ctx.rotate(player.visualAngle);

      // Outer explorer glow
      const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      rg.addColorStop(0, 'rgba(255, 209, 102, 0.35)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      // Body cloak / armor
      ctx.fillStyle = '#f5a623';
      ctx.strokeStyle = '#fff2cc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-11, -12, 22, 22, 6);
      ctx.fill();
      ctx.stroke();

      // Visor / Amber Strobe Lens
      ctx.fillStyle = '#4ce0d2';
      ctx.beginPath();
      ctx.roundRect(-7, -7, 14, 7, 3);
      ctx.fill();

      // Gravity-aligned boots indicator at feet (+Y in local rotated space)
      ctx.fillStyle = '#5c310e';
      ctx.fillRect(-9, 7, 7, 5);
      ctx.fillRect(2, 7, 7, 5);

      ctx.restore();
    }

    drawHints(ctx, hints) {
      ctx.save();
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      for (const h of hints) {
        const w = ctx.measureText(h.text).width + 20;
        ctx.fillStyle = 'rgba(20, 12, 6, 0.85)';
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(h.x - w / 2, h.y - 14, w, 26, 7);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffd166';
        ctx.fillText(h.text, h.x, h.y + 3);
      }
      ctx.restore();
    }

    drawParticles(ctx, items) {
      for (const p of items) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawFloatingTexts(ctx, items) {
      ctx.save();
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      for (const t of items) {
        ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
        ctx.fillStyle = '#090502';
        ctx.fillText(t.text, t.x + 1, t.y + 1);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.restore();
    }
  }

  global.AmberRenderer = CavernRenderer;
})(window);
