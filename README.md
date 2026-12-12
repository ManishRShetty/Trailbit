<p align="center">
  <img src="./public/trailbitlogo.png" alt="Trailbit Logo" width="120" />
</p>

# Trailbit

**Trailbit** is an infinite, procedurally generated 2D top-down exploration and survival game built with **Next.js**, **TypeScript**, **Tailwind CSS**, and **HTML5 Canvas 2D**.

Inspired by classic 16-bit top-down adventures and open-world sandbox exploration, Trailbit generates an endless seeded world of biomes, structures, tall 2.5D-layered trees, and a living wildlife ecosystem—playable seamlessly on both desktop and mobile browsers.

---

## Features

### Infinite Seeded World Generation
- **Deterministic Procedural Chunks:** Generates `16×16` tile chunks on demand using 2D Fractal Brownian Motion (FBM) noise for elevation, moisture, and temperature. Any seed string always produces the exact same world.
- **6 Biomes:** Open Ocean, Sunlit Beach, Cozy Meadow, Whispering Forest, Golden Dunes, and Snowy Woods.
- **5 Structures:** Cozy Cabins, Traveler Campfires, Ancient Ruins, Forest Shrines, and Desert Oasis Wells.
- **2.5D Y-Sorted Depth:** Trees (`oak_tree`, `pine_tree`, `snow_pine`) and large structures render **2 blocks tall** with Y-sorted layering so you walk behind canopies and in front of trunks.
- **Swimming:** Swim across shallow water (`0.42×` speed) and deep water (`0.30×` speed) with animated water ripples.

### Living Wildlife Ecosystem (20 Species)
Animals interact with each other dynamically across biomes:
- **Ambush Predators:** `Bengal Tiger` and `Timber Wolf` crouch and wait in **AMBUSH** before pouncing on nearby prey (`Gentle Deer`, `Forest Boar`, `Fluffy Sheep`, `Arctic Fox`).
- **Active Hunters:** `Swift Mongoose` hunts `Grass Snake` and `Dune Scorpion`; `Golden Eagle` hunts `Grass Snake`, `Meadow Bunny`, and `Sand Gecko`; `Woodland Fox` hunts `Meadow Bunny` and `Pond Duck`; `Coastal Seagull` hunts `Shore Crab`.
- **Prey & Swimmers:** Prey species detect nearby hunters and **FLEE**, while aquatic/coastal animals (`Pond Duck`, `Shore Crab`, `Sea Turtle`, `Snow Penguin`) swim naturally.

### Two Game Modes
- **Explorer Mode:** Peaceful exploration—wild animals will not attack you. Focus on discovering biomes, structures, and wildlife for your Discovery Log.
- **Survival Mode:**
  - Hostile predators attack if you get too close.
  - **Tools Hotbar (`1`–`3`):**
    1. **Knife (`🔪`):** Hunt prey for Meat and fight hostile predators.
    2. **Axe (`🪓`):** Chop down trees, bushes, driftwood, and cacti blocking your path *(works in both modes)*.
    3. **Pickaxe (`⛏️`):** Mine rocks blocking your path *(works in both modes)*.
  - **Taming & Friendship Bar:** Feed Meat to tameable predators (`Bengal Tiger`, `Timber Wolf`, `Woodland Fox`, `Arctic Fox`, `Swift Mongoose`, `Golden Eagle`, `Frost Owl`). Their friendship bar decays slowly until it reaches `100/100`—once permanently tamed (`♥ TAMED`), they follow you across the infinite world and fight off hostile animals to protect you.

### Persistence & Discovery Log
- **Discovery Log:** Tracks all 6 biomes, 5 structures, and 20 animal species with descriptions and predator traits.
- **Auto-Save:** World seed, player position, mode, HP, meat count, tamed companions, and discoveries are saved automatically in `localStorage`.

---

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Move | `WASD` or `Arrow Keys` | On-screen D-pad |
| Sprint *(on land)* | Hold `Shift` | — |
| Switch Tool | `1` (Knife), `2` (Axe), `3` (Pickaxe) | Tap tool pill in HUD |
| Use Equipped Tool | `F` | `Knife` / `Axe` / `Pick` button |
| Talk / Inspect / Feed Meat | `E` or `Space` | `Talk` / `Feed/Talk` button |
| Eat Meat (`+25 HP`) | `H` or click Meat pill | Tap Meat pill |

---

## Custom 16-Bit Sprites

By default, Trailbit renders color-coded rectangular placeholders (toggleable via `Labels: On/Off` in the HUD) backed by a sprite registry so you can swap in your own 16-bit pixel art without changing any game or world-gen code.

See **[SPRITE_GUIDE.md](./SPRITE_GUIDE.md)** for:
- Where to place PNG sprite sheets (`public/sprites/`)
- How to wire `sheet` coordinates in `src/game/sprites.ts`
- The complete checklist of tiles, 2-block-tall trees, structures, player animations, and all 20 animal states/angles

---

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router)
- **Language:** TypeScript
- **UI & Styling:** React 19, Tailwind CSS 4
- **Rendering:** Native HTML5 Canvas 2D (`imageSmoothingEnabled = false` for crisp pixel scaling)

---

## Project Structure

```text
src/
  app/
    layout.tsx                 # Page metadata & fonts
    page.tsx                   # Main entry rendering GameView
    globals.css                # Tailwind CSS styles
  components/
    GameView.tsx               # Game loop, canvas renderer, HUD, tools & survival logic
    TouchControls.tsx          # Mobile D-pad & action buttons
    DiscoveryLogModal.tsx      # Explorer's Discovery Log modal
  game/
    types.ts                   # Core types (Biomes, Tiles, Entities, Tools, SaveState)
    noise.ts                   # Seeded PRNG, 2D value noise & FBM
    biomes.ts                  # Biome classification, catalogs & combat/taming stats
    worldGen.ts                # Infinite 16x16 chunk generator
    ecology.ts                 # Animal AI (ambush, hunt, flee, attack, tamed follow/protect)
    sprites.ts                 # Sprite registry, placeholder renderer, overlays & swing arcs
    storage.ts                 # localStorage save/load helpers
SPRITE_GUIDE.md                # Full 16-bit sprite sheet & animation checklist
```

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

3. **Lint & production build:**
   ```bash
   npm run lint
   npm run build
   ```
