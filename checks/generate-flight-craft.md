# Prism Strike flight craft · art revision 2

The nine PNGs were generated as one original, transparent aircraft atlas with the built-in image generator. There are no external illustrations or skins. Cells were separated by connected silhouette rather than by fixed grid lines, cropped to alpha, cleaned of distant matte speckles, and padded by two transparent pixels. The player faces up; enemies face down in their stored files, matching the game renderer. Source transparency and panel detail are retained.

## Source layout

`player | scout | wing`  
`heavy | boss | dart`  
`sniper | minelayer | bulwark`

## Generator prompt

A single professional 3×3 flight vehicle sprite ATLAS, nine separate opaque PBR aircraft on true transparent alpha. Perfectly regular grid with centers at 1/6, 1/2, 5/6 in each dimension. Square output, full orthographic bird's eye view, looking precisely straight DOWN on the TOPS of nine distinct fictional aerospace interceptors. Every nose points straight UP; top left player, top center scout, top right wing interceptor; middle left heavy gunship, middle center flagship carrier, middle right needle dart; bottom left long sniper, bottom center minelayer, bottom right bulwark. Each craft fits fully in its own cell with at least 8% clear on all sides. Realistically rendered like meticulously built ILM miniatures with fine machined rivets, swept integral wing surfaces, subtle roughness and miniature panel lines, restrained edge weathering, genuine 3D relief under soft sunlight upper left and cool bounce, vivid species of silhouette readable in a thumbnail. Top left: elegant single needle white titanium delta fighter with translucent vivid cyan glass cockpit and twin visible rear nozzles; clean off-white wing masses for readability. Scout: small copper-back forward-swept swallow. Wing: slate gull-wing twin-tail fighter, thin orange wingtips. Heavy: chunky twin-boom gunship with broad exposure of machinery and red stripes. Flagship: exceptionally wide imposing flying battleship, four large nacelles, recessed deck, long central spine, several pale ivory aircraft-deck panels standing out against gunmetal, bronze detail. Dart: narrow rusty scarlet trident racing craft. Sniper: extra-long pale ash/bronze blade with forked nose. Minelayer: olive gray broad manta with twin rows of amber cartridges enclosed in side pods. Bulwark: heavy low-profile flying shield, dark wedge with broad ochre armor plates. No infographic, no labels, no writing, no borders, no floor, no checkerboard drawn, NO drop shadows or glow outside aircraft, no trails, no flame. Dramatic believable physical model craft, not vector icons, not toy, no thick outline, no cartoon, no pixel art. All nine distinct, equally centered and visible. Bright exterior panel highlights and dark engine recesses.

## Extraction

From the repository root: `python3 checks/generate-flight-craft.py path/to/source-atlas.png` (NumPy, SciPy, Pillow). This intentionally replaces only the nine `dist/strike-<aircraft>.png` art files. Native aspect ratios are reported by the script; render without anisotropic stretching.

