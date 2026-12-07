(function (global) {
  'use strict';

  const CAVERN_WIDTH = 1200;
  const CAVERN_HEIGHT = 660;
  const WALL_THICKNESS = 24;

  const LEVELS = [
    {
      id: 1,
      name: 'Amber Awakening',
      subtitle: 'Tutorial — Learn the Stroboscope Mechanic',
      difficulty: 'Tutorial',
      description: 'Two slow-spinning gears guard the outer amber chamber. Flash shutter discs at the glowing stroboscope nodes to freeze each gear when its golden boarding gap aligns.',
      objective: 'Freeze both gears at their safe boarding gaps and cross to the Exit Portal.',
      health: 4,
      timeLimit: 120,
      gravityShiftEvery: 0,
      isFinalCoreLevel: false,
      theme: {
        bgTop: '#190f07',
        bgBottom: '#0b0603',
        crystalHue: '#f5a623',
        glowHue: 'rgba(245, 166, 35, 0.14)',
        stoneFill: '#2b1b10',
        stoneBorder: '#6e4522'
      },
      spawn: { x: 85, y: 500 },
      exit: { x: 1090, y: 362, r: 30 },
      instructions: [
        { title: 'Flash Shutter Discs', text: 'Press SPACE or CLICK toward a glowing Stroboscope Node (N1, N2) to fire a shutter disc.' },
        { title: 'Align Boarding Gaps', text: 'Freeze a gear when its golden gap aligns with the horizontal cyan brackets.' },
        { title: 'Cross Safely', text: 'Frozen aligned gears form a solid bridge across the chasm (+100 pts per crossing).' },
        { title: 'Safe Training Chamber', text: 'No resin drips or gravity shifts in Level 1 — master your timing!' }
      ],
      hints: [
        { x: 165, y: 420, text: '1. SPACE or CLICK Node N1 to flash!' },
        { x: 408, y: 362, text: '2. Freeze when gap matches brackets' },
        { x: 792, y: 302, text: '3. Repeat on Gear 2 to reach Exit →' }
      ],
      platforms: [
        { x: 24, y: 540, w: 300, h: 96 },
        { x: 215, y: 472, w: 112, h: 68 },
        { x: 375, y: 24, w: 66, h: 362 },
        { x: 375, y: 544, w: 66, h: 92 },
        { x: 492, y: 472, w: 218, h: 164 },
        { x: 590, y: 412, w: 118, h: 60 },
        { x: 759, y: 24, w: 66, h: 300 },
        { x: 759, y: 486, w: 66, h: 150 },
        { x: 878, y: 412, w: 298, h: 224 }
      ],
      movingPlatforms: [],
      gears: [
        {
          id: 1,
          label: 'G1',
          x: 408,
          y: 465,
          r: 78,
          innerR: 50,
          speed: 0.95,
          initialAngle: 0.9,
          targetAngleDeg: 0,
          gapHalfDeg: 28,
          perfectDeg: 9,
          freezeDuration: 4.8
        },
        {
          id: 2,
          label: 'G2',
          x: 792,
          y: 405,
          r: 78,
          innerR: 50,
          speed: -1.15,
          initialAngle: 2.1,
          targetAngleDeg: 0,
          gapHalfDeg: 26,
          perfectDeg: 8,
          freezeDuration: 4.5
        }
      ],
      nodes: [
        { id: 'N1', x: 295, y: 330, r: 20, gearIds: [1] },
        { id: 'N2', x: 650, y: 265, r: 20, gearIds: [2] }
      ],
      resinSpawners: []
    },

    {
      id: 2,
      name: 'Resin Rising',
      subtitle: 'Environmental Hazards & Shifting Gravity',
      difficulty: 'Medium',
      description: 'Hot amber resin drips from the cavern ceiling and hardens into crystalline hazards. Every 5th player action shifts gravity 90° clockwise!',
      objective: 'Adapt to 90° gravity shifts, dodge hardening resin drips, and freeze both gears.',
      health: 4,
      timeLimit: 145,
      gravityShiftEvery: 5,
      isFinalCoreLevel: false,
      theme: {
        bgTop: '#211106',
        bgBottom: '#0d0602',
        crystalHue: '#ff921c',
        glowHue: 'rgba(255, 146, 28, 0.16)',
        stoneFill: '#331d0e',
        stoneBorder: '#874f1f'
      },
      spawn: { x: 80, y: 525 },
      exit: { x: 1095, y: 270, r: 30 },
      instructions: [
        { title: '90° Clockwise Gravity', text: 'Every 5 actions (moves or flashes) rotates gravity clockwise: DOWN → LEFT → UP → RIGHT.' },
        { title: 'Hardening Resin Drips', text: 'Glowing ceiling drips fall with gravity and harden on ledges. Touching resin costs 1 health.' },
        { title: 'Tighter Boarding Windows', text: 'Gears spin faster with smaller gaps. Watch the HUD gravity dial before you jump!' },
        { title: 'Directional Controls', text: 'Arrow keys always push in screen directions — press opposite to gravity to jump.' }
      ],
      hints: [
        { x: 180, y: 120, text: 'Gravity shifts every 5 actions!' }
      ],
      platforms: [
        { x: 24, y: 575, w: 325, h: 61 },
        { x: 185, y: 495, w: 140, h: 24 },
        { x: 24, y: 430, w: 120, h: 24 },
        { x: 215, y: 425, w: 125, h: 24 },
        { x: 24, y: 250, w: 150, h: 24 },
        { x: 195, y: 155, w: 145, h: 24 },

        { x: 396, y: 24, w: 64, h: 314 },
        { x: 396, y: 498, w: 64, h: 138 },

        { x: 510, y: 425, w: 225, h: 24 },
        { x: 535, y: 550, w: 175, h: 24 },
        { x: 530, y: 320, w: 175, h: 24 },
        { x: 525, y: 185, w: 185, h: 24 },

        { x: 783, y: 24, w: 64, h: 211 },
        { x: 783, y: 395, w: 64, h: 241 },

        { x: 898, y: 320, w: 278, h: 26 },
        { x: 930, y: 165, w: 180, h: 24 },
        { x: 930, y: 485, w: 180, h: 24 }
      ],
      movingPlatforms: [],
      gears: [
        {
          id: 1,
          label: 'G1',
          x: 428,
          y: 418,
          r: 78,
          innerR: 50,
          speed: 1.65,
          initialAngle: 0.4,
          targetAngleDeg: 0,
          gapHalfDeg: 22,
          perfectDeg: 7,
          freezeDuration: 3.8
        },
        {
          id: 2,
          label: 'G2',
          x: 815,
          y: 315,
          r: 78,
          innerR: 50,
          speed: -1.95,
          initialAngle: 1.8,
          targetAngleDeg: 0,
          gapHalfDeg: 20,
          perfectDeg: 6.5,
          freezeDuration: 3.6
        }
      ],
      nodes: [
        { id: 'N1', x: 265, y: 315, r: 20, gearIds: [1] },
        { id: 'N2', x: 645, y: 115, r: 20, gearIds: [2] }
      ],
      resinSpawners: [
        { posRatio: 0.17, minInterval: 2.9, maxInterval: 4.1, phase: 0.8 },
        { posRatio: 0.51, minInterval: 2.7, maxInterval: 3.8, phase: 1.9 },
        { posRatio: 0.84, minInterval: 3.0, maxInterval: 4.2, phase: 2.6 }
      ]
    },

    {
      id: 3,
      name: 'Gravity Collapse',
      subtitle: 'Three Gears, Moving Platforms & Unpredictable Resin',
      difficulty: 'Hard',
      description: 'Three high-speed stroboscope gears, moving mechanical lifts, narrow boarding gaps, and erratic resin storms test your planning.',
      objective: 'Use moving platforms, plan your gear freeze order, and pass through all 3 gears.',
      health: 3,
      timeLimit: 155,
      gravityShiftEvery: 5,
      isFinalCoreLevel: false,
      theme: {
        bgTop: '#1c0c13',
        bgBottom: '#0a0507',
        crystalHue: '#ff6f2c',
        glowHue: 'rgba(255, 111, 44, 0.16)',
        stoneFill: '#2c171b',
        stoneBorder: '#7d3a30'
      },
      spawn: { x: 80, y: 505 },
      exit: { x: 1105, y: 512, r: 30 },
      instructions: [
        { title: 'Three Gear Gauntlet', text: 'Notice Gear 3 is aligned VERTICALLY (90°) — freeze it vertically to drop or climb into the Exit chamber.' },
        { title: 'Moving Mechanical Lifts', text: 'Ride oscillating brass platforms across vertical shafts in any gravity orientation.' },
        { title: 'Erratic Resin Patterns', text: 'Four unstable resin vents drip at unpredictable intervals with only 3 health.' },
        { title: 'Precision Bonus', text: 'Freeze gears near exact center alignment for +50 Perfect Timing bonus points.' }
      ],
      hints: [],
      platforms: [
        { x: 24, y: 560, w: 260, h: 76 },
        { x: 165, y: 485, w: 115, h: 22 },
        { x: 45, y: 425, w: 115, h: 22 },
        { x: 40, y: 260, w: 135, h: 22 },
        { x: 140, y: 140, w: 130, h: 22 },

        { x: 328, y: 24, w: 60, h: 382 },
        { x: 328, y: 554, w: 60, h: 82 },

        { x: 432, y: 485, w: 160, h: 22 },
        { x: 435, y: 210, w: 165, h: 22 },
        { x: 435, y: 105, w: 160, h: 22 },

        { x: 655, y: 24, w: 60, h: 107 },
        { x: 655, y: 279, w: 60, h: 357 },

        { x: 760, y: 210, w: 130, h: 22 },
        { x: 1045, y: 155, w: 131, h: 22 },

        { x: 715, y: 395, w: 161, h: 60 },
        { x: 1024, y: 395, w: 152, h: 60 },

        { x: 745, y: 560, w: 431, h: 26 },
        { x: 735, y: 495, w: 110, h: 20 }
      ],
      movingPlatforms: [
        { x: 468, y: 340, w: 100, h: 20, ax: 468, ay: 435, bx: 468, by: 245, speed: 78 },
        { x: 910, y: 265, w: 105, h: 20, ax: 895, ay: 265, bx: 1055, by: 265, speed: 98 }
      ],
      gears: [
        {
          id: 1,
          label: 'G1',
          x: 358,
          y: 480,
          r: 72,
          innerR: 46,
          speed: 2.15,
          initialAngle: 0.5,
          targetAngleDeg: 0,
          gapHalfDeg: 18,
          perfectDeg: 6,
          freezeDuration: 3.3
        },
        {
          id: 2,
          label: 'G2',
          x: 685,
          y: 205,
          r: 72,
          innerR: 46,
          speed: -2.45,
          initialAngle: 1.2,
          targetAngleDeg: 0,
          gapHalfDeg: 18,
          perfectDeg: 6,
          freezeDuration: 3.1
        },
        {
          id: 3,
          label: 'G3',
          x: 950,
          y: 425,
          r: 72,
          innerR: 46,
          speed: 2.75,
          initialAngle: 0.2,
          targetAngleDeg: 90,
          gapHalfDeg: 17,
          perfectDeg: 5.5,
          freezeDuration: 3.0
        }
      ],
      nodes: [
        { id: 'N1', x: 215, y: 340, r: 20, gearIds: [1] },
        { id: 'N2', x: 515, y: 145, r: 20, gearIds: [2] },
        { id: 'N3', x: 825, y: 105, r: 20, gearIds: [3] }
      ],
      resinSpawners: [
        { posRatio: 0.14, minInterval: 2.0, maxInterval: 3.5, phase: 0.5 },
        { posRatio: 0.43, minInterval: 1.9, maxInterval: 3.4, phase: 1.4 },
        { posRatio: 0.68, minInterval: 2.1, maxInterval: 3.6, phase: 2.2 },
        { posRatio: 0.89, minInterval: 2.0, maxInterval: 3.3, phase: 0.9 }
      ]
    },

    {
      id: 4,
      name: 'The Amber Core',
      subtitle: 'Final Challenge — Sequential Resonance & Escape',
      difficulty: 'Extreme',
      description: 'Four ultra-fast interconnected gears surround the Central Amber Core. Freeze Gears I → II → III → IV in exact sequence at their boarding gaps to awaken the Core and escape!',
      objective: 'Freeze Gears I → II → III → IV in sequence to activate the Central Amber Core, then reach the Escape Portal!',
      health: 3,
      timeLimit: 180,
      gravityShiftEvery: 5,
      isFinalCoreLevel: true,
      core: { x: 600, y: 315, r: 36, escapeTime: 22 },
      theme: {
        bgTop: '#240f04',
        bgBottom: '#070301',
        crystalHue: '#ffd166',
        glowHue: 'rgba(255, 209, 102, 0.18)',
        stoneFill: '#331c0d',
        stoneBorder: '#a36424'
      },
      spawn: { x: 587, y: 550 },
      exit: { x: 600, y: 98, r: 32 },
      instructions: [
        { title: 'Core Sequence I → II → III → IV', text: 'Freeze each gear aligned in order (I, then II, then III, then IV) to lock its conduit into the Central Amber Core.' },
        { title: 'Ultra-Fast Strobe Timing', text: 'Gears spin rapidly with narrow boarding gaps. Freezing out of order still pauses the gear, but won’t lock the Core!' },
        { title: 'Moving Shafts & Resin Storm', text: 'Use both oscillating lifts and multi-wall ledges to survive shifting gravity and 5 resin vents.' },
        { title: 'Final Escape Sequence', text: 'Once all 4 gears lock in sequence, the Central Amber Core awakens — race to the top Escape Portal before collapse!' }
      ],
      hints: [
        { x: 600, y: 248, text: 'Lock Gears I → II → III → IV in sequence!' }
      ],
      platforms: [
        // Center & Core column
        { x: 470, y: 595, w: 260, h: 41 },
        { x: 525, y: 360, w: 150, h: 26 },
        { x: 505, y: 148, w: 190, h: 22 },
        { x: 555, y: 475, w: 90, h: 20 },

        // Left quadrant
        { x: 24, y: 550, w: 210, h: 24 },
        { x: 185, y: 450, w: 135, h: 22 },
        { x: 24, y: 330, w: 175, h: 24 },
        { x: 185, y: 195, w: 140, h: 22 },
        { x: 24, y: 130, w: 155, h: 24 },

        // Right quadrant
        { x: 966, y: 550, w: 210, h: 24 },
        { x: 880, y: 450, w: 135, h: 22 },
        { x: 1001, y: 330, w: 175, h: 24 },
        { x: 875, y: 195, w: 140, h: 22 },
        { x: 1021, y: 130, w: 155, h: 24 }
      ],
      movingPlatforms: [
        { x: 375, y: 330, w: 95, h: 20, ax: 375, ay: 485, bx: 375, by: 175, speed: 95 },
        { x: 730, y: 330, w: 95, h: 20, ax: 730, ay: 175, bx: 730, by: 485, speed: 95 }
      ],
      gears: [
        {
          id: 1,
          label: 'I',
          x: 255,
          y: 490,
          r: 66,
          innerR: 42,
          speed: 2.55,
          initialAngle: 0.3,
          targetAngleDeg: 0,
          gapHalfDeg: 16,
          perfectDeg: 5.5,
          freezeDuration: 3.0
        },
        {
          id: 2,
          label: 'II',
          x: 255,
          y: 165,
          r: 66,
          innerR: 42,
          speed: -2.85,
          initialAngle: 1.5,
          targetAngleDeg: 0,
          gapHalfDeg: 16,
          perfectDeg: 5.5,
          freezeDuration: 2.9
        },
        {
          id: 3,
          label: 'III',
          x: 945,
          y: 165,
          r: 66,
          innerR: 42,
          speed: 3.1,
          initialAngle: 0.9,
          targetAngleDeg: 0,
          gapHalfDeg: 15,
          perfectDeg: 5.0,
          freezeDuration: 2.8
        },
        {
          id: 4,
          label: 'IV',
          x: 945,
          y: 490,
          r: 66,
          innerR: 42,
          speed: -3.35,
          initialAngle: 2.4,
          targetAngleDeg: 0,
          gapHalfDeg: 15,
          perfectDeg: 5.0,
          freezeDuration: 2.7
        }
      ],
      nodes: [
        { id: 'N1', x: 115, y: 415, r: 20, gearIds: [1] },
        { id: 'N2', x: 115, y: 235, r: 20, gearIds: [2] },
        { id: 'N3', x: 1085, y: 235, r: 20, gearIds: [3] },
        { id: 'N4', x: 1085, y: 415, r: 20, gearIds: [4] }
      ],
      resinSpawners: [
        { posRatio: 0.13, minInterval: 2.0, maxInterval: 3.2, phase: 0.4 },
        { posRatio: 0.32, minInterval: 2.1, maxInterval: 3.3, phase: 1.6 },
        { posRatio: 0.50, minInterval: 2.2, maxInterval: 3.4, phase: 2.3 },
        { posRatio: 0.68, minInterval: 2.1, maxInterval: 3.3, phase: 1.1 },
        { posRatio: 0.87, minInterval: 2.0, maxInterval: 3.2, phase: 2.8 }
      ]
    }
  ];

  global.AmberLevels = {
    CAVERN_WIDTH,
    CAVERN_HEIGHT,
    WALL_THICKNESS,
    LEVELS
  };
})(window);
