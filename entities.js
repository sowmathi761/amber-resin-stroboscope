(function (global) {
  'use strict';

  const GRAVITY_VECTORS = [
    { id: 0, gx: 0, gy: 1, name: 'DOWN', angleDeg: 0 },
    { id: 1, gx: -1, gy: 0, name: 'LEFT', angleDeg: 90 },
    { id: 2, gx: 0, gy: -1, name: 'UP', angleDeg: 180 },
    { id: 3, gx: 1, gy: 0, name: 'RIGHT', angleDeg: 270 }
  ];

  const PLAYER_SIZE = 26;
  const MOVE_SPEED = 265;
  const JUMP_SPEED = 545;
  const GRAVITY_ACCEL = 1160;
  const MAX_FALL_SPEED = 560;

  function normalizeAngle(rad) {
    let a = rad % (Math.PI * 2);
    if (a < 0) a += Math.PI * 2;
    return a;
  }

  function angularDiffModPi(a, b) {
    let diff = Math.abs(normalizeAngle(a - b) % Math.PI);
    if (diff > Math.PI / 2) diff = Math.PI - diff;
    return diff;
  }

  function aabbOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function circleRectOverlap(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  class ParticleSystem {
    constructor() {
      this.items = [];
    }

    emit(x, y, color, count, speedMin = 40, speedMax = 190, life = 0.65, size = 3.5) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speedMin + Math.random() * (speedMax - speedMin);
        this.items.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life,
          maxLife: life,
          color,
          size: size * (0.6 + Math.random() * 0.8)
        });
      }
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt;
        if (p.life <= 0) this.items.splice(i, 1);
      }
    }
  }

  class FloatingTextSystem {
    constructor() {
      this.items = [];
    }

    add(x, y, text, color = '#ffd166', life = 1.15) {
      this.items.push({ x, y, text, color, life, maxLife: life });
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const t = this.items[i];
        t.y -= 28 * dt;
        t.life -= dt;
        if (t.life <= 0) this.items.splice(i, 1);
      }
    }
  }

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.w = PLAYER_SIZE;
      this.h = PLAYER_SIZE;
      this.vx = 0;
      this.vy = 0;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.invulnTimer = 0;
      this.facingX = 1;
      this.facingY = 0;
      this.visualAngle = 0;
      this.standingPlatform = null;
    }

    get cx() {
      return this.x + this.w / 2;
    }

    get cy() {
      return this.y + this.h / 2;
    }

    queueJump() {
      this.jumpBufferTimer = 0.13;
    }

    update(dt, input, gravity, solidRects, movingPlatforms, gears, bounds) {
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

      // Carry with moving platform if grounded on one
      if (this.grounded && this.standingPlatform) {
        this.x += this.standingPlatform.dx;
        this.y += this.standingPlatform.dy;
      }

      // Smoothly interpolate visual rotation to match gravity
      const targetAngle = (gravity.angleDeg * Math.PI) / 180;
      let deltaAngle = targetAngle - this.visualAngle;
      while (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
      while (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;
      this.visualAngle += deltaAngle * Math.min(1, dt * 14);

      const gx = gravity.gx;
      const gy = gravity.gy;

      // Tangential movement perpendicular to gravity
      if (gy !== 0) {
        // Vertical gravity (DOWN or UP): LEFT/RIGHT walk horizontally
        let moveX = 0;
        if (input.left) moveX -= 1;
        if (input.right) moveX += 1;
        this.vx = moveX * MOVE_SPEED;
        if (moveX !== 0) {
          this.facingX = moveX;
          this.facingY = 0;
        }

        // Apply gravity along Y
        this.vy += gy * GRAVITY_ACCEL * dt;
        // Downward/toward-gravity assist when holding key toward gravity
        if ((gy > 0 && input.down) || (gy < 0 && input.up)) {
          this.vy += gy * 340 * dt;
        }
        if (gy > 0) this.vy = Math.min(this.vy, MAX_FALL_SPEED);
        else this.vy = Math.max(this.vy, -MAX_FALL_SPEED);
      } else {
        // Horizontal gravity (LEFT or RIGHT): UP/DOWN walk vertically
        let moveY = 0;
        if (input.up) moveY -= 1;
        if (input.down) moveY += 1;
        this.vy = moveY * MOVE_SPEED;
        if (moveY !== 0) {
          this.facingY = moveY;
          this.facingX = 0;
        }

        // Apply gravity along X
        this.vx += gx * GRAVITY_ACCEL * dt;
        if ((gx > 0 && input.right) || (gx < 0 && input.left)) {
          this.vx += gx * 340 * dt;
        }
        if (gx > 0) this.vx = Math.min(this.vx, MAX_FALL_SPEED);
        else this.vx = Math.max(this.vx, -MAX_FALL_SPEED);
      }

      // Coyote & jump execution
      if (this.grounded) {
        this.coyoteTimer = 0.12;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        if (gy !== 0) {
          this.vy = -gy * JUMP_SPEED;
        } else {
          this.vx = -gx * JUMP_SPEED;
        }
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.standingPlatform = null;
        if (global.AmberAudio) global.AmberAudio.playJump();
      }

      // Gather all active AABB colliders (walls + platforms + moving platforms + frozen aligned gear bridges)
      const colliders = solidRects.slice();
      for (const mp of movingPlatforms) {
        colliders.push({ x: mp.x, y: mp.y, w: mp.w, h: mp.h, ref: mp });
      }
      for (const g of gears) {
        if (g.frozen && g.aligned) {
          const bridgeRects = g.getBridgeRects();
          for (const br of bridgeRects) {
            colliders.push(br);
          }
        }
      }

      // Move & collide X
      this.x += this.vx * dt;
      let hitGroundX = false;
      let hitPlatX = null;
      for (const r of colliders) {
        if (aabbOverlap(this.x, this.y, this.w, this.h, r.x, r.y, r.w, r.h)) {
          if (this.vx > 0) {
            this.x = r.x - this.w;
            if (gx > 0) {
              hitGroundX = true;
              hitPlatX = r.ref || null;
            }
          } else if (this.vx < 0) {
            this.x = r.x + r.w;
            if (gx < 0) {
              hitGroundX = true;
              hitPlatX = r.ref || null;
            }
          }
          this.vx = 0;
        }
      }

      // Move & collide Y
      this.y += this.vy * dt;
      let hitGroundY = false;
      let hitPlatY = null;
      for (const r of colliders) {
        if (aabbOverlap(this.x, this.y, this.w, this.h, r.x, r.y, r.w, r.h)) {
          if (this.vy > 0) {
            this.y = r.y - this.h;
            if (gy > 0) {
              hitGroundY = true;
              hitPlatY = r.ref || null;
            }
          } else if (this.vy < 0) {
            this.y = r.y + r.h;
            if (gy < 0) {
              hitGroundY = true;
              hitPlatY = r.ref || null;
            }
          }
          this.vy = 0;
        }
      }

      // Gear circular rim collision when NOT frozen+aligned
      for (const g of gears) {
        if (g.frozen && g.aligned) {
          // Gentle corridor guide only if outside the corridor opening
          continue;
        }
        const halfW = this.w / 2;
        const playerRadius = halfW * 0.92;
        const dx = this.cx - g.x;
        const dy = this.cy - g.y;
        const dist = Math.hypot(dx, dy);
        const minDist = g.r + playerRadius;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const push = minDist - dist;
          this.x += nx * push;
          this.y += ny * push;
          // Project out velocity along normal
          const vn = this.vx * nx + this.vy * ny;
          if (vn < 0) {
            this.vx -= vn * nx;
            this.vy -= vn * ny;
          }
          // Allow standing on top/side of a gear in gravity direction!
          if (nx * gx + ny * gy < -0.55) {
            if (gy !== 0) hitGroundY = true;
            else hitGroundX = true;
          }
        }
      }

      // Clamp to outer cavern bounds
      this.x = Math.max(bounds.minX, Math.min(bounds.maxX - this.w, this.x));
      this.y = Math.max(bounds.minY, Math.min(bounds.maxY - this.h, this.y));

      if (gy !== 0) {
        this.grounded = hitGroundY;
        this.standingPlatform = hitGroundY ? hitPlatY : null;
      } else {
        this.grounded = hitGroundX;
        this.standingPlatform = hitGroundX ? hitPlatX : null;
      }
    }
  }

  class Gear {
    constructor(cfg) {
      this.id = cfg.id;
      this.label = cfg.label;
      this.x = cfg.x;
      this.y = cfg.y;
      this.r = cfg.r;
      this.innerR = cfg.innerR || cfg.r * 0.62;
      this.speed = cfg.speed;
      this.angle = cfg.initialAngle || 0;
      this.targetAngle = ((cfg.targetAngleDeg || 0) * Math.PI) / 180;
      this.gapHalfRad = ((cfg.gapHalfDeg || 20) * Math.PI) / 180;
      this.perfectRad = ((cfg.perfectDeg || 7) * Math.PI) / 180;
      this.freezeDuration = cfg.freezeDuration || 3.5;

      this.frozen = false;
      this.freezeTimer = 0;
      this.aligned = false;
      this.perfect = false;
      this.freezeScored = false;
      this.crossed = false;
      this.sequenceLocked = false;
      this.flashPulse = 0;
    }

    update(dt) {
      if (this.flashPulse > 0) this.flashPulse = Math.max(0, this.flashPulse - dt * 2.5);

      if (this.sequenceLocked) {
        this.frozen = true;
        this.aligned = true;
        return;
      }

      if (this.frozen) {
        this.freezeTimer -= dt;
        if (this.freezeTimer <= 0) {
          this.frozen = false;
          this.freezeTimer = 0;
          this.aligned = false;
          this.perfect = false;
        }
      } else {
        this.angle = normalizeAngle(this.angle + this.speed * dt);
        const diff = angularDiffModPi(this.angle, this.targetAngle);
        this.aligned = diff <= this.gapHalfRad;
        this.perfect = diff <= this.perfectRad;
      }
    }

    triggerStrobe() {
      if (this.sequenceLocked) {
        this.flashPulse = 1;
        return { action: 'locked', aligned: true, perfect: false };
      }
      if (this.frozen && !this.aligned) {
        // Re-strobe unfreezes misaligned gear immediately
        this.frozen = false;
        this.freezeTimer = 0;
        this.flashPulse = 0.8;
        return { action: 'unfrozen', aligned: false, perfect: false };
      }

      const diff = angularDiffModPi(this.angle, this.targetAngle);
      const isAligned = diff <= this.gapHalfRad;
      const isPerfect = diff <= this.perfectRad;

      this.frozen = true;
      this.freezeTimer = this.freezeDuration;
      this.aligned = isAligned;
      this.perfect = isPerfect;
      this.flashPulse = 1;

      if (isAligned) {
        // Snap gently to clean corridor axis visually & physically
        const snapMod = Math.abs(normalizeAngle(this.angle - this.targetAngle) - Math.PI) < Math.PI / 2
          ? this.targetAngle + Math.PI
          : this.targetAngle;
        this.angle = normalizeAngle(snapMod);
      }

      return { action: 'frozen', aligned: isAligned, perfect: isPerfect };
    }

    getBridgeRects() {
      const span = (this.r - 2) * 2;
      const isVertical = Math.abs(Math.sin(this.targetAngle)) > 0.7;
      if (!isVertical) {
        // Horizontal corridor: bottom and top boarding rails
        return [
          { x: this.x - this.r + 2, y: this.y + 16, w: span, h: 11 },
          { x: this.x - this.r + 2, y: this.y - 27, w: span, h: 11 }
        ];
      }
      // Vertical corridor: left and right guide rails
      return [
        { x: this.x - 28, y: this.y - this.r + 2, w: 10, h: span },
        { x: this.x + 18, y: this.y - this.r + 2, w: 10, h: span }
      ];
    }
  }

  class MovingPlatform {
    constructor(cfg) {
      this.x = cfg.x;
      this.y = cfg.y;
      this.w = cfg.w;
      this.h = cfg.h;
      this.ax = cfg.ax;
      this.ay = cfg.ay;
      this.bx = cfg.bx;
      this.by = cfg.by;
      this.speed = cfg.speed;
      this.dx = 0;
      this.dy = 0;
      this.t = 0;
      this.dir = 1;
      this.dist = Math.max(1, Math.hypot(this.bx - this.ax, this.by - this.ay));
    }

    update(dt) {
      const prevX = this.x;
      const prevY = this.y;
      this.t += (this.dir * this.speed * dt) / this.dist;
      if (this.t >= 1) {
        this.t = 1;
        this.dir = -1;
      } else if (this.t <= 0) {
        this.t = 0;
        this.dir = 1;
      }
      // Smooth sine easing near endpoints
      const smooth = 0.5 - 0.5 * Math.cos(this.t * Math.PI);
      this.x = this.ax + (this.bx - this.ax) * smooth;
      this.y = this.ay + (this.by - this.ay) * smooth;
      this.dx = this.x - prevX;
      this.dy = this.y - prevY;
    }
  }

  class ShutterDisc {
    constructor(x, y, vx, vy, targetNode) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.r = 9;
      this.angle = 0;
      this.life = 1.6;
      this.targetNode = targetNode;
      this.trail = [];
    }

    update(dt) {
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 8) this.trail.shift();
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.angle += 16 * dt;
      this.life -= dt;
    }
  }

  class ResinManager {
    constructor(spawners, bounds) {
      this.spawners = spawners.map((s) => ({
        posRatio: s.posRatio,
        minInterval: s.minInterval,
        maxInterval: s.maxInterval,
        timer: s.phase || 1.2
      }));
      this.bounds = bounds;
      this.drips = [];
      this.hardened = [];
    }

    clear() {
      this.drips = [];
      this.hardened = [];
    }

    update(dt, gravity, platforms, movingPlatforms) {
      // Update spawners
      for (const sp of this.spawners) {
        sp.timer -= dt;
        if (sp.timer <= 0) {
          sp.timer = sp.minInterval + Math.random() * (sp.maxInterval - sp.minInterval);
          this.spawnDrip(sp, gravity);
        }
      }

      // Update falling drips
      for (let i = this.drips.length - 1; i >= 0; i--) {
        const d = this.drips[i];
        if (d.telegraph > 0) {
          d.telegraph -= dt;
          continue;
        }
        d.x += gravity.gx * d.speed * dt;
        d.y += gravity.gy * d.speed * dt;

        // Check collision with platforms / walls
        let hit = false;
        let hitSurface = null;
        const allSurfaces = platforms.concat(movingPlatforms);
        for (const rect of allSurfaces) {
          if (circleRectOverlap(d.x, d.y, d.r, rect.x, rect.y, rect.w, rect.h)) {
            hit = true;
            hitSurface = rect;
            break;
          }
        }
        if (
          !hit &&
          (d.x - d.r <= this.bounds.minX ||
            d.x + d.r >= this.bounds.maxX ||
            d.y - d.r <= this.bounds.minY ||
            d.y + d.r >= this.bounds.maxY)
        ) {
          hit = true;
        }

        if (hit) {
          this.addHardened(d.x, d.y, gravity, hitSurface);
          this.drips.splice(i, 1);
        }
      }

      // Update hardened resin puddles/crystals
      for (let i = this.hardened.length - 1; i >= 0; i--) {
        const h = this.hardened[i];
        h.life -= dt;
        if (h.life <= 0) {
          this.hardened.splice(i, 1);
        }
      }
    }

    spawnDrip(sp, gravity) {
      let x = 0;
      let y = 0;
      const spanX = this.bounds.maxX - this.bounds.minX - 60;
      const spanY = this.bounds.maxY - this.bounds.minY - 60;

      if (gravity.gy > 0) {
        // Gravity DOWN -> drip from ceiling
        x = this.bounds.minX + 30 + sp.posRatio * spanX;
        y = this.bounds.minY + 12;
      } else if (gravity.gy < 0) {
        // Gravity UP -> drip from floor upward
        x = this.bounds.minX + 30 + sp.posRatio * spanX;
        y = this.bounds.maxY - 12;
      } else if (gravity.gx < 0) {
        // Gravity LEFT -> drip from right wall leftward
        x = this.bounds.maxX - 12;
        y = this.bounds.minY + 30 + sp.posRatio * spanY;
      } else {
        // Gravity RIGHT -> drip from left wall rightward
        x = this.bounds.minX + 12;
        y = this.bounds.minY + 30 + sp.posRatio * spanY;
      }

      this.drips.push({
        x,
        y,
        r: 8,
        speed: 255,
        telegraph: 0.85,
        maxTelegraph: 0.85
      });
    }

    addHardened(x, y, gravity, surface) {
      let w = 28;
      let h = 12;
      let rx = x - w / 2;
      let ry = y - h / 2;

      if (gravity.gx !== 0) {
        w = 12;
        h = 28;
        rx = x - w / 2;
        ry = y - h / 2;
        if (surface) {
          rx = gravity.gx > 0 ? surface.x - w : surface.x + surface.w;
        } else {
          rx = gravity.gx > 0 ? this.bounds.maxX - w : this.bounds.minX;
        }
      } else if (surface) {
        ry = gravity.gy > 0 ? surface.y - h : surface.y + surface.h;
      } else {
        ry = gravity.gy > 0 ? this.bounds.maxY - h : this.bounds.minY;
      }

      // Limit maximum active hardened resin patches for fairness
      if (this.hardened.length >= 14) {
        this.hardened.shift();
      }
      this.hardened.push({
        x: rx,
        y: ry,
        w,
        h,
        life: 5.5,
        maxLife: 5.5
      });
    }

    checkPlayerHit(player) {
      for (const d of this.drips) {
        if (d.telegraph <= 0 && circleRectOverlap(d.x, d.y, d.r - 1, player.x + 2, player.y + 2, player.w - 4, player.h - 4)) {
          return true;
        }
      }
      for (const h of this.hardened) {
        if (aabbOverlap(player.x + 3, player.y + 3, player.w - 6, player.h - 6, h.x + 2, h.y + 2, h.w - 4, h.h - 4)) {
          return true;
        }
      }
      return false;
    }
  }

  global.AmberEntities = {
    GRAVITY_VECTORS,
    Player,
    Gear,
    MovingPlatform,
    ShutterDisc,
    ResinManager,
    ParticleSystem,
    FloatingTextSystem,
    aabbOverlap,
    circleRectOverlap
  };
})(window);
