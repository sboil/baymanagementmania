# Art Direction - SB Experience Showdown

- **Style**: Smooth, chunky, clean cartoon — a modern management-sim look inspired
  by *Among Us* in its **simplicity and readability** (large flat shapes, bold dark
  outlines, restrained 2-3 tone cel shading, rounded corners), **not** its sci-fi
  theme. This is a deliberate move AWAY from 8-bit/pixel-art/Game Boy/retro-RPG
  styling — no speckling, no checkerboards, no jagged pixel edges, no fussy
  micro-detail. Big, calm, instantly-readable shapes win over texture noise.
- **Perspective**: Direct top-down (true overhead), no isometric tilt, no side
  elevation. Every object — vehicles, people, props, structures — is drawn as if
  viewed straight down from the ceiling.
- **Palette**: Controlled and calm. Strickland Brothers navy (`#0b1f38`-family) and
  warm off-white/cream are the dominant architectural colors; steel grays and warm
  concrete anchor the floor/equipment; safety yellow is reserved for a small number
  of intentional, solid (never striped) accents — bay pit frames, lift end-caps,
  hazard keylines. Bright accent colors (red tool cart, cyan podium screen) are used
  sparingly to draw the eye to actionable equipment.
- **Lighting convention (applies everywhere)**: a single shared upper-left light /
  lower-right shadow model. Every prop, wall, pit, vehicle, and character gets a
  restrained lit edge on its upper-left and a soft stepped contact shadow toward its
  lower-right — never a directionless centered blob shadow. This is centralized in
  `ArtTokens.js` (`LIGHT`, `SHADOW`) so new art stays consistent automatically.
- **Visual hierarchy** (loudest to quietest): cars > people > service pits / Bay 2
  lift > equipment (tool cart, podium, cabinet) > totes / merchandise shelving >
  walls / floor. Walls and floor are intentionally the calmest surfaces in the
  scene — large flat zones, no repeating micro-patterns — so gameplay-critical
  objects (cars, people, the bay itself) always read first.
- **Key Assets**:
    - **Logo**: "SB Experience Showdown" in bold, clean navy/white brand type.
    - **Player / technicians**: Manager + tech characters, 3-directional facing,
      drawn with soft layered shading and readable silhouettes (`Manager.js`
      `drawPerson`).
    - **Environment**: A modern quick-lube shop rendered with smooth cartoon
      surfaces — calm cream/navy walls, large quiet concrete floor zones, chunky
      rounded-corner bulk-oil totes, solid-yellow-framed service pits, a simplified
      Bay 2 scissor lift, and clean rounded equipment (tool cart, podium, supply
      cabinet).
    - **UI**: High-contrast, clean-edged HUD panels; simple, text-forward layout in
      the Strickland navy/white/light-blue brand identity.
- **Rendering quality**: New smooth-cartoon environment sprites (totes, service
  pit, service-station equipment) are drawn with image smoothing ENABLED so their
  soft gradients and rounded corners scale cleanly. Characters, vehicles, and any
  remaining crisp pixel-art assets keep smoothing OFF so they stay sharp — this is
  an opt-in per-sprite flag (`drawSprite(..., { smooth: true })`), not a global
  renderer change.
- **Flat, quiet surfaces (Environment Cleanup Pass)**: the vertical drive lanes
  (`T.LANE`) are ONE solid flat tone with only a thin lit/shaded edge on each
  side — no tire-track banding, no tread ticks, no internal streaks. Exterior
  sidewalks/curbs (`T.SIDEWALK`, `SidewalkKit.js`) read as calm large slab
  sections with a soft directional wash and sparse seams, no speckle/grit and
  no crosshatch joint grid. The bay service-pit contact shadow is one soft
  rounded-rect shadow matching the sprite's own rounded silhouette, not sharp
  rim-shadow bands. Signage plates (`drawWallSign`) carry short, cleanly-fitted
  phrases split one-idea-per-plate rather than a long tagline squeezed into a
  single panel.
- **Atmosphere**: Professional, clean, and approachable — a premium automotive
  service brand rendered in a friendly, modern management-sim visual language.
