(function (global) {
  'use strict';

  const {
    CAVERN_WIDTH,
    CAVERN_HEIGHT,
    WALL_THICKNESS,
    LEVELS
  } = global.AmberLevels;

  const {
    GRAVITY_VECTORS,
    Player,
    Gear,
    MovingPlatform,
    ShutterDisc,
    ResinManager,
    ParticleSystem,
    FloatingTextSystem
  } = global.AmberEntities;

  const GAME_STATES = {
    MENU: 'MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    INSTRUCTIONS: 'INSTRUCTIONS',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY'
  };

  const STORAGE_KEY = 'amber_resin_stroboscope_save_v1';

  class AmberGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.renderer = new global.AmberRenderer(this.canvas);
      this.audio = global.AmberAudio;

      this.state = GAME_STATES.MENU;
      this.saveData = this.loadSaveData();

      this.currentLevelIndex = 0;
      this.totalRunScore = 0;

      // Active gameplay state
      this.level = null;
      this.player = null;
      this.gears = [];
      this.movingPlatforms = [];
      this.shutterDiscs = [];
      this.strobeBeams = [];
      this.resinManager = null;
      this.particles = new ParticleSystem();
      this.floatingTexts = new FloatingTextSystem();

      this.score = 0;
      this.levelScore = 0;
      this.health = 4;
      this.maxHealth = 4;
      this.timeLeft = 120;
      this.actionsCount = 0;
      this.gravityIdx = 0;
      this.strobeCooldown = 0;
      this.strobeCooldownMax = 0.36;

      this.nextSequenceId = 1;
      this.coreActivated = false;
      this.exitOpen = false;

      this.shakeTime = 0;
      this.shakeIntensity = 0;
      this.gravityFlashTimer = 0;
      this.bannerTimer = 0;
      this.escapeBannerTimer = 0;

      this.input = { left: false, right: false, up: false, down: false };
      this.mouseWorld = null;
      this.aimTargetNodeId = null;

      this.instructionSource = 'level';
      this.lastFrameTime = performance.now();

      this.cacheDom();
      this.bindEvents();
      this.setState(GAME_STATES.MENU);
      this.loop(this.lastFrameTime);
    }

    cacheDom() {
      this.hudBar = document.getElementById('hud-bar');
      this.hudLevel = document.getElementById('hud-level');
      this.hudHealth = document.getElementById('hud-health');
      this.hudScore = document.getElementById('hud-score');
      this.hudTime = document.getElementById('hud-time');
      this.gravityArrow = document.getElementById('gravity-arrow');
      this.hudGravityDir = document.getElementById('hud-gravity-dir');
      this.hudActions = document.getElementById('hud-actions');
      this.hudStrobeStatus = document.getElementById('hud-strobe-status');
      this.hudStrobeBar = document.getElementById('hud-strobe-bar');
      this.hudProgress = document.getElementById('hud-progress');
      this.hudGearPills = document.getElementById('hud-gear-pills');

      this.gravityBanner = document.getElementById('gravity-banner');
      this.gravityBannerText = document.getElementById('gravity-banner-text');
      this.escapeBanner = document.getElementById('escape-banner');
      this.escapeBannerText = document.getElementById('escape-banner-text');

      this.overlays = {
        [GAME_STATES.MENU]: document.getElementById('overlay-menu'),
        [GAME_STATES.LEVEL_SELECT]: document.getElementById('overlay-levels'),
        [GAME_STATES.INSTRUCTIONS]: document.getElementById('overlay-instructions'),
        [GAME_STATES.PAUSED]: document.getElementById('overlay-paused'),
        [GAME_STATES.LEVEL_COMPLETE]: document.getElementById('overlay-complete'),
        [GAME_STATES.GAME_OVER]: document.getElementById('overlay-gameover'),
        [GAME_STATES.VICTORY]: document.getElementById('overlay-victory')
      };

      this.btnMute = document.getElementById('btn-mute');
    }

    loadSaveData() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            unlockedLevel: Math.max(1, Math.min(4, parsed.unlockedLevel || 1)),
            completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
            bestScores: parsed.bestScores || {}
          };
        }
      } catch (e) {
        // Ignore storage errors
      }
      return { unlockedLevel: 1, completedLevels: [], bestScores: {} };
    }

    persistSaveData() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData));
      } catch (e) {
        // Ignore storage errors
      }
    }

    bindEvents() {
      // Menu buttons
      document.getElementById('btn-play-start').addEventListener('click', () => {
        this.audio.startAmbient();
        this.totalRunScore = 0;
        this.openLevelInstructions(0);
      });

      document.getElementById('btn-open-levels').addEventListener('click', () => {
        this.audio.startAmbient();
        this.renderLevelSelect();
        this.setState(GAME_STATES.LEVEL_SELECT);
      });

      document.getElementById('btn-open-controls').addEventListener('click', () => {
        this.audio.startAmbient();
        this.openGeneralControls();
      });

      // Level select back
      document.getElementById('btn-levels-back').addEventListener('click', () => {
        this.setState(GAME_STATES.MENU);
      });

      // Instructions screen
      document.getElementById('btn-inst-start').addEventListener('click', () => {
        this.audio.startAmbient();
        this.startLevel(this.currentLevelIndex);
      });

      document.getElementById('btn-inst-back').addEventListener('click', () => {
        if (this.instructionSource === 'levels') {
          this.renderLevelSelect();
          this.setState(GAME_STATES.LEVEL_SELECT);
        } else {
          this.setState(GAME_STATES.MENU);
        }
      });

      // HUD buttons
      this.btnMute.addEventListener('click', () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? '🔇' : '🔊';
      });
      document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
      document.getElementById('btn-restart').addEventListener('click', () => {
        if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
          this.startLevel(this.currentLevelIndex);
        }
      });

      // Pause overlay
      document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
      document.getElementById('btn-pause-restart').addEventListener('click', () => this.startLevel(this.currentLevelIndex));
      document.getElementById('btn-pause-levels').addEventListener('click', () => {
        this.renderLevelSelect();
        this.setState(GAME_STATES.LEVEL_SELECT);
      });
      document.getElementById('btn-pause-menu').addEventListener('click', () => this.setState(GAME_STATES.MENU));

      // Level Complete overlay
      document.getElementById('btn-next-level').addEventListener('click', () => {
        const nextIdx = this.currentLevelIndex + 1;
        if (nextIdx < LEVELS.length) {
          this.openLevelInstructions(nextIdx, 'levels');
        } else {
          this.showVictory();
        }
      });
      document.getElementById('btn-complete-replay').addEventListener('click', () => this.startLevel(this.currentLevelIndex));
      document.getElementById('btn-complete-menu').addEventListener('click', () => this.setState(GAME_STATES.MENU));

      // Game Over overlay
      document.getElementById('btn-retry').addEventListener('click', () => this.startLevel(this.currentLevelIndex));
      document.getElementById('btn-gameover-levels').addEventListener('click', () => {
        this.renderLevelSelect();
        this.setState(GAME_STATES.LEVEL_SELECT);
      });
      document.getElementById('btn-gameover-menu').addEventListener('click', () => this.setState(GAME_STATES.MENU));

      // Final Victory overlay
      document.getElementById('btn-victory-replay').addEventListener('click', () => {
        this.totalRunScore = 0;
        this.openLevelInstructions(0);
      });
      document.getElementById('btn-victory-levels').addEventListener('click', () => {
        this.renderLevelSelect();
        this.setState(GAME_STATES.LEVEL_SELECT);
      });
      document.getElementById('btn-victory-menu').addEventListener('click', () => this.setState(GAME_STATES.MENU));

      // Keyboard input
      window.addEventListener('keydown', (e) => this.handleKeyDown(e));
      window.addEventListener('keyup', (e) => this.handleKeyUp(e));

      // Mouse input on canvas
      this.canvas.addEventListener('mousemove', (e) => {
        this.mouseWorld = this.clientToCanvas(e.clientX, e.clientY);
      });
      this.canvas.addEventListener('mouseleave', () => {
        this.mouseWorld = null;
      });
      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || this.state !== GAME_STATES.PLAYING) return;
        this.audio.startAmbient();
        const pt = this.clientToCanvas(e.clientX, e.clientY);
        this.mouseWorld = pt;
        this.fireShutterDisc(pt);
      });
    }

    clientToCanvas(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * CAVERN_WIDTH,
        y: ((clientY - rect.top) / rect.height) * CAVERN_HEIGHT
      };
    }

    setState(newState) {
      this.state = newState;
      Object.entries(this.overlays).forEach(([key, el]) => {
        if (el) el.classList.toggle('active', key === newState);
      });

      const showHud = [
        GAME_STATES.PLAYING,
        GAME_STATES.PAUSED,
        GAME_STATES.LEVEL_COMPLETE,
        GAME_STATES.GAME_OVER
      ].includes(newState);
      this.hudBar.classList.toggle('hidden', !showHud);

      if (newState !== GAME_STATES.PLAYING) {
        this.input.left = false;
        this.input.right = false;
        this.input.up = false;
        this.input.down = false;
      }
    }

    renderLevelSelect() {
      const grid = document.getElementById('level-grid');
      grid.innerHTML = '';

      LEVELS.forEach((lvl, idx) => {
        const unlocked = lvl.id <= this.saveData.unlockedLevel;
        const completed = this.saveData.completedLevels.includes(lvl.id);
        const best = this.saveData.bestScores[lvl.id];

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `level-card${unlocked ? '' : ' locked'}${completed ? ' completed' : ''}`;
        card.disabled = !unlocked;

        const statusText = !unlocked
          ? 'LOCKED'
          : completed
            ? `CLEARED${best ? ` • ${best}` : ''}`
            : 'UNLOCKED';

        card.innerHTML = `
          <div class="level-card-top">
            <span class="level-card-num">LEVEL ${lvl.id} • ${lvl.difficulty.toUpperCase()}</span>
            <span class="level-card-status">${statusText}</span>
          </div>
          <div class="level-card-title">${lvl.name}</div>
          <div class="level-card-desc">${lvl.description}</div>
        `;

        if (unlocked) {
          card.addEventListener('click', () => {
            this.openLevelInstructions(idx, 'levels');
          });
        }
        grid.appendChild(card);
      });
    }

    openLevelInstructions(levelIndex, source = 'menu') {
      this.currentLevelIndex = levelIndex;
      this.instructionSource = source;
      const lvl = LEVELS[levelIndex];

      document.getElementById('inst-level-badge').textContent = `LEVEL ${lvl.id} OF ${LEVELS.length}`;
      document.getElementById('inst-difficulty-badge').textContent = lvl.difficulty.toUpperCase();
      document.getElementById('inst-title').textContent = lvl.name;
      document.getElementById('inst-objective').textContent = lvl.objective;

      const startBtn = document.getElementById('btn-inst-start');
      startBtn.classList.remove('hidden');
      startBtn.textContent = `Begin Level ${lvl.id}`;

      const grid = document.getElementById('inst-mechanics');
      grid.innerHTML = lvl.instructions
        .map((item) => `<div class="inst-card"><h4>${item.title}</h4><p>${item.text}</p></div>`)
        .join('');

      this.setState(GAME_STATES.INSTRUCTIONS);
    }

    openGeneralControls() {
      this.instructionSource = 'menu';
      document.getElementById('inst-level-badge').textContent = 'FIELD MANUAL';
      document.getElementById('inst-difficulty-badge').textContent = 'MECHANICS';
      document.getElementById('inst-title').textContent = 'Stroboscope & Gravity Guide';
      document.getElementById('inst-objective').textContent = 'Master the Amber-Resin Stroboscope mechanics before descending into the caverns.';
      document.getElementById('btn-inst-start').classList.add('hidden');

      const items = [
        { title: 'Shutter-Disc Flash', text: 'Aim with Mouse Click or press SPACE to shoot a shutter disc at a glowing Stroboscope Node, freezing linked gears.' },
        { title: 'Safe Boarding Gaps', text: 'Freeze a gear when its golden gap aligns with the cyan brackets (+100 freeze, +50 perfect, +100 crossing).' },
        { title: '90° Clockwise Gravity', text: 'Starting in Level 2, every 5th player action rotates gravity 90° clockwise (DOWN → LEFT → UP → RIGHT).' },
        { title: 'Hardening Resin Hazards', text: 'Avoid glowing resin drips and hardened amber patches on platforms — each hit costs 1 health point.' }
      ];

      document.getElementById('inst-mechanics').innerHTML = items
        .map((item) => `<div class="inst-card"><h4>${item.title}</h4><p>${item.text}</p></div>`)
        .join('');

      this.setState(GAME_STATES.INSTRUCTIONS);
    }

    startLevel(levelIndex) {
      this.currentLevelIndex = levelIndex;
      this.level = LEVELS[levelIndex];

      this.player = new Player(this.level.spawn.x, this.level.spawn.y);
      this.gears = this.level.gears.map((g) => new Gear(g));
      this.movingPlatforms = this.level.movingPlatforms.map((mp) => new MovingPlatform(mp));
      this.shutterDiscs = [];
      this.strobeBeams = [];
      this.particles = new ParticleSystem();
      this.floatingTexts = new FloatingTextSystem();

      const bounds = {
        minX: WALL_THICKNESS,
        maxX: CAVERN_WIDTH - WALL_THICKNESS,
        minY: WALL_THICKNESS,
        maxY: CAVERN_HEIGHT - WALL_THICKNESS
      };
      this.resinManager = new ResinManager(this.level.resinSpawners, bounds);

      this.levelScore = 0;
      this.health = this.level.health;
      this.maxHealth = this.level.health;
      this.timeLeft = this.level.timeLimit;
      this.actionsCount = 0;
      this.gravityIdx = 0;
      this.strobeCooldown = 0;
      this.nextSequenceId = 1;
      this.coreActivated = false;
      this.exitOpen = !this.level.isFinalCoreLevel;

      this.shakeTime = 0;
      this.gravityFlashTimer = 0;
      this.bannerTimer = 0;
      this.escapeBannerTimer = 0;
      this.gravityBanner.classList.add('hidden');
      this.escapeBanner.classList.add('hidden');

      this.syncHud();
      this.setState(GAME_STATES.PLAYING);
    }

    togglePause() {
      if (this.state === GAME_STATES.PLAYING) {
        this.setState(GAME_STATES.PAUSED);
      } else if (this.state === GAME_STATES.PAUSED) {
        this.setState(GAME_STATES.PLAYING);
      }
    }

    handleKeyDown(e) {
      const code = e.code;

      if (code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? '🔇' : '🔊';
        return;
      }

      if (code === 'KeyP') {
        if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
          this.togglePause();
        }
        return;
      }

      if (code === 'KeyR') {
        if ([GAME_STATES.PLAYING, GAME_STATES.PAUSED, GAME_STATES.GAME_OVER].includes(this.state)) {
          this.startLevel(this.currentLevelIndex);
        }
        return;
      }

      if (this.state !== GAME_STATES.PLAYING) return;

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
        e.preventDefault();
      }

      this.audio.startAmbient();
      const gravity = GRAVITY_VECTORS[this.gravityIdx];

      if (code === 'ArrowLeft') {
        if (!this.input.left) this.registerPlayerAction();
        this.input.left = true;
        if (gravity.gx > 0) this.player.queueJump();
      } else if (code === 'ArrowRight') {
        if (!this.input.right) this.registerPlayerAction();
        this.input.right = true;
        if (gravity.gx < 0) this.player.queueJump();
      } else if (code === 'ArrowUp') {
        if (!this.input.up) this.registerPlayerAction();
        this.input.up = true;
        if (gravity.gy > 0) this.player.queueJump();
      } else if (code === 'ArrowDown') {
        if (!this.input.down) this.registerPlayerAction();
        this.input.down = true;
        if (gravity.gy < 0) this.player.queueJump();
      } else if (code === 'Space' && !e.repeat) {
        this.fireShutterDisc(null);
      }
    }

    handleKeyUp(e) {
      if (e.code === 'ArrowLeft') this.input.left = false;
      else if (e.code === 'ArrowRight') this.input.right = false;
      else if (e.code === 'ArrowUp') this.input.up = false;
      else if (e.code === 'ArrowDown') this.input.down = false;
    }

    registerPlayerAction() {
      this.actionsCount += 1;
      if (this.level && this.level.gravityShiftEvery > 0) {
        if (this.actionsCount % this.level.gravityShiftEvery === 0) {
          this.rotateGravityClockwise();
        }
      }
    }

    rotateGravityClockwise() {
      this.gravityIdx = (this.gravityIdx + 1) % GRAVITY_VECTORS.length;
      const g = GRAVITY_VECTORS[this.gravityIdx];
      this.audio.playGravityShift();
      this.gravityFlashTimer = 0.5;
      this.shakeTime = 0.25;
      this.shakeIntensity = 7;

      this.gravityBannerText.textContent = `GRAVITY SHIFTED 90° CLOCKWISE → ${g.name}`;
      this.gravityBanner.classList.remove('hidden');
      this.bannerTimer = 2.0;

      this.floatingTexts.add(this.player.cx, this.player.y - 12, `GRAVITY → ${g.name}`, '#ffd166', 1.3);
    }

    findAimNode() {
      if (!this.level || !this.level.nodes.length) return null;
      // Prefer nearest unfrozen or unaligned node, else nearest node overall
      let best = null;
      let bestScore = Infinity;
      for (const node of this.level.nodes) {
        const linked = this.gears.find((g) => node.gearIds.includes(g.id));
        const dist = Math.hypot(node.x - this.player.cx, node.y - this.player.cy);
        const priorityPenalty = linked && linked.sequenceLocked
          ? 2000
          : linked && linked.frozen && linked.aligned
            ? 800
            : 0;
        const score = dist + priorityPenalty;
        if (score < bestScore) {
          bestScore = score;
          best = node;
        }
      }
      return best;
    }

    fireShutterDisc(targetPoint) {
      if (this.strobeCooldown > 0) return;

      this.strobeCooldown = this.strobeCooldownMax;
      this.registerPlayerAction();
      this.audio.playFlash();

      let aimNode = null;
      let tx = this.player.cx + this.player.facingX * 200;
      let ty = this.player.cy + this.player.facingY * 200;

      if (targetPoint) {
        tx = targetPoint.x;
        ty = targetPoint.y;
        // Check if mouse click is aimed near a node's cone/vicinity
        const clickAngle = Math.atan2(ty - this.player.cy, tx - this.player.cx);
        let bestAngleDist = 0.28; // ~16 degrees assist
        for (const node of this.level.nodes) {
          const dClick = Math.hypot(node.x - tx, node.y - ty);
          if (dClick <= node.r + 36) {
            aimNode = node;
            tx = node.x;
            ty = node.y;
            break;
          }
          const nodeAngle = Math.atan2(node.y - this.player.cy, node.x - this.player.cx);
          let diff = Math.abs(clickAngle - nodeAngle);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff < bestAngleDist) {
            bestAngleDist = diff;
            aimNode = node;
          }
        }
      } else {
        aimNode = this.findAimNode();
        if (aimNode) {
          tx = aimNode.x;
          ty = aimNode.y;
        }
      }

      const dx = tx - this.player.cx;
      const dy = ty - this.player.cy;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const speed = 780;

      this.shutterDiscs.push(
        new ShutterDisc(this.player.cx, this.player.cy, (dx / dist) * speed, (dy / dist) * speed, aimNode)
      );
      this.particles.emit(this.player.cx, this.player.cy, '#4ce0d2', 8, 40, 140, 0.35, 2.5);
    }

    activateNode(node) {
      this.particles.emit(node.x, node.y, '#4ce0d2', 18, 60, 220, 0.55, 3.5);

      for (const gid of node.gearIds) {
        const gear = this.gears.find((g) => g.id === gid);
        if (!gear) continue;

        this.strobeBeams.push({
          x1: node.x,
          y1: node.y,
          x2: gear.x,
          y2: gear.y,
          life: 0.38,
          maxLife: 0.38
        });

        const res = gear.triggerStrobe();
        if (res.action === 'unfrozen') {
          this.floatingTexts.add(gear.x, gear.y - gear.r - 12, 'RE-SPINNING!', '#ffd166', 0.9);
          continue;
        }
        if (res.action === 'locked') {
          this.floatingTexts.add(gear.x, gear.y - gear.r - 12, 'CORE LOCKED', '#ffd166', 0.9);
          continue;
        }

        this.audio.playGearFreeze(res.aligned, res.perfect);
        this.particles.emit(
          gear.x,
          gear.y,
          res.aligned ? '#57e389' : '#ff7b7b',
          res.aligned ? 26 : 14,
          70,
          240,
          0.7,
          3.5
        );

        if (res.aligned) {
          if (!gear.freezeScored) {
            gear.freezeScored = true;
            this.addScore(100);
            this.floatingTexts.add(gear.x, gear.y - gear.r - 14, '+100 GEAR FROZEN!', '#57e389', 1.2);
            if (res.perfect) {
              this.addScore(50);
              this.floatingTexts.add(gear.x, gear.y - gear.r - 34, 'PERFECT TIMING! +50', '#ffd166', 1.4);
            }
          } else {
            this.floatingTexts.add(gear.x, gear.y - gear.r - 14, 'ALIGNED!', '#4ce0d2', 1.0);
          }

          // Level 4 Sequential Central Amber Core Logic
          if (this.level.isFinalCoreLevel) {
            if (gear.id === this.nextSequenceId) {
              gear.sequenceLocked = true;
              this.nextSequenceId += 1;
              this.floatingTexts.add(gear.x, gear.y + 18, `CORE CONDUIT ${gear.label} LOCKED!`, '#ffd166', 1.5);
              if (this.nextSequenceId > this.gears.length && !this.coreActivated) {
                this.activateAmberCore();
              }
            } else if (!gear.sequenceLocked) {
              this.floatingTexts.add(
                gear.x,
                gear.y - gear.r - 34,
                `SEQUENCE: FREEZE GEAR ${this.gears[this.nextSequenceId - 1].label} NEXT`,
                '#ff9f43',
                1.5
              );
            }
          }
        } else {
          this.floatingTexts.add(gear.x, gear.y - gear.r - 14, 'MISALIGNED — FLASH AGAIN', '#ff7b7b', 1.15);
        }
      }
    }

    activateAmberCore() {
      this.coreActivated = true;
      this.exitOpen = true;
      this.audio.playCoreActivate();
      this.shakeTime = 0.6;
      this.shakeIntensity = 12;

      // Dramatic escape countdown!
      this.timeLeft = Math.min(this.timeLeft, this.level.core.escapeTime);
      this.resinManager.clear();

      this.escapeBannerText.textContent = 'CENTRAL AMBER CORE AWAKENED! REACH THE TOP ESCAPE PORTAL!';
      this.escapeBanner.classList.remove('hidden');
      this.escapeBannerTimer = 4.0;

      const core = this.level.core;
      this.particles.emit(core.x, core.y, '#ffd166', 55, 90, 340, 1.1, 4.5);
      this.particles.emit(this.level.exit.x, this.level.exit.y, '#4ce0d2', 40, 80, 260, 1.0, 4);
    }

    addScore(pts) {
      this.levelScore += pts;
      this.score += pts;
    }

    damagePlayer() {
      if (this.player.invulnTimer > 0) return;
      this.health -= 1;
      this.player.invulnTimer = 1.25;
      this.audio.playDamage();
      this.shakeTime = 0.35;
      this.shakeIntensity = 11;
      this.particles.emit(this.player.cx, this.player.cy, '#ff5757', 22, 60, 210, 0.55, 3.5);
      this.floatingTexts.add(this.player.cx, this.player.y - 10, '-1 HEALTH', '#ff5757', 1.1);

      if (this.health <= 0) {
        this.health = 0;
        this.triggerGameOver('Hardening amber resin consumed your explorer light.');
      }
    }

    triggerGameOver(reason) {
      this.audio.playGameOver();
      document.getElementById('gameover-reason').textContent = reason;
      document.getElementById('gameover-stats').innerHTML = `
        <div class="stat-row"><span>Level</span><span>${this.level.id} — ${this.level.name}</span></div>
        <div class="stat-row"><span>Level Score</span><span>${this.levelScore}</span></div>
        <div class="stat-row"><span>Total Score</span><span>${this.totalRunScore + this.levelScore}</span></div>
        <div class="stat-row"><span>Actions Taken</span><span>${this.actionsCount}</span></div>
      `;
      this.syncHud();
      this.setState(GAME_STATES.GAME_OVER);
    }

    completeLevel() {
      this.addScore(250);
      this.totalRunScore += this.levelScore;
      this.audio.playLevelComplete();

      if (!this.saveData.completedLevels.includes(this.level.id)) {
        this.saveData.completedLevels.push(this.level.id);
      }
      if (this.level.id >= this.saveData.unlockedLevel && this.level.id < LEVELS.length) {
        this.saveData.unlockedLevel = this.level.id + 1;
      }
      const prevBest = this.saveData.bestScores[this.level.id] || 0;
      if (this.levelScore > prevBest) {
        this.saveData.bestScores[this.level.id] = this.levelScore;
      }
      this.persistSaveData();

      if (this.level.id === LEVELS.length) {
        this.showVictory();
        return;
      }

      document.getElementById('complete-title').textContent = `Level ${this.level.id} Complete!`;
      document.getElementById('complete-subtitle').textContent = `${this.level.name} cleared — Level ${this.level.id + 1} unlocked!`;
      document.getElementById('complete-stats').innerHTML = `
        <div class="stat-row"><span>Completion Bonus</span><span>+250</span></div>
        <div class="stat-row"><span>Level Score</span><span>${this.levelScore}</span></div>
        <div class="stat-row"><span>Total Run Score</span><span>${this.totalRunScore}</span></div>
        <div class="stat-row"><span>Time Remaining</span><span>${Math.ceil(this.timeLeft)}s</span></div>
      `;

      this.syncHud();
      this.setState(GAME_STATES.LEVEL_COMPLETE);
    }

    showVictory() {
      document.getElementById('victory-stats').innerHTML = `
        <div class="stat-row"><span>Final Level Score</span><span>${this.levelScore}</span></div>
        <div class="stat-row"><span>Total Escape Score</span><span>${this.totalRunScore}</span></div>
        <div class="stat-row"><span>Remaining Escape Time</span><span>${Math.ceil(this.timeLeft)}s</span></div>
        <div class="stat-row"><span>Status</span><span>CENTRAL AMBER CORE ESCAPED</span></div>
      `;
      this.setState(GAME_STATES.VICTORY);
    }

    update(dt) {
      if (this.state !== GAME_STATES.PLAYING) return;

      // Timers
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.triggerGameOver(
          this.coreActivated
            ? 'The Amber Cavern collapsed before you reached the Escape Portal!'
            : 'Time expired inside the shifting amber cavern.'
        );
        return;
      }

      if (this.strobeCooldown > 0) this.strobeCooldown = Math.max(0, this.strobeCooldown - dt);
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.gravityFlashTimer > 0) this.gravityFlashTimer = Math.max(0, this.gravityFlashTimer - dt);

      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this.gravityBanner.classList.add('hidden');
      }
      if (this.escapeBannerTimer > 0) {
        this.escapeBannerTimer -= dt;
        if (this.escapeBannerTimer <= 0) this.escapeBanner.classList.add('hidden');
      }

      // Dramatic cavern rumble during Level 4 final escape sequence
      if (this.coreActivated && Math.random() < dt * 2.4) {
        this.shakeTime = Math.max(this.shakeTime, 0.14);
        this.shakeIntensity = Math.max(this.shakeIntensity, 4);
      }

      const gravity = GRAVITY_VECTORS[this.gravityIdx];

      // Moving platforms
      for (const mp of this.movingPlatforms) {
        mp.update(dt);
      }

      // Gears
      for (const g of this.gears) {
        g.update(dt);
      }

      // Update player with gravity-aware collisions
      const bounds = {
        minX: WALL_THICKNESS,
        maxX: CAVERN_WIDTH - WALL_THICKNESS,
        minY: WALL_THICKNESS,
        maxY: CAVERN_HEIGHT - WALL_THICKNESS
      };
      this.player.update(dt, this.input, gravity, this.level.platforms, this.movingPlatforms, this.gears, bounds);

      // Check safe boarding gap crossing bonus (+100)
      for (const g of this.gears) {
        if (g.frozen && g.aligned && !g.crossed) {
          const dist = Math.hypot(this.player.cx - g.x, this.player.cy - g.y);
          if (dist < g.r * 0.56) {
            g.crossed = true;
            this.addScore(100);
            this.audio.playCrossGap();
            this.particles.emit(g.x, g.y, '#ffd166', 20, 60, 190, 0.65, 3);
            this.floatingTexts.add(g.x, g.y - 24, '+100 GAP CROSSED!', '#ffd166', 1.25);
          }
        }
      }

      // Shutter discs update & node collision
      for (let i = this.shutterDiscs.length - 1; i >= 0; i--) {
        const disc = this.shutterDiscs[i];
        disc.update(dt);

        let hitNode = null;
        for (const node of this.level.nodes) {
          const d = Math.hypot(disc.x - node.x, disc.y - node.y);
          if (d <= node.r + disc.r + 6) {
            hitNode = node;
            break;
          }
        }

        if (hitNode) {
          this.activateNode(hitNode);
          this.shutterDiscs.splice(i, 1);
          continue;
        }

        if (
          disc.life <= 0 ||
          disc.x < 0 ||
          disc.x > CAVERN_WIDTH ||
          disc.y < 0 ||
          disc.y > CAVERN_HEIGHT
        ) {
          this.shutterDiscs.splice(i, 1);
        }
      }

      // Strobe beams
      for (let i = this.strobeBeams.length - 1; i >= 0; i--) {
        this.strobeBeams[i].life -= dt;
        if (this.strobeBeams[i].life <= 0) this.strobeBeams.splice(i, 1);
      }

      // Resin hazards
      if (this.level.resinSpawners.length > 0 && !this.coreActivated) {
        this.resinManager.update(dt, gravity, this.level.platforms, this.movingPlatforms);
        if (this.resinManager.checkPlayerHit(this.player)) {
          this.damagePlayer();
          if (this.state !== GAME_STATES.PLAYING) return;
        }
      }

      // Aim reticle indicator for SPACE
      const aimNode = this.findAimNode();
      this.aimTargetNodeId = aimNode ? aimNode.id : null;

      // Particles & floating texts
      this.particles.update(dt);
      this.floatingTexts.update(dt);

      // Check exit portal reach
      if (this.exitOpen) {
        const ex = this.level.exit;
        const distToExit = Math.hypot(this.player.cx - ex.x, this.player.cy - ex.y);
        if (distToExit <= ex.r + 12) {
          this.completeLevel();
          return;
        }
      }

      this.syncHud();
    }

    syncHud() {
      if (!this.level) return;

      this.hudLevel.textContent = `${this.level.id}/4 • ${this.level.name}`;
      this.hudScore.textContent = String(this.totalRunScore + this.levelScore);
      this.hudTime.textContent = `${Math.ceil(this.timeLeft)}s`;
      this.hudTime.style.color = this.timeLeft <= 15 ? '#ff7b7b' : '';

      // Health pips
      let pipsHtml = '';
      for (let i = 0; i < this.maxHealth; i++) {
        pipsHtml += `<span class="health-pip${i >= this.health ? ' lost' : ''}"></span>`;
      }
      this.hudHealth.innerHTML = pipsHtml;

      // Gravity dial & actions
      const g = GRAVITY_VECTORS[this.gravityIdx];
      this.hudGravityDir.textContent = g.name;
      this.gravityArrow.style.transform = `rotate(${g.angleDeg}deg)`;

      if (this.level.gravityShiftEvery > 0) {
        const rem = this.level.gravityShiftEvery - (this.actionsCount % this.level.gravityShiftEvery);
        this.hudActions.textContent = `Actions: ${this.actionsCount} | Shift in ${rem}`;
      } else {
        this.hudActions.textContent = `Actions: ${this.actionsCount} | Shift: OFF`;
      }

      // Stroboscope status
      const readyRatio = 1 - this.strobeCooldown / this.strobeCooldownMax;
      this.hudStrobeBar.style.width = `${Math.round(readyRatio * 100)}%`;
      if (this.strobeCooldown <= 0.01) {
        this.hudStrobeStatus.textContent = 'READY';
        this.hudStrobeStatus.className = 'hud-value status-ready';
      } else {
        this.hudStrobeStatus.textContent = 'RECHARGING';
        this.hudStrobeStatus.className = 'hud-value status-cooldown';
      }

      // Gears & progress
      const doneCount = this.level.isFinalCoreLevel
        ? this.gears.filter((gear) => gear.sequenceLocked).length
        : this.gears.filter((gear) => gear.freezeScored || gear.crossed).length;
      this.hudProgress.textContent = this.level.isFinalCoreLevel
        ? (this.coreActivated ? 'CORE ACTIVE!' : `Seq ${doneCount}/${this.gears.length}`)
        : `${doneCount}/${this.gears.length} Gears`;

      this.hudGearPills.innerHTML = this.gears
        .map((gear) => {
          const cls = gear.sequenceLocked
            ? 'locked'
            : gear.frozen && gear.aligned
              ? 'aligned'
              : gear.frozen
                ? 'frozen'
                : '';
          const tip = gear.sequenceLocked
            ? 'LOCKED'
            : gear.frozen
              ? `${gear.freezeTimer.toFixed(1)}s`
              : 'SPIN';
          return `<span class="gear-pill ${cls}" title="Gear ${gear.label}: ${tip}">${gear.label}</span>`;
        })
        .join('');
    }

    loop(now) {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      this.update(dt);

      if (this.level) {
        this.renderer.render(
          {
            level: this.level,
            player: this.player,
            gears: this.gears,
            movingPlatforms: this.movingPlatforms,
            shutterDiscs: this.shutterDiscs,
            strobeBeams: this.strobeBeams,
            resinManager: this.resinManager,
            particles: this.particles,
            floatingTexts: this.floatingTexts,
            gravity: GRAVITY_VECTORS[this.gravityIdx],
            mouseWorld: this.mouseWorld,
            aimTargetNodeId: this.aimTargetNodeId,
            nextSequenceId: this.nextSequenceId,
            coreActivated: this.coreActivated,
            exitOpen: this.exitOpen,
            shakeTime: this.shakeTime,
            shakeIntensity: this.shakeIntensity,
            gravityFlashTimer: this.gravityFlashTimer
          },
          dt
        );
      }

      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.game = new AmberGame();
  });
})(window);
