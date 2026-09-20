# Third-party assets

All runtime assets are served locally. The CRT companion's geometry, screen shader, interaction, and interface artwork are original code in this repository. No LISA / Locomotive model, texture, or source code is used.

- **Three.js 0.165.0**, MIT: `assets/three.min.js`, with license at [assets/three-LICENSE.txt](assets/three-LICENSE.txt). Source: <https://github.com/mrdoob/three.js/tree/r165>. The unmodified `build/three.module.js` was bundled to a classic script with esbuild 0.25.12 using `--bundle --minify --format=iife --global-name=THREE` so it also works when opening `index.html` directly.
- **Space Grotesk**, SIL Open Font License: [assets/fonts/space-grotesk-OFL.txt](assets/fonts/space-grotesk-OFL.txt). Source: <https://github.com/google/fonts/tree/main/ofl/spacegrotesk>.
- **Instrument Serif**, SIL Open Font License: [assets/fonts/instrument-serif-OFL.txt](assets/fonts/instrument-serif-OFL.txt). Source: <https://github.com/google/fonts/tree/main/ofl/instrumentserif>.
- **IBM Plex Mono**, SIL Open Font License: [assets/fonts/ibm-plex-mono-OFL.txt](assets/fonts/ibm-plex-mono-OFL.txt). Source: <https://github.com/google/fonts/tree/main/ofl/ibmplexmono>.

Font files contain the Latin subsets supplied by Google Fonts. System fallbacks cover additional characters.
