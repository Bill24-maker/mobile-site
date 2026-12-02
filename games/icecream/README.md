# THU FOODVERSE — Ice Cream Factory / 蛋捲冰淇淋工廠

Version 0.1.0, 2026-12-02. This is a gameplay scaffold, not a finished recruitment game.

## Build / 建置

Node.js 22: `npm install --no-audit --no-fund`, `npm test`, `npm run build`, `npm run dev`.
Commit the generated package-lock.json after the first successful install; use npm ci thereafter.

- Six selectable original role concepts; choose three for a real-time 3v3 PvE match.
- Tap/click ground to move, enemy to attack; switch active hero; use skill. Allies auto-attack.
- A food-science question is presented after victory. No account, database, telemetry, or paid API.
- Geometry and colors are temporary. No original character art, animation, licensed source assets, or converted models are included.
- The empty asset manifest is intentional. Only authorized, web-ready GLB files may be copied to public/assets. Example model entry: {"file":"freezer_01.glb","x":-7,"z":5,"scale":0.8}. The scaffold loads at most 12 models, keeping the battle area clear. Preserve source USD files in Drive.
- CI is isolated and only publishes a build artifact, not the current recruitment website. For an existing repo, place the application under games/icecream/ and adjust CI working directory and artifact path. Inspect current Pages source and existing workflows before changing deployment. Do not replace the root site.

## Validation / 驗證

Seven local Node tests passed. npm registry DNS unavailable in the authoring environment; TypeScript, Vite build, WebGL, mobile/browser interaction and model loading remain unverified. CI must validate them before deployment. Gameplay balancing and accessibility require further tests.
