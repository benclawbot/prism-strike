# Prism Strike

A scrolling arcade shooter with eleven hand-built missions. The original Breakwater sortie is intact, joined by ten routes from the ice shelves of White Sound to the final carrier at Totality. Move with **WASD** or **arrow keys**; your cannons fire automatically. Hold **Space** to focus your fire. **X** or **Shift** activates Pulse, clearing nearby danger when charged. **Esc** pauses. On touch screens, drag to fly and use the on-screen action controls. Supported phone browsers vibrate briefly when the hull or shield takes a hit; the title screen lets you switch haptics off.

## Campaign

Pick any mission from the title screen. Easy, Normal, Hard and Expert adjust hull, projectile speed, enemy durability and firing cadence. Normal preserves the original Breakwater tuning. Personal bests and mission clears are tracked separately for each difficulty, and the original best is imported into Breakwater / Normal.

Enemy scouts, wings, and heavy ships are joined by fast darts, telegraphed snipers, minelayers, and armored bulwarks. In-flight pickups include shields, hull repairs, a salvage magnet, homing missiles, and temporary overdrive, in addition to the original weapon and Pulse upgrades. Pulse clears enemy fire; grazing shots helps recharge it. The campaign features seven boss firing profiles and eleven environments. The volcanic, glacier, night-city and atoll regions add original photoreal terrain layers in the four `dist/strike-detail-*.webp` assets. Effects include jet exhaust, hot fragments, smoke, and persistent impact glows.

Run the core tests with:

```sh
node checks/strike.test.mjs
node checks/strike-campaign.test.mjs
node checks/strike-progress.test.mjs
node checks/strike-haptics.test.mjs
node checks/strike-interface.test.mjs
python3 checks/strike-view-glsl.py
```

Original cover art is bundled at `dist/strike-key.webp` and was generated using the built-in image tool from the art direction: “A dark cobalt ocean and ivory storm clouds, with a sharply defined titanium delta fighter and twin cyan exhausts; left side in shadow for typography.” The game uses procedural artwork with a Three.js ocean/cloud shader and a GPU-independent canvas layout. The bundled Three.js is MIT-licensed.

Serve `dist/` over HTTP to play locally: `python3 -m http.server 8000 --directory dist`. No third-party resources or gameplay data collection. Progress and best score are saved only in the browser. The prior Prism Descent source remains in the repository history.

## Cover art prompt

Built-in image generation, widescreen output:

> Create the title-screen background art for a premium contemporary 2026 indie top-down scrolling arcade air combat game, landscape widescreen 16:9. NO TEXT, typography, logos, HUD, graphical overlays, borders, readable marks, real military insignia, or pixel art. Imagine a carefully art-directed high-end CGI game keynote cover. Far below are deep cobalt stormwater and sculpted, towering ivory and muted lavender cloudbanks; use atmosphere and sunlight but restrained color grading and ample shadows. In the right half only show one unmistakable original pale titanium futuristic racing fighter with swept foil delta wings, angular intakes, and two short fierce teal exhausts, banked toward the upper right in a top-down oblique view. Opposite it is a remote immense geometric aircraft carrier silhouetted high on the horizon near a sliver of warm sunlight, not a war scene. Confident blade-like silhouettes, fine materials, crisp specular highlights, natural cinematic volumetric lighting, layered scale. Keep the entire left 42 percent dramatically dark deep navy and simple with almost no distinct detail, reserved for text overlay. No magenta neon, no retro synthwave, no CRT, no simplistic vector shapes. Atmospheric and bold, expensive industrial design, motion communicated with slight wash along the sea, ultra-clear aircraft contour.

## Terrain art prompt

Built-in image generation produced the four bundled terrain detail tiles as one atlas. The shipped files are cropped WebP tiles.

> Create ONE visually detailed four-panel texture atlas for a premium top-down scrolling air combat videogame. A square image divided into exactly four equal square quadrants, grid 2 columns by 2 rows, with no visible drawn borders, gutters, labels, text, frame, aircraft, characters, perspective horizon or UI. Every quadrant is a DIFFERENT photorealistic straight-down orthographic satellite-style terrain map, high altitude, no vanishing point, no huge mountains protruding close to viewer. Top-left VOLCANIC: charcoal volcanic rock, hundreds of tiny finely textured fractures, branching thin molten copper and amber flows with subtle emissive glow, basalt ridge shelves, dark open center, organized/geologically plausible. Top-right GLACIER: sculpted blue-grey ice shelf, detailed deep blue crevasses, drifting slate-grey sea ice slab detail, turbulent cold water, carve a mostly dark navy central channel. Bottom-left NIGHT CITY: steep orthographic night aerial view of a futuristic coastal industrial harbor, complex rectilinear docks, layered seawalls, detailed tiny port buildings and roads lit with warm amber lamps and selective cyan industrial lighting, mostly black open water center, tasteful faint cloud wisps, not neon grid or pixel art. Bottom-right ATOLL: aerial South Pacific coral reef at high altitude with incredibly detailed coral fringes and small tropical keys along both sides, cyan sunlit shallow reef edges over cobalt sea, mostly dark teal/navy water down the middle. Across each panel, keep the exact horizontal CENTER third mostly dark and relatively calm so bright aircraft and bullets remain readable; pack environmental realism and fine grain on the sides without making the whole panel bright. Filmic shadows, 2026 realistic materials. No titles, UI, graphics or pixel art.
