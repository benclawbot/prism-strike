# Prism Strike

A contemporary scrolling arcade shooter over a storm-tossed ocean. The mission escalates from interceptors to armored formations and a multi-phase carrier encounter. Move with **WASD** or **arrow keys**; your cannons fire automatically. Hold **Space** to focus your fire. **X** or **Shift** activates Pulse, clearing nearby danger when charged. **Esc** pauses. On touch screens, drag to fly and use the on-screen action controls.

Original cover art is bundled at `dist/strike-key.webp` and was generated using the built-in image tool from the art direction: “A dark cobalt ocean and ivory storm clouds, with a sharply defined titanium delta fighter and twin cyan exhausts; left side in shadow for typography.” The game uses procedural artwork with a Three.js ocean/cloud shader and a GPU-independent canvas layout. The bundled Three.js is MIT-licensed.

Serve `dist/` over HTTP to play locally: `python3 -m http.server 8000 --directory dist`. No third-party resources or gameplay data collection. Progress and best score are saved only in the browser. The prior Prism Descent source remains in the repository history.

## Cover art prompt

Built-in image generation, widescreen output:

> Create the title-screen background art for a premium contemporary 2026 indie top-down scrolling arcade air combat game, landscape widescreen 16:9. NO TEXT, typography, logos, HUD, graphical overlays, borders, readable marks, real military insignia, or pixel art. Imagine a carefully art-directed high-end CGI game keynote cover. Far below are deep cobalt stormwater and sculpted, towering ivory and muted lavender cloudbanks; use atmosphere and sunlight but restrained color grading and ample shadows. In the right half only show one unmistakable original pale titanium futuristic racing fighter with swept foil delta wings, angular intakes, and two short fierce teal exhausts, banked toward the upper right in a top-down oblique view. Opposite it is a remote immense geometric aircraft carrier silhouetted high on the horizon near a sliver of warm sunlight, not a war scene. Confident blade-like silhouettes, fine materials, crisp specular highlights, natural cinematic volumetric lighting, layered scale. Keep the entire left 42 percent dramatically dark deep navy and simple with almost no distinct detail, reserved for text overlay. No magenta neon, no retro synthwave, no CRT, no simplistic vector shapes. Atmospheric and bold, expensive industrial design, motion communicated with slight wash along the sea, ultra-clear aircraft contour.
