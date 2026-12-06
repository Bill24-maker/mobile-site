export interface AssetRecord { id: string; path: string; usage: string; license: string; status: string; notes: string }

const EXISTING_LICENSE = 'Existing project asset; see games/heroes/README.md';

const dRecords: AssetRecord[] = [
  { id: 'D01', path: '../heroes/img/ult/D01.webp', usage: 'reserve ultimate text overlay', license: EXISTING_LICENSE, status: 'glyph-review', notes: '零下八十度急凍重擊 status glyph-review' },
  { id: 'D02', path: '../heroes/img/ult/D02.webp', usage: 'reserve ultimate text overlay', license: EXISTING_LICENSE, status: 'glyph-review', notes: '高溫瞬間殺菌 glyph-review' },
  { id: 'D03', path: '../heroes/img/ult/D03.webp', usage: 'reserve ultimate text overlay', license: EXISTING_LICENSE, status: 'verified-reserve', notes: '超音波震碎細菌 verified-reserve' },
  { id: 'D04', path: '../heroes/img/ult/D04.webp', usage: 'reserve ultimate text overlay', license: EXISTING_LICENSE, status: 'verified-reserve', notes: '大腸桿菌全滅 verified-reserve' },
  { id: 'D05', path: '../heroes/img/ult/D05.webp', usage: 'ultimate overlay', license: EXISTING_LICENSE, status: 'verified-use', notes: '食安防線全開 verified-use usage ultimate overlay' },
  { id: 'D06', path: '../heroes/img/ult/D06.webp', usage: 'victory overlay', license: EXISTING_LICENSE, status: 'verified-use', notes: '冷鏈全程守護 verified-use usage victory overlay' },
  { id: 'D07', path: '../heroes/img/ult/D07.webp', usage: 'reserve ultimate text overlay', license: EXISTING_LICENSE, status: 'verified-reserve', notes: '高壓均質粉碎 verified-reserve' },
  { id: 'D08', path: '../heroes/img/ult/D08.webp', usage: 'reserve ultimate text overlay', license: EXISTING_LICENSE, status: 'verified-reserve', notes: '沙門氏菌退散 verified-reserve' },
  { id: 'D09', path: '../heroes/img/ult/D09.webp', usage: 'boss overlay', license: EXISTING_LICENSE, status: 'verified-use', notes: 'HACCP全面出擊 verified-use usage boss overlay' },
  { id: 'D10', path: '../heroes/img/ult/D10.webp', usage: 'reserve ultimate text overlay', license: EXISTING_LICENSE, status: 'glyph-review', notes: '乳化重組爆擊 glyph-review' },
];

const imageRecords: AssetRecord[] = [
  { id: 'IMG-CHAIN', path: '../heroes/img/chain.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-CIRCLE', path: '../heroes/img/circle.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-FAR', path: '../heroes/img/far.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-FG', path: '../heroes/img/fg.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-FIRE', path: '../heroes/img/fire.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-FLOOR', path: '../heroes/img/floor.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-FROST', path: '../heroes/img/frost.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-HIT', path: '../heroes/img/hit.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-ICE', path: '../heroes/img/ice.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-ICE_FAR', path: '../heroes/img/ice_far.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-ICE_FG', path: '../heroes/img/ice_fg.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-ICE_FLOOR', path: '../heroes/img/ice_floor.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-SHOCK', path: '../heroes/img/shock.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-SLAM', path: '../heroes/img/slam.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-SPARKS', path: '../heroes/img/sparks.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
  { id: 'IMG-STRIKE', path: '../heroes/img/strike.webp', usage: 'reserve effect/background image', license: EXISTING_LICENSE, status: 'verified-reserve', notes: 'not-loaded-mvp' },
];

const modelRecords: AssetRecord[] = [
  { id: 'MODEL-KING', path: '../heroes/models/King.json', usage: 'reserve model', license: 'CC0 (Quaternius; see games/heroes/README.md)', status: 'not-loaded-mvp', notes: 'not-loaded-mvp' },
  { id: 'MODEL-ARM', path: '../heroes/models/arm.json', usage: 'reserve model', license: 'CC BY 4.0 (NVIDIA SimReady; see games/heroes/README.md)', status: 'not-loaded-mvp', notes: 'not-loaded-mvp' },
  { id: 'MODEL-FOURARM', path: '../heroes/models/fourarm.json', usage: 'reserve model', license: 'CC BY 4.0 (NVIDIA SimReady; see games/heroes/README.md)', status: 'not-loaded-mvp', notes: 'not-loaded-mvp' },
  { id: 'MODEL-SURGICAL', path: '../heroes/models/surgical.json', usage: 'reserve model', license: 'CC BY 4.0 (NVIDIA SimReady; see games/heroes/README.md)', status: 'not-loaded-mvp', notes: 'not-loaded-mvp' },
];

const pendingRecords: AssetRecord[] = [
  { id: 'BG01', path: 'public/art/backgrounds/factory_far.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'BG02', path: 'public/art/backgrounds/freezer_far.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'FX01', path: 'public/art/vfx/dash_streak.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'FX02', path: 'public/art/vfx/weapon_trail.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'FX03', path: 'public/art/vfx/fire_impact.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'FX04', path: 'public/art/vfx/ice_shatter.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'FX05', path: 'public/art/vfx/electric_arc.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'FX06', path: 'public/art/vfx/hit_sparks.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'FX07', path: 'public/art/vfx/shockwave.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'FX08', path: 'public/art/vfx/ultimate_backdrop.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'FX09', path: 'public/art/vfx/cold_mist.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'UI01', path: 'public/art/ui/skill_frame.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'UI02', path: 'public/art/ui/mission_cover.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
  { id: 'TX01', path: 'public/art/textures/frost_surface.webp', usage: 'pending generated art', license: 'pending', status: 'pending-generation', notes: 'not referenced at runtime' },
];

export const ASSET_MANIFEST: AssetRecord[] = [
  ...dRecords,
  ...imageRecords,
  ...modelRecords,
  ...pendingRecords,
];

export const ULT_IMAGE = '../heroes/img/ult/D05.webp';
export const BOSS_IMAGE = '../heroes/img/ult/D09.webp';
export const VICTORY_IMAGE = '../heroes/img/ult/D06.webp';
