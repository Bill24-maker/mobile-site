# Development Summary (en)

## Project
- Heroes3D preview; formal `games/heroes` unchanged.
- Principal code: DeepSeek; coordinator integration fixes.

## Tech
- TypeScript + Vite + Three.js 0.187.0.
- WebGPU first, WebGL fallback; Playwright headless renderer uses WebGL; WebGPU device success not verified.
- PWA manifest/sw scope `./`; cache name `heroes-3d-preview-v1`.
- Web Audio synth; `M` mute.
- Quality tiers and frame stats settlement.

## Gameplay
- One hero, third person.
- Controls: WASD/arrow keys, mouse drag; `J/1/2/3/Space/R/P/M/Q`; mobile joystick/buttons at least 52px, safe-area.
- 240s normal, Boss 150s; 90s short, Boss 45s; waves.
- Boss: 粗大冰晶.
- Fire, ice, electric, ultimate, dash, 3-step attack.
- Destructible fictional ice pillars/crates; factory/freezer procedural geometry.

## Physics
- `src/game/physics.ts`: `PhysicsAdapter` interface.
- `SimplePhysicsAdapter`: fixed-step circle/bounds.
- `FragmentPool` integrated for fragment bodies.
- Main hero/enemy/equipment collision remains lightweight AABB/circle.
- No Rapier; no three-avbd.

## Tests/Build
- `npm install`: 48 packages.
- typecheck passed; lint passed; 30 unit tests passed.
- build passed: 16 modules; verify paths passed.
- Bundle: 8 files, 1,549,764 bytes; initial 1,548,444 bytes (~1.48MB).
- Playwright desktop 1280x720 and mobile 844x390: 2 scenarios passed (start/HUD/keyboard/pause/joystick-or-attack/debug win/result/restart/no console errors).
- Screenshots captured outside repo; headless FPS is not representative; real Android/iPhone pending.

## Related
- Asset/license: `ASSET_AND_LICENSE_REPORT_zh-TW.md`
- Deployment/rollback: `DEPLOYMENT_AND_ROLLBACK_zh-TW.md`
- Unresolved issues: `UNRESOLVED_ISSUES_zh-TW.md`
