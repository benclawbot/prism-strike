# Prism Strike

![Prism Strike · Project House](assets/project-house-cover.webp)


A scrolling arcade shooter with eleven hand-built missions. The original Breakwater sortie is intact, joined by ten routes from the ice shelves of White Sound to the final carrier at Totality. Move with **WASD** or **arrow keys**; your cannons fire automatically. Hold **Space** to focus your fire. **X** or **Shift** activates Pulse, clearing nearby danger when charged. **Esc** pauses. On touch screens, drag to fly and use the on-screen action controls. Supported phone browsers vibrate briefly when the hull or shield takes a hit; the title screen lets you switch haptics off.

## Flight audio and encounter update

Sound starts with **Launch mission**, not on the title screen. **Sound off** sticks across reloads; pausing or leaving the game stops the music. Tracks stream from the game host and effects load after a deliberate interaction. See [audio credits](dist/audio-credits.html).

Breakwater retains its original waves. The other ten sectors introduce four authored patterns: a moving **Sliding Gate** with a clear opening between two combs, staggered **Switchback** skimmers, a circular **Carousel**, and a **Relay Convoy** with two visibly linked escorts. Remove the teal relay first and the escorts peel away instead of keeping their paired fire. Amber gate ships fire straight; violet skimmers fire outward, leaving the middle of their shot clear. Previous local bests and clears remain intact; the revised courses can yield different scores.

### Bundled audio

- **Music:** Eric Skiff, *Resistor Anthems*: [Jumpshot, Chibi Ninja, HHavok-main](https://ericskiff.com/music/). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); loudness normalization and 96 kb/s re-encoding only. No subscription or external streaming request is required.
- **Effects:** [Kenney, Sci-Fi Sounds](https://kenney.nl/assets/sci-fi-sounds), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Bundled originals: laserSmall_000, laserRetro_001, impactMetal_000, explosionCrunch_002, forceField_001, lowFrequency_explosion_001. [Asset provenance](https://github.com/Mcamento8/open-game-sfx-index/tree/34bbe8b525b5ceff3804915ea745532af11f6055/audio/sci-fi-sounds).
- Music, effects and their respective licenses are distinct from the game source.

## Campaign

Pick any mission from the title screen. Easy, Normal, Hard and Expert adjust hull, projectile speed, enemy durability and firing cadence. Normal preserves the original Breakwater tuning. Personal bests and mission clears are tracked separately for each difficulty, and the original best is imported into Breakwater / Normal.

Enemy scouts, wings, and heavy ships are joined by fast darts, telegraphed snipers, minelayers, and armored bulwarks. In-flight pickups include shields, hull repairs, a salvage magnet, homing missiles, and temporary overdrive, in addition to the original weapon and Pulse upgrades. Pulse clears enemy fire; grazing shots helps recharge it. The campaign features seven boss firing profiles and eleven environments. The volcanic, glacier, night-city and atoll regions add original photoreal terrain layers in the four `dist/strike-detail-*.webp` assets. Effects include jet exhaust, hot fragments, smoke, and persistent impact glows.

Run the core tests with:

```sh
node checks/strike.test.mjs
node checks/strike-campaign.test.mjs
node checks/strike-audio.test.mjs
node checks/strike-encounters.test.mjs
node checks/strike-progress.test.mjs
node checks/strike-haptics.test.mjs
node checks/strike-interface.test.mjs
python3 checks/strike-view-glsl.py
```

Original cover art is bundled at `dist/strike-key.webp` and was generated using the built-in image tool from the art direction: “A dark cobalt ocean and ivory storm clouds, with a sharply defined titanium delta fighter and twin cyan exhausts; left side in shadow for typography.” The game uses procedural artwork with a Three.js ocean/cloud shader and a GPU-independent canvas layout. The bundled Three.js is MIT-licensed.

Serve `dist/` over HTTP to play locally: `python3 -m http.server 8000 --directory dist`. No third-party network requests during play and no gameplay data collection. Progress and best score are saved only in the browser. The prior Prism Descent source remains in the repository history.

## Cover art prompt

Built-in image generation, widescreen output:

> Create the title-screen background art for a premium contemporary 2026 indie top-down scrolling arcade air combat game, landscape widescreen 16:9. NO TEXT, typography, logos, HUD, graphical overlays, borders, readable marks, real military insignia, or pixel art. Imagine a carefully art-directed high-end CGI game keynote cover. Far below are deep cobalt stormwater and sculpted, towering ivory and muted lavender cloudbanks; use atmosphere and sunlight but restrained color grading and ample shadows. In the right half only show one unmistakable original pale titanium futuristic racing fighter with swept foil delta wings, angular intakes, and two short fierce teal exhausts, banked toward the upper right in a top-down oblique view. Opposite it is a remote immense geometric aircraft carrier silhouetted high on the horizon near a sliver of warm sunlight, not a war scene. Confident blade-like silhouettes, fine materials, crisp specular highlights, natural cinematic volumetric lighting, layered scale. Keep the entire left 42 percent dramatically dark deep navy and simple with almost no distinct detail, reserved for text overlay. No magenta neon, no retro synthwave, no CRT, no simplistic vector shapes. Atmospheric and bold, expensive industrial design, motion communicated with slight wash along the sea, ultra-clear aircraft contour.

## Terrain art prompt

Built-in image generation produced the four bundled terrain detail tiles as one atlas. The shipped files are cropped WebP tiles.

> Create ONE visually detailed four-panel texture atlas for a premium top-down scrolling air combat videogame. A square image divided into exactly four equal square quadrants, grid 2 columns by 2 rows, with no visible drawn borders, gutters, labels, text, frame, aircraft, characters, perspective horizon or UI. Every quadrant is a DIFFERENT photorealistic straight-down orthographic satellite-style terrain map, high altitude, no vanishing point, no huge mountains protruding close to viewer. Top-left VOLCANIC: charcoal volcanic rock, hundreds of tiny finely textured fractures, branching thin molten copper and amber flows with subtle emissive glow, basalt ridge shelves, dark open center, organized/geologically plausible. Top-right GLACIER: sculpted blue-grey ice shelf, detailed deep blue crevasses, drifting slate-grey sea ice slab detail, turbulent cold water, carve a mostly dark navy central channel. Bottom-left NIGHT CITY: steep orthographic night aerial view of a futuristic coastal industrial harbor, complex rectilinear docks, layered seawalls, detailed tiny port buildings and roads lit with warm amber lamps and selective cyan industrial lighting, mostly black open water center, tasteful faint cloud wisps, not neon grid or pixel art. Bottom-right ATOLL: aerial South Pacific coral reef at high altitude with incredibly detailed coral fringes and small tropical keys along both sides, cyan sunlit shallow reef edges over cobalt sea, mostly dark teal/navy water down the middle. Across each panel, keep the exact horizontal CENTER third mostly dark and relatively calm so bright aircraft and bullets remain readable; pack environmental realism and fine grain on the sides without making the whole panel bright. Filmic shadows, 2026 realistic materials. No titles, UI, graphics or pixel art.

## Route photographs

All scenery is fictional. These generated top-down textures were cut into the shipped `dist/strike-detail-*.webp` files. The renderer keeps the central flight channel readable, varies the scenery heading between sections, and fades mismatched edges at joins. The nine aircraft, including the player and carrier, use new alpha-cutout art. The original image prompt and asset prep instructions are in checks/generate-flight-craft.md.

### dock

> Art for a premium modern scrolling air combat game. Strict directly overhead orthographic bird’s-eye (top down), geographic and architectural texture, no horizon or dramatic camera tilt, realistically scaled miniature details at aircraft altitude, objects must read at portrait-phone scale. Natural cinematic lighting, sharp textured materials, clear dark flight corridor spanning the center vertically, dense bespoke geography and individual landmarks toward the sides, no text, no logos, no aircraft, no UI, no design grids, no silhouettes floating in empty space, no cartoony vector look, no deliberate border. ONE large square or portrait aerial image of a strategically arranged advanced naval shipyard in overcast late afternoon, called Drydock Nine, entirely fictional. A broad deep navy basin runs bottom to top through the middle, dark calm water for gameplay, with detailed steel and concrete drydock infrastructure hugging both far banks: a massive drydock cradle, anchored angular gantry cranes, irregular piers, tiny amber floodlights, stacked containers in orderly groups with aisles, cream warehouses, breakwaters and moored maintenance barges. A coherent contiguous shipyard and dock basin, not randomly scattered buildings or industrial blocks all over the water. Believable engineering, weathered metal, crisp grounded shadows, moderately desaturated blue and amber, distinct visually from a nighttime city. Intense level of photoreal game production design.

### coasts

> Art for a premium modern scrolling air combat game. Strict directly overhead orthographic bird’s-eye (top down), geographic and architectural texture, no horizon or dramatic camera tilt, realistically scaled miniature details at aircraft altitude, objects must read at portrait-phone scale. Natural cinematic lighting, sharp textured materials, clear dark flight corridor spanning the center vertically, dense bespoke geography and individual landmarks toward the sides, no text, no logos, no aircraft, no UI, no design grids, no silhouettes floating in empty space, no cartoony vector look, no deliberate border. One SQUARE terrain atlas, exactly 2x2 edge-to-edge equal quadrants without borders or gutter. In EVERY tile keep the central third dark and navigable and scenery on sides, stately real geography, architectural assets anchored, vary geology and atmosphere. TOP LEFT: BREAKWATER, rugged moss-green Atlantic rocky islands with pale foam, scattered coastguard concrete revetments, one lighthouse on promontory. Deep cobalt ocean. TOP RIGHT: WHITE SOUND, realistic windswept Arctic offshore channel, delicate ice floes, sharp shadows on white banks and scattered powder, not tall glaciers, deep black-blue sea. BOTTOM LEFT: SAFFRON NARROWS, burnished rusty desert canyon banks with stratified eroded rock, tiny anchored irrigation and ruined stone outpost, dark teal river running vertically in the center. BOTTOM RIGHT: RAINWALL, tropical storm coast with near-black rain-disturbed ocean channel, steep forested ridges and a small believable lit weather station on the margin. Thundercloud shadows, no lightning bolt blocking combat. Fine photogrammetry-like textures, four very different color stories.

### sky

> Art for a premium modern scrolling air combat game. Strict directly overhead orthographic bird’s-eye (top down), geographic and architectural texture, no horizon or dramatic camera tilt, realistically scaled miniature details at aircraft altitude, objects must read at portrait-phone scale. Natural cinematic lighting, sharp textured materials, clear dark flight corridor spanning the center vertically, dense bespoke geography and individual landmarks toward the sides, no text, no logos, no aircraft, no UI, no design grids, no silhouettes floating in empty space, no cartoony vector look, no deliberate border. A tall rectangular texture sheet, exactly two stacked 1:1 square panels (one on top, one on bottom), no separators or space. TOP PANEL: POLAR CHOIR, a polar coastline at the green hour, translucent ribbons of faint jade aurora reflected in dark arctic water and elongated ice shards; two small cozy amber research structures on the icy margins, no stars because the camera points down. BOTTOM PANEL: TOTALITY, an uncanny volcanic open-sea archipelago at a total eclipse, silhouette-like broken cliffs, dark navy-purple ocean and a low orange light reflecting across layered high clouds at the sides, subdued copper and purple highlights. No literal sun or horizon because facing straight down. Both tiles really at high altitude, straight overhead, avoid color-muddy noise; dark open channel in the central third, beautiful atmospheric detail to either side.
