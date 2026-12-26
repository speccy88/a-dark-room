# A Dark Room on ChatGPT Sites

This build uses the original HTML, JavaScript game, translations and audio from [Doublespeak Games](https://github.com/doublespeakgames/adarkroom), by Michael Townsend and contributors. The game source, including these changes, is provided under the [Mozilla Public License 2.0](dist/LICENSE.md). The published files in dist are the editable source. The bundled EB Garamond variable font is distributed under the [SIL Open Font License](dist/fonts/OFL.txt).

Serve dist as static files. No build, credentials or remote assets are required. Browser storage holds the game, language, scenery preference and local journal. The settings menu supports the web game's Base64 save format. Exports contain the game state and exclude the local journal and display language.

The Sites edition replaces the fixed layout and mobile redirect with a responsive view, touch and keyboard input, optional animated illustrations, and local settings. It loads audio as needed, resolves state paths without dynamic code execution, protects against malformed save codes and resumes the forest timer after early reloads. It includes all 26 language choices from the upstream menu. The additional interface text is in English and French.

Run `node verify.cjs` from this directory to check script syntax, the runtime assets, all language packs, and state handling.

## Scene rendering

The fireplace and landscape shaders render at the visible size of the scene. The forest, village and ship share wind, snow and articulated pine branches. The village uses four chimney positions and separate light sources for the windows and lantern. If WebGL is unavailable or loses its context, Canvas 2D renders the effects. The animation setting and the system preference for reduced motion both stop continuous drawing.

Successful ignition and stoking send a single event to the fire renderer. The three-second flare is visual and leaves the existing fuel and cooling rules unchanged. The verification script tests ignition, the maximum heat level and attempts with insufficient wood.
