# Orbital

An interactive solar system gallery for WebGL 2 browsers. Use Node.js 22.12+ and run `npm ci` followed by `npm run dev`. Run `npm run build` for a static production site in dist, served from the site root.

Scroll, swipe up or down, press arrow keys, or select a planet along the bottom. Drag to rotate. Use Explore planet for details and Escape to close. The sound toggle generates filtered noise locally. The pause control stops automatic motion while leaving manual controls available.

Three.js renders the planets and star field. Custom GLSL shaders light the planet surfaces and rings. Lenis drives travel between planets, Motion animates planet text and dialogs, and Anime.js introduces the planet selector.

Maps from [Solar System Scope](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), displayed with custom shading, color adjustments and projection. Measurements from the [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/). Sizes, lighting and rotations are illustrative. Only Saturn's rings are depicted.
# orbital-3d
