# AMBER-RESIN STROBOSCOPE – 4 LEVEL GAME DEVELOPMENT PROMPT

## 1. Game Overview

Develop a complete, playable 2D arcade puzzle game based on the **Amber-Resin Stroboscope** core mechanic.

- **Genre:** Arcade / Puzzle
- **Core Mechanic:** Flash-driven Stroboscope
- **Game Type:** 2D Single-Screen Game
- **Number of Levels:** 4
- **Difficulty:** Medium to Hard
- **Technology:** HTML5 Canvas, CSS3 and JavaScript
- **Visual Theme:** Mysterious fossilized amber caverns with glowing golden resin, ancient gears and dark underground environments.

## 2. Game Description

The player explores fossilized amber caverns containing ancient mechanical stroboscope systems.

The player must flash shutter discs toward amber-resin stroboscope mechanisms to temporarily freeze fast-spinning gears.

The gears must be frozen at the correct moment when their safe boarding gaps align with the player's path.

Additional challenges include:
- Gravity shifts 90 degrees clockwise after every fifth player action.
- Hardening resin drips that can damage or trap the player.
- Moving mechanical obstacles.
- Increasing gear rotation speeds.
- Limited timing windows.

The player must successfully navigate all four levels to escape the amber caverns.

## 3. Four Game Levels

### LEVEL 1 – Amber Awakening (Tutorial)

**Focus:** Learn the basic stroboscope mechanic.

- Create a single-screen fossilized amber cavern.
- Introduce a two-node stroboscope mechanism.
- Display two fast-spinning mechanical gears.
- Allow the player to flash shutter discs toward the stroboscope.
- Freezing a gear must reveal its safe boarding gap.
- No active hardening resin drips.
- No dangerous moving obstacles.
- Keep the gear speed slow.
- Display simple instructions for new players.

**Objective:** Learn to flash the shutter discs and freeze both gears at their safe boarding gaps to reach the exit.

### LEVEL 2 – Resin Rising

**Focus:** Introduce environmental hazards and timing pressure.

- Increase gear rotation speed.
- Introduce moving hardening resin drips.
- Resin drips must fall from the cavern ceiling.
- Contact with hardening resin reduces player health.
- Introduce more challenging stroboscope timing.
- Make safe boarding gaps smaller.
- Activate the 90-degree clockwise gravity shift after every fifth player action.
- Display a visual indicator whenever gravity changes.

**Objective:** Freeze the spinning gears at their safe boarding gaps while avoiding falling resin drips and adapting to gravity changes.

### LEVEL 3 – Gravity Collapse

**Focus:** Combine multiple mechanics with challenging obstacle patterns.

- Introduce three stroboscope-controlled gear mechanisms.
- Increase gear rotation speed significantly.
- Add unpredictable hardening resin drip patterns.
- Introduce moving mechanical platforms.
- Make gravity shift after every fifth player action.
- Add narrow safe boarding gaps.
- Require the player to plan the order of gear freezing.
- Introduce limited player health.
- Add bonus points for precise flash timing.

**Objective:** Navigate all three gear mechanisms, use the shutter discs strategically, avoid resin hazards and reach the exit.

### LEVEL 4 – The Amber Core (Final Challenge)

**Focus:** Ultimate stroboscope and gravity challenge.

- Create the most difficult fossilized amber cavern environment.
- Introduce four interconnected gear mechanisms.
- Use extremely fast gear rotation.
- Add multiple moving hardening resin drips.
- Introduce complex moving platforms and narrow boarding gaps.
- Gravity shifts 90 degrees clockwise after every fifth player action.
- Combine multiple hazards simultaneously.
- Require precise shutter-disc timing.
- Add a final central amber-core mechanism.
- The final mechanism must be activated by correctly freezing the gears in sequence.
- Add a dramatic final escape sequence.

**Objective:** Successfully freeze all four gears at their safe boarding gaps, activate the central amber core and escape the cavern.

## 4. Player Controls

Implement the following controls:

- SPACE: Flash shutter disc.
- LEFT ARROW: Move left.
- RIGHT ARROW: Move right.
- UP ARROW: Move upward.
- DOWN ARROW: Move downward.
- MOUSE CLICK: Aim and flash shutter disc.
- P: Pause game.
- R: Restart current level.

Include on-screen control instructions.

## 5. Core Game Mechanics

### Stroboscope Mechanism
- The player sends a flash toward the stroboscope nodes.
- The flash activates the shutter mechanism.
- Connected spinning gears temporarily freeze.
- The player must freeze gears when their safe boarding gaps align correctly.
- Gears resume spinning after a short duration.

### Gravity System
- Gravity rotates 90 degrees clockwise after every fifth player action.
- Update the player's movement direction according to the new gravity.
- Rotate the gravity indicator visually.
- Ensure collision detection works correctly after every gravity shift.

### Resin Hazard System
- Resin drips fall from above.
- Resin hardens when it reaches the ground or platforms.
- Contact with resin damages the player.
- Remove or reset resin hazards after appropriate intervals.

## 6. HUD and Interface

Display:
- Current level.
- Player health.
- Score.
- Remaining time.
- Number of actions performed.
- Gravity direction indicator.
- Stroboscope activation status.
- Gear freeze status.
- Level completion progress.
- Pause button.
- Restart button.

## 7. Scoring System

- Successfully freezing a gear: +100 points.
- Perfect timing: +50 bonus points.
- Successfully crossing a safe boarding gap: +100 points.
- Completing a level: +250 points.
- Collision with resin: Lose one health point.
- Running out of health: Game Over.

## 8. Game States

Implement:
1. Main Menu.
2. Level Selection.
3. Level Instructions.
4. Playing.
5. Paused.
6. Level Completed.
7. Game Over.
8. Final Victory.

Unlock the next level only after successfully completing the current level.

## 9. Visual and Audio Design

- Dark underground amber cavern backgrounds.
- Glowing golden-orange resin.
- Detailed ancient mechanical gears.
- Animated shutter-disc flashes.
- Visible stroboscope light beams.
- Smooth 90-degree gravity rotation effects.
- Resin dripping and hardening animations.
- Particle effects when gears freeze.
- Screen shake for dangerous collisions.
- Atmospheric background sound effects.
- Distinct sound effects for successful flashes and gravity shifts.

## 10. Technical Requirements

- Use HTML5 Canvas for 2D rendering.
- Use JavaScript for gameplay logic.
- Use CSS for interface design.
- Implement custom player and gear state variables.
- Implement accurate sprite collision detection.
- Use requestAnimationFrame for smooth animation.
- Create separate configurations for all four levels.
- Implement keyboard and mouse input.
- Ensure gravity changes affect movement and collision detection.
- Add functional pause and instant restart.
- Ensure all four levels are playable.
- Make the game responsive for desktop screens.

## 11. Final Deliverables

Create a complete working game, not just a visual prototype.

The game must include:
- Four distinct playable levels.
- Functional shutter-disc flash mechanics.
- Gear freezing and safe boarding gaps.
- 90-degree clockwise gravity shifts.
- Hardening resin hazards.
- Increasing difficulty across levels.
- Score and health tracking.
- Win and lose conditions.
- Instant restart functionality.

Make every level visually distinct and ensure that the game mechanics work correctly.

The final level should provide a challenging and satisfying ending.

**GAME TITLE: AMBER-RESIN STROBOSCOPE**

**TAGLINE: FLASH THE GEARS. DEFY GRAVITY. ESCAPE THE AMBER CAVERN.**
