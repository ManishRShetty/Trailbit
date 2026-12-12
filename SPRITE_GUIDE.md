# Trailbit — 16-Bit Sprite & Texture Guide

This document lists **where to place your sprite images**, **how to connect them** in code, and **every tile, prop, structure, player, and animal sprite/animation** you need to draw.

---

## 1. Where to Put Your Images

Create a `public/sprites/` folder in the project root:

```text
public/
  sprites/
    tiles.png        (16x16 ground tiles)
    props.png        (16x16 props & 16x32 tall trees)
    structures.png   (32x32 / 32x64 structures)
    player.png       (16x16 player frames)
    animals.png      (16x16 animal frames)
```

> You can use either a few combined sprite sheets (recommended) or individual PNGs per asset. Keep **anti-aliasing / smoothing OFF** when exporting pixel art so edges stay crisp.

---

## 2. How to Connect a Sprite in Code

Open [`src/game/sprites.ts`](src/game/sprites.ts) and find `SPRITE_REGISTRY`.  
Add a `sheet` property to any entry to replace its rectangular placeholder:

```ts
oak_tree: {
  id: 'oak_tree',
  gridSize: 16,
  tileHeight: 2,
  placeholder: { ... },
  sheet: {
    src: '/sprites/props.png', // path under /public
    sx: 0,   // X pixel offset on the sheet
    sy: 0,   // Y pixel offset on the sheet
    sw: 16,  // width in pixels
    sh: 32,  // height in pixels (32 for 2-block-tall trees)
  },
},
```

> **Note:** Currently `drawSprite` renders one static `sheet` slice per key. Once your multi-frame/multi-direction sheets are ready, we can extend `drawSprite` to select `(facing, state, frame)` automatically.

---

## 3. Ground Tiles (`16 × 16 px` each)

| Registry Key | Biome | Notes |
|---|---|---|
| `deep_water` | Ocean | Darker blue water (player swims slowly) |
| `water` | Ocean / Lakes | Lighter shallow water (player swims) |
| `sand` | Beach | Warm shoreline sand |
| `grass` | Meadow | Base green grass |
| `lush_grass` | Meadow / Forest | Richer textured grass |
| `forest_floor` | Forest | Mossy / leaf-strewn ground |
| `desert_sand` | Desert | Golden dunes |
| `snow` | Snowy Woods | Crisp white/blue-tinted snow |
| `ice` | Snowy Woods | Glossy pale-blue ice |
| `stone_path` | Near Cabins | Cobblestone / stepping stones |

---

## 4. Props (`16 × 16 px`, or `16 × 32 px` for 2-block-tall trees)

| Registry Key | Size (px) | Notes |
|---|---|---|
| `oak_tree` | **16 × 32** | 2 blocks tall (trunk on bottom 16×16, canopy on top 16×16) |
| `pine_tree` | **16 × 32** | 2 blocks tall |
| `snow_pine` | **16 × 32** | 2 blocks tall, snow-dusted |
| `flower_patch` | 16 × 16 | Walkable wildflowers |
| `berry_bush` | 16 × 16 | Solid bush with berries (choppable with Axe) |
| `mushroom` | 16 × 16 | Walkable forest mushroom |
| `cactus` | 16 × 16 | Solid desert cactus (choppable with Axe) |
| `rock` | 16 × 16 | Solid boulder (mineable with Pickaxe) |
| `driftwood` | 16 × 16 | Solid beach log (choppable with Axe) |

---

## 5. Structures (`32 × 32 px` or `32 × 64 px`)

| Registry Key | Size (px) | Biome |
|---|---|---|
| `cozy_cabin` | **32 × 64** | Meadow, Snowy Woods (2 blocks tall) |
| `ancient_ruins` | **32 × 64** | Forest, Desert (2 blocks tall) |
| `campfire` | 16 × 16 (or 32 × 32) | Meadow, Beach, Snowy Woods |
| `forest_shrine` | 32 × 32 | Forest |
| `desert_oasis_well` | 32 × 32 | Desert |

---

## 6. Player (`16 × 16 px` per frame)

Recommended sprite sheet layout for `player`:

- **Directions (4 angles):** `down` (front), `up` (back), `left`, `right` *(you can draw `left` and mirror it for `right`)*
- **States / Animations:**
  - `idle`: 1–2 frames per direction
  - `walk`: 2–4 frames per direction
  - `swim`: 2 frames per direction (upper body + water ripple)
  - `tool_swing`: 2 frames per direction for **Knife**, **Axe**, and **Pickaxe** (optional: or reuse one swing pose + separate tool overlay)

---

## 7. Animals (`16 × 16 px` per frame)

**Yes — 4 directions (`down`, `up`, `left`, `right`) are recommended** for a top-down 2D game so animals face the direction they walk, hunt, or flee!

> **Time-saving tip:** You only need to draw **3 angles** (`down`, `up`, and `left`). We can flip `left` horizontally in Canvas (`ctx.scale(-1, 1)`) for `right` automatically.
> *(If you prefer a simpler side-view style like Stardew/Minecraft 2D, 2 directions `left` + `right` also work—just draw `left` and mirror for `right`.)*

### Recommended Sheet Layout per Animal
For each animal, organize rows by direction and columns by state/frame:
- **Rows (Directions):** `down` (front), `up` (back), `left` (side — mirrored for `right`)
- **Columns (States):**
  - `idle`: 1–2 frames
  - `walk / move`: 2–4 frames
  - `attack / pounce` *(for predators/hunters)*: 2 frames
  - `ambush / crouch` *(for `tiger`, `wolf`)*: 1–2 frames
  - `swim` *(for `duck`, `crab`, `turtle`, `penguin`)*: 2 frames
  - `fly / flap` *(for `eagle`, `seagull`, `snow_owl`)*: 2–4 frames

### Full Animal Checklist (20 Species)

| Registry Key | Name | Biome | Role | Needed States |
|---|---|---|---|---|
| `bunny` | Meadow Bunny | Meadow | Prey | `idle`, `hop/move`, `flee` |
| `sheep` | Fluffy Sheep | Meadow | Prey | `idle`, `walk`, `flee` |
| `duck` | Pond Duck | Meadow, Beach, Ocean | Swimmer | `idle`, `walk`, `swim` |
| `snake` | Grass Snake | Meadow, Forest, Desert | Hunter / Prey | `idle`, `slither`, `attack` |
| `mongoose` | Swift Mongoose | Meadow, Desert | Hunter (Tameable) | `idle`, `run`, `attack` |
| `eagle` | Golden Eagle | Meadow, Forest, Desert | Flying Hunter (Tameable) | `perch/idle`, `fly`, `swoop/attack` |
| `fox` | Woodland Fox | Forest | Hunter (Tameable) | `idle`, `walk`, `attack` |
| `deer` | Gentle Deer | Forest | Prey | `idle`, `walk`, `flee/run` |
| `tiger` | Bengal Tiger | Forest | Ambush Predator (Tameable) | `idle`, `prowl/walk`, `ambush/crouch`, `pounce/attack` |
| `boar` | Forest Boar | Forest | Hostile Forager | `idle`, `walk`, `charge/attack` |
| `crab` | Shore Crab | Beach | Swimmer | `idle`, `scuttle`, `swim` |
| `turtle` | Sea Turtle | Beach, Ocean | Swimmer | `idle`, `walk`, `swim` |
| `seagull` | Coastal Seagull | Beach, Ocean | Flying Hunter | `idle`, `fly`, `dive/attack` |
| `desert_lizard` | Sand Gecko | Desert | Prey | `idle`, `scurry`, `flee` |
| `camel` | Desert Camel | Desert | Prey / Neutral | `idle`, `walk` |
| `scorpion` | Dune Scorpion | Desert | Hostile Hunter | `idle`, `scuttle`, `sting/attack` |
| `snow_owl` | Frost Owl | Snowy Woods | Flying Hunter (Tameable) | `idle`, `fly`, `swoop/attack` |
| `arctic_fox` | Arctic Fox | Snowy Woods | Hunter / Prey (Tameable) | `idle`, `walk`, `attack` |
| `wolf` | Timber Wolf | Snowy Woods | Ambush Predator (Tameable) | `idle`, `walk`, `ambush/crouch`, `bite/attack` |
| `penguin` | Snow Penguin | Snowy Woods | Swimmer | `idle`, `waddle`, `swim` |
