# A Dark Room on ChatGPT Sites

This build uses the original HTML, JavaScript game, translations and audio from [Doublespeak Games](https://github.com/doublespeakgames/adarkroom), by Michael Townsend and contributors. The game source, including these changes, is provided under the [Mozilla Public License 2.0](dist/LICENSE.md). The published files in dist are the editable source. The bundled EB Garamond variable font is distributed under the [SIL Open Font License](dist/fonts/OFL.txt).

Serve dist as static files. No build, credentials or remote assets are required. Browser storage holds the game, language, scenery preference and local journal. The settings menu supports the web game's Base64 save format. Exports contain the game state and exclude the local journal and display language.

The Sites edition replaces the fixed layout and mobile redirect with a responsive view, touch and keyboard input, an optional original winter illustration, and local settings. It loads audio as needed, resolves state paths without dynamic code execution, protects against malformed save codes and resumes the forest timer after early reloads. It includes all 26 language choices from the upstream menu. The additional interface text is in English and French.

Run `node verify.cjs` from this directory to check script syntax, the runtime assets, all language packs, and state handling.
