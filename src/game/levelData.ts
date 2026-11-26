import { LevelSummary } from './types';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  thickness: number;
  shape?: 'box' | 'cylinder';
  radius?: number;
  zoneName: string;
  moving?: {
    axis: 'x' | 'y' | 'z';
    amplitude: number;
    speed: number;
    phase: number;
  };
  bridgeGroup?: number;
  crumbling?: boolean; // Breaks shortly after player steps on it, reforms after 2.4s
}

export interface CheckpointDef {
  index: number;
  x: number;
  y: number;
  z: number;
  zoneName: string;
}

export interface CrystalSwitchDef {
  id: number;
  x: number;
  y: number;
  z: number;
  bridgeGroup: number;
  duration: number;
}

export interface GrappleAnchorDef {
  x: number;
  y: number;
  z: number;
}

export interface CollectibleDef {
  type: 'shard' | 'vitality';
  x: number;
  y: number;
  z: number;
}

export type EnemyType = 'wisp' | 'sentinel' | 'drone' | 'stalker' | 'obelisk';

export interface EnemySpawnDef {
  type: EnemyType;
  x: number;
  y: number;
  z: number;
  patrolRadius: number;
}

export interface BossConfig {
  name: string;
  maxHp: number;
  speedMult: number;
  cooldownMult: number;
  volleyBonus: number;
  skyBeamCount: number;
  doubleShockwave: boolean;
  coreColor: number;
  phase2Summons: EnemyType[];
}

export interface LevelConfig {
  levelNumber: number;
  name: string;
  subtitle: string;
  parkourDifficulty: string;
  skyColors: {
    top: string;
    mid: string;
    horizon: string;
    fog: number;
    bg: number;
    stoneTint: number;
    sunColor: number;
  };
  bossArena: {
    x: number;
    y: number;
    z: number;
    radius: number;
    triggerZ: number;
    bossSpawn: { x: number; y: number; z: number };
  };
  boss: BossConfig;
  platforms: PlatformDef[];
  checkpoints: CheckpointDef[];
  crystalSwitches: CrystalSwitchDef[];
  grappleAnchors: GrappleAnchorDef[];
  collectibles: CollectibleDef[];
  enemies: EnemySpawnDef[];
}

const LEVEL_1: LevelConfig = {
  levelNumber: 1,
  name: 'Sunstone Citadel',
  subtitle: 'Awakening Skyway · Balanced Parkour',
  parkourDifficulty: 'Standard',
  skyColors: {
    top: '#0a0f24',
    mid: '#2b315d',
    horizon: '#b86d57',
    fog: 0x282b4d,
    bg: 0x1b2240,
    stoneTint: 0xffffff,
    sunColor: 0xffb36b,
  },
  bossArena: {
    x: 0,
    y: 15.0,
    z: -165,
    radius: 23.0,
    triggerZ: -144,
    bossSpawn: { x: 0, y: 15.0, z: -172 },
  },
  boss: {
    name: 'Malakor, the Astral Colossus',
    maxHp: 680,
    speedMult: 1.0,
    cooldownMult: 1.0,
    volleyBonus: 0,
    skyBeamCount: 3,
    doubleShockwave: false,
    coreColor: 0xa855f7,
    phase2Summons: ['wisp', 'wisp'],
  },
  platforms: [
    { id: 'courtyard', x: 0, y: 0, z: 0, width: 14, depth: 14, thickness: 2.2, zoneName: 'Sunstone Courtyard' },
    { id: 'side_outcrop', x: 10.5, y: 0.4, z: -3, width: 5.5, depth: 5.5, thickness: 1.6, zoneName: 'Sunstone Courtyard' },
    { id: 'sentinel_gate', x: 0, y: 0.5, z: -14, width: 10, depth: 10, thickness: 2.0, zoneName: 'Outer Causeway' },
    { id: 'step_west', x: -5.5, y: 1.5, z: -25.5, width: 6, depth: 6, thickness: 1.8, zoneName: 'Shattered Monoliths' },
    { id: 'step_east', x: 4.5, y: 2.5, z: -32.5, width: 6.5, depth: 6.5, thickness: 1.8, zoneName: 'Shattered Monoliths' },
    { id: 'bridge_1a', x: 2.2, y: 3.1, z: -37.2, width: 3.6, depth: 3.2, thickness: 0.55, zoneName: 'Arcane Crossing', bridgeGroup: 1 },
    { id: 'bridge_1b', x: 0.6, y: 3.6, z: -40.2, width: 3.6, depth: 3.2, thickness: 0.55, zoneName: 'Arcane Crossing', bridgeGroup: 1 },
    { id: 'bastion_terrace', x: 0, y: 4.0, z: -47.5, width: 12, depth: 12, thickness: 2.2, zoneName: 'Bastion Terrace' },
    {
      id: 'barge_a', x: 0, y: 5.1, z: -59.5, width: 5.5, depth: 5.5, thickness: 1.0, zoneName: 'Skyway Ascent',
      moving: { axis: 'z', amplitude: 3.5, speed: 1.25, phase: 0 },
    },
    { id: 'gale_side_step', x: 6.5, y: 7.0, z: -67.5, width: 4.5, depth: 4.5, thickness: 1.4, zoneName: 'Skyway Ascent' },
    { id: 'gale_pillar', x: 0, y: 9.2, z: -70.5, width: 7.5, depth: 7.5, thickness: 2.2, zoneName: 'Skyway Ascent' },
    { id: 'drone_island', x: -6, y: 10.4, z: -80, width: 7.5, depth: 7.5, thickness: 2.0, zoneName: 'Skyway Ascent' },
    {
      id: 'barge_b', x: 0, y: 11.4, z: -88.5, width: 5.5, depth: 5.5, thickness: 1.0, zoneName: 'Skyway Ascent',
      moving: { axis: 'x', amplitude: 4.2, speed: 1.35, phase: 1.1 },
    },
    { id: 'watchtower', x: 0, y: 12.5, z: -99.5, width: 13, depth: 13, thickness: 2.4, zoneName: 'Shattered Watchtower' },
    { id: 'starlight_pad', x: 0, y: 13.4, z: -112.5, width: 6.5, depth: 6.5, thickness: 1.8, zoneName: 'Starlight Approach' },
    { id: 'starlight_skip', x: -5.2, y: 14.0, z: -120, width: 4.6, depth: 4.6, thickness: 1.5, zoneName: 'Starlight Approach' },
    { id: 'bridge_2a', x: 0, y: 13.9, z: -118.2, width: 3.8, depth: 3.6, thickness: 0.55, zoneName: 'Starlight Approach', bridgeGroup: 2 },
    { id: 'bridge_2b', x: 0, y: 14.4, z: -122.4, width: 3.8, depth: 3.6, thickness: 0.55, zoneName: 'Starlight Approach', bridgeGroup: 2 },
    { id: 'sanctum_gate', x: 0, y: 15.0, z: -131, width: 10, depth: 10, thickness: 2.2, zoneName: 'Apex Sanctum Gate' },
    { id: 'sanctum_causeway', x: 0, y: 15.0, z: -139.5, width: 7, depth: 7.5, thickness: 2.0, zoneName: 'Apex Sanctum Gate' },
    { id: 'boss_arena', x: 0, y: 15.0, z: -165, width: 46, depth: 46, thickness: 3.2, shape: 'cylinder', radius: 23, zoneName: 'The Apex Sanctum' },
  ],
  checkpoints: [
    { index: 0, x: 0, y: 0, z: 4.2, zoneName: 'Sunstone Courtyard' },
    { index: 1, x: -3.8, y: 4.0, z: -45.0, zoneName: 'Bastion Terrace' },
    { index: 2, x: 0, y: 12.5, z: -95.2, zoneName: 'Shattered Watchtower' },
    { index: 3, x: 0, y: 15.0, z: -129.0, zoneName: 'Apex Sanctum Gate' },
  ],
  crystalSwitches: [
    { id: 1, x: 5.8, y: 2.5, z: -31.0, bridgeGroup: 1, duration: 14 },
    { id: 2, x: 2.2, y: 13.4, z: -113.5, bridgeGroup: 2, duration: 14 },
  ],
  grappleAnchors: [
    { x: 0, y: 9.0, z: -43.5 },
    { x: 0, y: 18.2, z: -124.0 },
  ],
  collectibles: [
    { type: 'shard', x: 0, y: 1.2, z: -3.5 },
    { type: 'shard', x: 10.5, y: 1.6, z: -3.0 },
    { type: 'shard', x: 0, y: 1.7, z: -14.0 },
    { type: 'shard', x: -5.5, y: 2.7, z: -25.5 },
    { type: 'shard', x: 4.5, y: 3.7, z: -32.5 },
    { type: 'vitality', x: 4.0, y: 5.2, z: -45.5 },
    { type: 'shard', x: 0, y: 5.2, z: -51.0 },
    { type: 'shard', x: 0, y: 6.5, z: -59.5 },
    { type: 'shard', x: 0, y: 10.4, z: -70.5 },
    { type: 'shard', x: -6.0, y: 11.6, z: -80.0 },
    { type: 'shard', x: 0, y: 12.7, z: -88.5 },
    { type: 'vitality', x: 4.2, y: 13.7, z: -96.0 },
    { type: 'shard', x: -4.2, y: 13.7, z: -96.0 },
    { type: 'shard', x: -5.2, y: 15.2, z: -120.0 },
    { type: 'vitality', x: -3.2, y: 16.2, z: -131.0 },
    { type: 'shard', x: 3.2, y: 16.2, z: -131.0 },
    { type: 'shard', x: -14, y: 16.2, z: -165 },
    { type: 'shard', x: 14, y: 16.2, z: -165 },
    { type: 'vitality', x: 0, y: 16.2, z: -182 },
  ],
  enemies: [
    { type: 'wisp', x: 10.5, y: 0.4, z: -3.0, patrolRadius: 1.5 },
    { type: 'sentinel', x: 0, y: 0.5, z: -14.5, patrolRadius: 2.8 },
    { type: 'wisp', x: 3.2, y: 2.5, z: -33.0, patrolRadius: 1.6 },
    { type: 'sentinel', x: 1.8, y: 4.0, z: -48.5, patrolRadius: 3.0 },
    { type: 'wisp', x: -3.5, y: 4.0, z: -50.5, patrolRadius: 1.8 },
    { type: 'wisp', x: 0, y: 9.2, z: -71.0, patrolRadius: 1.8 },
    { type: 'drone', x: -6.0, y: 10.4, z: -80.0, patrolRadius: 2.0 },
    { type: 'sentinel', x: -2.8, y: 12.5, z: -101.0, patrolRadius: 3.0 },
    { type: 'drone', x: 3.2, y: 12.5, z: -101.5, patrolRadius: 2.2 },
    { type: 'wisp', x: 0, y: 12.5, z: -103.5, patrolRadius: 2.0 },
  ],
};

const LEVEL_2: LevelConfig = {
  levelNumber: 2,
  name: 'Verdant Stormspire',
  subtitle: 'Vertical Gale Towers & Shadow Stalkers',
  parkourDifficulty: 'Elevated',
  skyColors: {
    top: '#071c22',
    mid: '#14444a',
    horizon: '#5fb8a5',
    fog: 0x163940,
    bg: 0x0d2830,
    stoneTint: 0xc2f0e4,
    sunColor: 0x7efce0,
  },
  bossArena: {
    x: 0,
    y: 22.0,
    z: -178,
    radius: 24.0,
    triggerZ: -155,
    bossSpawn: { x: 0, y: 22.0, z: -185 },
  },
  boss: {
    name: 'Vaelkor, Stormward Colossus',
    maxHp: 1120,
    speedMult: 1.2,
    cooldownMult: 0.84,
    volleyBonus: 2,
    skyBeamCount: 4,
    doubleShockwave: true,
    coreColor: 0x2dd4bf,
    phase2Summons: ['wisp', 'stalker', 'wisp'],
  },
  platforms: [
    { id: 'l2_start', x: 0, y: 0, z: 0, width: 12, depth: 12, thickness: 2.2, zoneName: 'Stormgate Landing' },
    { id: 'l2_pillar_1', x: -4.5, y: 1.6, z: -12.5, width: 5, depth: 5, thickness: 1.8, zoneName: 'Windcarved Spires' },
    { id: 'l2_pillar_2', x: 4.5, y: 3.4, z: -21.5, width: 5, depth: 5, thickness: 1.8, zoneName: 'Windcarved Spires' },
    {
      id: 'l2_elev_1', x: 0, y: 5.5, z: -32, width: 5, depth: 5, thickness: 1.0, zoneName: 'Tempest Lifts',
      moving: { axis: 'y', amplitude: 2.8, speed: 1.5, phase: 0 },
    },
    { id: 'l2_terrace', x: 0, y: 8.5, z: -44, width: 12, depth: 12, thickness: 2.2, zoneName: 'Tempest Watch' },
    // Wide chasm crossed by Blink/Tether or Bridge 1
    { id: 'l2_island_a', x: -7.5, y: 9.8, z: -57, width: 5.5, depth: 5.5, thickness: 1.8, zoneName: 'Gale Crossing' },
    { id: 'l2_bridge_1a', x: -2.5, y: 10.4, z: -59, width: 3.4, depth: 3.4, thickness: 0.55, zoneName: 'Gale Crossing', bridgeGroup: 1 },
    { id: 'l2_island_b', x: 6.5, y: 11.5, z: -64, width: 5.5, depth: 5.5, thickness: 1.8, zoneName: 'Gale Crossing' },
    {
      id: 'l2_barge_lat', x: 0, y: 13.0, z: -76, width: 5, depth: 5, thickness: 1.0, zoneName: 'Lightning Span',
      moving: { axis: 'x', amplitude: 5.2, speed: 1.75, phase: 0.5 },
    },
    {
      id: 'l2_barge_z', x: 0, y: 14.5, z: -88, width: 4.8, depth: 4.8, thickness: 1.0, zoneName: 'Lightning Span',
      moving: { axis: 'z', amplitude: 4.2, speed: 1.7, phase: 2.0 },
    },
    { id: 'l2_bastion', x: 0, y: 16.0, z: -102, width: 13, depth: 13, thickness: 2.4, zoneName: 'Stormspire Bastion' },
    // High vertical Gale/Tether climb
    { id: 'l2_step_up_1', x: -6, y: 18.2, z: -115, width: 4.5, depth: 4.5, thickness: 1.6, zoneName: 'Cloudbreak Ascent' },
    { id: 'l2_step_up_2', x: 5, y: 20.5, z: -124, width: 4.5, depth: 4.5, thickness: 1.6, zoneName: 'Cloudbreak Ascent' },
    { id: 'l2_bridge_2a', x: 1.5, y: 21.2, z: -131, width: 3.6, depth: 3.6, thickness: 0.55, zoneName: 'Cloudbreak Ascent', bridgeGroup: 2 },
    { id: 'l2_gate', x: 0, y: 22.0, z: -141, width: 10, depth: 10, thickness: 2.2, zoneName: 'Stormward Threshold' },
    { id: 'l2_causeway', x: 0, y: 22.0, z: -150, width: 6.8, depth: 7.5, thickness: 2.0, zoneName: 'Stormward Threshold' },
    { id: 'l2_boss_arena', x: 0, y: 22.0, z: -178, width: 48, depth: 48, thickness: 3.4, shape: 'cylinder', radius: 24, zoneName: 'Stormward Sanctum' },
  ],
  checkpoints: [
    { index: 0, x: 0, y: 0, z: 3.6, zoneName: 'Stormgate Landing' },
    { index: 1, x: -3.5, y: 8.5, z: -41.5, zoneName: 'Tempest Watch' },
    { index: 2, x: 0, y: 16.0, z: -98.0, zoneName: 'Stormspire Bastion' },
    { index: 3, x: 0, y: 22.0, z: -139.0, zoneName: 'Stormward Threshold' },
  ],
  crystalSwitches: [
    { id: 1, x: -7.5, y: 9.8, z: -55.2, bridgeGroup: 1, duration: 13 },
    { id: 2, x: 5.0, y: 20.5, z: -122.5, bridgeGroup: 2, duration: 13 },
  ],
  grappleAnchors: [
    { x: 0, y: 13.5, z: -50.5 },
    { x: 0, y: 16.5, z: -70.0 },
    { x: -1.0, y: 24.5, z: -119.5 },
    { x: 0, y: 26.5, z: -134.0 },
  ],
  collectibles: [
    { type: 'shard', x: -4.5, y: 2.8, z: -12.5 },
    { type: 'shard', x: 4.5, y: 4.6, z: -21.5 },
    { type: 'shard', x: 0, y: 9.7, z: -44.0 },
    { type: 'vitality', x: 4.2, y: 9.7, z: -41.5 },
    { type: 'shard', x: -7.5, y: 11.0, z: -57.0 },
    { type: 'shard', x: 6.5, y: 12.7, z: -64.0 },
    { type: 'shard', x: 0, y: 14.5, z: -76.0 },
    { type: 'vitality', x: -4.5, y: 17.2, z: -100.0 },
    { type: 'shard', x: 4.5, y: 17.2, z: -100.0 },
    { type: 'shard', x: -6.0, y: 19.4, z: -115.0 },
    { type: 'shard', x: 5.0, y: 21.7, z: -124.0 },
    { type: 'vitality', x: -3.2, y: 23.2, z: -141.0 },
    { type: 'shard', x: -15, y: 23.2, z: -178 },
    { type: 'shard', x: 15, y: 23.2, z: -178 },
    { type: 'vitality', x: 0, y: 23.2, z: -195 },
  ],
  enemies: [
    { type: 'stalker', x: -4.5, y: 1.6, z: -12.5, patrolRadius: 1.8 },
    { type: 'wisp', x: 4.5, y: 3.4, z: -21.5, patrolRadius: 1.6 },
    { type: 'sentinel', x: 2.0, y: 8.5, z: -45.5, patrolRadius: 3.0 },
    { type: 'obelisk', x: -3.0, y: 8.5, z: -47.0, patrolRadius: 0 },
    { type: 'wisp', x: -7.5, y: 9.8, z: -57.0, patrolRadius: 1.5 },
    { type: 'drone', x: 6.5, y: 11.5, z: -64.0, patrolRadius: 1.8 },
    { type: 'sentinel', x: -2.5, y: 16.0, z: -103.5, patrolRadius: 3.0 },
    { type: 'stalker', x: 3.0, y: 16.0, z: -104.0, patrolRadius: 3.2 },
    { type: 'obelisk', x: 0, y: 16.0, z: -106.5, patrolRadius: 0 },
    { type: 'wisp', x: -6.0, y: 18.2, z: -115.0, patrolRadius: 1.5 },
    { type: 'drone', x: 5.0, y: 20.5, z: -124.0, patrolRadius: 1.6 },
    { type: 'stalker', x: 0, y: 22.0, z: -143.5, patrolRadius: 2.6 },
  ],
};

const LEVEL_3: LevelConfig = {
  levelNumber: 3,
  name: 'Obsidian Crucible',
  subtitle: 'Crumbling Runes & Molten Gauntlet',
  parkourDifficulty: 'Hard',
  skyColors: {
    top: '#1a0b16',
    mid: '#4d192e',
    horizon: '#df6b3b',
    fog: 0x3b1826,
    bg: 0x240e1a,
    stoneTint: 0xffd1b8,
    sunColor: 0xff6b35,
  },
  bossArena: {
    x: 0,
    y: 25.0,
    z: -186,
    radius: 25.0,
    triggerZ: -162,
    bossSpawn: { x: 0, y: 25.0, z: -194 },
  },
  boss: {
    name: 'Ignis Malakor, Crucible Titan',
    maxHp: 1560,
    speedMult: 1.35,
    cooldownMult: 0.72,
    volleyBonus: 3,
    skyBeamCount: 5,
    doubleShockwave: true,
    coreColor: 0xf97316,
    phase2Summons: ['stalker', 'sentinel', 'wisp'],
  },
  platforms: [
    { id: 'l3_start', x: 0, y: 0, z: 0, width: 11, depth: 11, thickness: 2.2, zoneName: 'Cinder Approach' },
    // Crumbling stepping stones!
    { id: 'l3_crumb_1', x: -3.5, y: 1.4, z: -10.5, width: 4.2, depth: 4.2, thickness: 1.2, zoneName: 'Fragile Causeway', crumbling: true },
    { id: 'l3_crumb_2', x: 3.8, y: 2.8, z: -18.5, width: 4.2, depth: 4.2, thickness: 1.2, zoneName: 'Fragile Causeway', crumbling: true },
    { id: 'l3_anchor_isle', x: 0, y: 4.2, z: -28.5, width: 7.5, depth: 7.5, thickness: 2.0, zoneName: 'Ember Outpost' },
    {
      id: 'l3_elev_1', x: 0, y: 7.4, z: -39.5, width: 4.5, depth: 4.5, thickness: 1.0, zoneName: 'Crucible Lift',
      moving: { axis: 'y', amplitude: 3.4, speed: 1.85, phase: 0 },
    },
    { id: 'l3_terrace', x: 0, y: 11.2, z: -51, width: 12.5, depth: 12.5, thickness: 2.2, zoneName: 'Obsidian Terrace' },
    // Twin crumbling + moving gauntlet
    { id: 'l3_crumb_3', x: -6.5, y: 12.5, z: -63.5, width: 4.0, depth: 4.0, thickness: 1.1, zoneName: 'Shatter Rift', crumbling: true },
    {
      id: 'l3_barge_fast', x: 0, y: 14.0, z: -73.5, width: 4.4, depth: 4.4, thickness: 1.0, zoneName: 'Shatter Rift',
      moving: { axis: 'x', amplitude: 6.0, speed: 2.1, phase: 0.4 },
    },
    { id: 'l3_crumb_4', x: 6.5, y: 15.5, z: -83.5, width: 4.0, depth: 4.0, thickness: 1.1, zoneName: 'Shatter Rift', crumbling: true },
    { id: 'l3_watch', x: 0, y: 17.0, z: -96, width: 13.5, depth: 13.5, thickness: 2.4, zoneName: 'Ashen Citadel' },
    // Resonance + vertical climb
    { id: 'l3_step_a', x: -5.5, y: 19.2, z: -109, width: 5.2, depth: 5.2, thickness: 1.6, zoneName: 'Furnace Steps' },
    { id: 'l3_bridge_1', x: -1.5, y: 20.5, z: -116, width: 3.4, depth: 3.4, thickness: 0.55, zoneName: 'Furnace Steps', bridgeGroup: 1 },
    { id: 'l3_step_b', x: 4.5, y: 21.8, z: -123, width: 4.8, depth: 4.8, thickness: 1.6, zoneName: 'Furnace Steps' },
    { id: 'l3_crumb_5', x: 0, y: 23.4, z: -133, width: 4.2, depth: 4.2, thickness: 1.1, zoneName: 'Furnace Steps', crumbling: true },
    { id: 'l3_gate', x: 0, y: 25.0, z: -146, width: 10.5, depth: 10.5, thickness: 2.2, zoneName: 'Crucible Threshold' },
    { id: 'l3_causeway', x: 0, y: 25.0, z: -156, width: 6.5, depth: 8.0, thickness: 2.0, zoneName: 'Crucible Threshold' },
    { id: 'l3_boss_arena', x: 0, y: 25.0, z: -186, width: 50, depth: 50, thickness: 3.5, shape: 'cylinder', radius: 25, zoneName: 'The Obsidian Crucible' },
  ],
  checkpoints: [
    { index: 0, x: 0, y: 0, z: 3.2, zoneName: 'Cinder Approach' },
    { index: 1, x: 0, y: 11.2, z: -48.0, zoneName: 'Obsidian Terrace' },
    { index: 2, x: 0, y: 17.0, z: -92.5, zoneName: 'Ashen Citadel' },
    { index: 3, x: 0, y: 25.0, z: -143.5, zoneName: 'Crucible Threshold' },
  ],
  crystalSwitches: [
    { id: 1, x: -5.5, y: 19.2, z: -107.2, bridgeGroup: 1, duration: 12 },
  ],
  grappleAnchors: [
    { x: 0, y: 8.5, z: -23.0 },
    { x: -3.0, y: 17.5, z: -68.5 },
    { x: 3.0, y: 19.5, z: -89.0 },
    { x: 0, y: 27.5, z: -128.0 },
    { x: 0, y: 28.5, z: -139.0 },
  ],
  collectibles: [
    { type: 'shard', x: -3.5, y: 2.6, z: -10.5 },
    { type: 'shard', x: 3.8, y: 4.0, z: -18.5 },
    { type: 'shard', x: 0, y: 5.4, z: -28.5 },
    { type: 'vitality', x: 4.5, y: 12.4, z: -48.0 },
    { type: 'shard', x: -4.5, y: 12.4, z: -48.0 },
    { type: 'shard', x: -6.5, y: 13.7, z: -63.5 },
    { type: 'shard', x: 0, y: 15.5, z: -73.5 },
    { type: 'shard', x: 6.5, y: 16.7, z: -83.5 },
    { type: 'vitality', x: 4.5, y: 18.2, z: -93.0 },
    { type: 'shard', x: -5.5, y: 20.4, z: -109.0 },
    { type: 'shard', x: 4.5, y: 23.0, z: -123.0 },
    { type: 'vitality', x: -3.5, y: 26.2, z: -146.0 },
    { type: 'shard', x: -16, y: 26.2, z: -186 },
    { type: 'shard', x: 16, y: 26.2, z: -186 },
    { type: 'vitality', x: 0, y: 26.2, z: -204 },
  ],
  enemies: [
    { type: 'wisp', x: 0, y: 4.2, z: -28.5, patrolRadius: 2.0 },
    { type: 'stalker', x: -3.2, y: 11.2, z: -52.5, patrolRadius: 3.2 },
    { type: 'sentinel', x: 3.2, y: 11.2, z: -53.0, patrolRadius: 3.2 },
    { type: 'obelisk', x: 0, y: 11.2, z: -55.0, patrolRadius: 0 },
    { type: 'drone', x: -6.5, y: 12.5, z: -63.5, patrolRadius: 1.5 },
    { type: 'wisp', x: 6.5, y: 15.5, z: -83.5, patrolRadius: 1.5 },
    { type: 'sentinel', x: -3.5, y: 17.0, z: -98.0, patrolRadius: 3.4 },
    { type: 'stalker', x: 3.5, y: 17.0, z: -98.5, patrolRadius: 3.4 },
    { type: 'drone', x: 0, y: 17.0, z: -100.5, patrolRadius: 2.4 },
    { type: 'obelisk', x: -4.0, y: 17.0, z: -101.0, patrolRadius: 0 },
    { type: 'wisp', x: -5.5, y: 19.2, z: -109.0, patrolRadius: 1.5 },
    { type: 'stalker', x: 4.5, y: 21.8, z: -123.0, patrolRadius: 1.8 },
    { type: 'sentinel', x: 0, y: 25.0, z: -148.5, patrolRadius: 3.0 },
    { type: 'obelisk', x: 3.2, y: 25.0, z: -149.0, patrolRadius: 0 },
  ],
};

const LEVEL_4: LevelConfig = {
  levelNumber: 4,
  name: 'Astral Zenith',
  subtitle: 'Mastery Gauntlet · Sovereign Summit',
  parkourDifficulty: 'Master',
  skyColors: {
    top: '#090418',
    mid: '#28144d',
    horizon: '#a855f7',
    fog: 0x20103d,
    bg: 0x130829,
    stoneTint: 0xe9d5ff,
    sunColor: 0xf0abfc,
  },
  bossArena: {
    x: 0,
    y: 28.0,
    z: -195,
    radius: 26.0,
    triggerZ: -170,
    bossSpawn: { x: 0, y: 28.0, z: -203 },
  },
  boss: {
    name: 'Malakor Prime, Sovereign of the Zenith',
    maxHp: 2100,
    speedMult: 1.5,
    cooldownMult: 0.62,
    volleyBonus: 4,
    skyBeamCount: 6,
    doubleShockwave: true,
    coreColor: 0xe879f9,
    phase2Summons: ['stalker', 'drone', 'stalker'],
  },
  platforms: [
    { id: 'l4_start', x: 0, y: 0, z: 0, width: 10.5, depth: 10.5, thickness: 2.2, zoneName: 'Zenith Threshold' },
    { id: 'l4_c1', x: -4.2, y: 1.8, z: -10.5, width: 3.8, depth: 3.8, thickness: 1.0, zoneName: 'Starlight Void', crumbling: true },
    { id: 'l4_c2', x: 4.2, y: 3.6, z: -19.5, width: 3.8, depth: 3.8, thickness: 1.0, zoneName: 'Starlight Void', crumbling: true },
    {
      id: 'l4_barge_1', x: 0, y: 5.4, z: -29.5, width: 4.2, depth: 4.2, thickness: 1.0, zoneName: 'Starlight Void',
      moving: { axis: 'x', amplitude: 5.8, speed: 2.2, phase: 0 },
    },
    { id: 'l4_terrace', x: 0, y: 7.5, z: -42, width: 12, depth: 12, thickness: 2.2, zoneName: 'Astral Observatory' },
    // Double vertical climb + crumbling hops
    {
      id: 'l4_elev_a', x: -6, y: 10.5, z: -53.5, width: 4.2, depth: 4.2, thickness: 1.0, zoneName: 'Prism Ascent',
      moving: { axis: 'y', amplitude: 3.2, speed: 2.0, phase: 0 },
    },
    { id: 'l4_c3', x: 0, y: 14.0, z: -63.5, width: 3.8, depth: 3.8, thickness: 1.0, zoneName: 'Prism Ascent', crumbling: true },
    { id: 'l4_bridge_1', x: 4.5, y: 15.2, z: -71.5, width: 3.4, depth: 3.4, thickness: 0.55, zoneName: 'Prism Ascent', bridgeGroup: 1 },
    { id: 'l4_mid_isle', x: 6, y: 16.5, z: -80, width: 5.5, depth: 5.5, thickness: 1.8, zoneName: 'Prism Ascent' },
    {
      id: 'l4_barge_2', x: 0, y: 18.0, z: -91, width: 4.2, depth: 4.2, thickness: 1.0, zoneName: 'Prism Ascent',
      moving: { axis: 'z', amplitude: 4.5, speed: 2.15, phase: 1.3 },
    },
    { id: 'l4_citadel', x: 0, y: 19.5, z: -105, width: 14, depth: 14, thickness: 2.4, zoneName: 'Zenith Bastion' },
    // Final expert sequence
    { id: 'l4_c4', x: -6.5, y: 21.5, z: -118, width: 3.8, depth: 3.8, thickness: 1.0, zoneName: 'Sovereign Bridge', crumbling: true },
    { id: 'l4_c5', x: 6.0, y: 23.5, z: -127, width: 3.8, depth: 3.8, thickness: 1.0, zoneName: 'Sovereign Bridge', crumbling: true },
    { id: 'l4_bridge_2', x: 0, y: 25.0, z: -136, width: 3.6, depth: 4.2, thickness: 0.55, zoneName: 'Sovereign Bridge', bridgeGroup: 2 },
    { id: 'l4_step_pre', x: 0, y: 26.2, z: -144, width: 5.2, depth: 5.2, thickness: 1.6, zoneName: 'Sovereign Bridge' },
    { id: 'l4_gate', x: 0, y: 28.0, z: -154.5, width: 10.5, depth: 10.5, thickness: 2.2, zoneName: 'Zenith Sanctum Gate' },
    { id: 'l4_causeway', x: 0, y: 28.0, z: -164, width: 6.5, depth: 8.5, thickness: 2.0, zoneName: 'Zenith Sanctum Gate' },
    { id: 'l4_boss_arena', x: 0, y: 28.0, z: -195, width: 52, depth: 52, thickness: 3.6, shape: 'cylinder', radius: 26, zoneName: 'Astral Zenith Sanctum' },
  ],
  checkpoints: [
    { index: 0, x: 0, y: 0, z: 3.0, zoneName: 'Zenith Threshold' },
    { index: 1, x: 0, y: 7.5, z: -39.0, zoneName: 'Astral Observatory' },
    { index: 2, x: 0, y: 19.5, z: -101.0, zoneName: 'Zenith Bastion' },
    { index: 3, x: 0, y: 28.0, z: -152.0, zoneName: 'Zenith Sanctum Gate' },
  ],
  crystalSwitches: [
    { id: 1, x: 0, y: 14.0, z: -62.2, bridgeGroup: 1, duration: 11 },
    { id: 2, x: 6.0, y: 23.5, z: -125.8, bridgeGroup: 2, duration: 11 },
  ],
  grappleAnchors: [
    { x: 0, y: 8.5, z: -24.5 },
    { x: -3.0, y: 16.5, z: -58.5 },
    { x: 3.0, y: 21.5, z: -85.5 },
    { x: -1.0, y: 26.5, z: -122.5 },
    { x: 0, y: 31.0, z: -140.0 },
  ],
  collectibles: [
    { type: 'shard', x: -4.2, y: 3.0, z: -10.5 },
    { type: 'shard', x: 4.2, y: 4.8, z: -19.5 },
    { type: 'shard', x: 0, y: 8.7, z: -42.0 },
    { type: 'vitality', x: 4.2, y: 8.7, z: -39.5 },
    { type: 'shard', x: 0, y: 15.2, z: -63.5 },
    { type: 'shard', x: 6.0, y: 17.7, z: -80.0 },
    { type: 'vitality', x: 4.5, y: 20.7, z: -101.5 },
    { type: 'shard', x: -4.5, y: 20.7, z: -101.5 },
    { type: 'shard', x: -6.5, y: 22.7, z: -118.0 },
    { type: 'shard', x: 6.0, y: 24.7, z: -127.0 },
    { type: 'vitality', x: -3.5, y: 29.2, z: -154.5 },
    { type: 'shard', x: 3.5, y: 29.2, z: -154.5 },
    { type: 'shard', x: -17, y: 29.2, z: -195 },
    { type: 'shard', x: 17, y: 29.2, z: -195 },
    { type: 'vitality', x: 0, y: 29.2, z: -214 },
  ],
  enemies: [
    { type: 'stalker', x: -4.2, y: 1.8, z: -10.5, patrolRadius: 1.2 },
    { type: 'wisp', x: 4.2, y: 3.6, z: -19.5, patrolRadius: 1.2 },
    { type: 'sentinel', x: -3.5, y: 7.5, z: -43.5, patrolRadius: 3.0 },
    { type: 'stalker', x: 3.5, y: 7.5, z: -44.0, patrolRadius: 3.2 },
    { type: 'obelisk', x: 0, y: 7.5, z: -46.0, patrolRadius: 0 },
    { type: 'drone', x: 6.0, y: 16.5, z: -80.0, patrolRadius: 1.8 },
    { type: 'sentinel', x: -4.0, y: 19.5, z: -106.5, patrolRadius: 3.4 },
    { type: 'sentinel', x: 4.0, y: 19.5, z: -106.5, patrolRadius: 3.4 },
    { type: 'stalker', x: 0, y: 19.5, z: -108.5, patrolRadius: 3.6 },
    { type: 'obelisk', x: -4.5, y: 19.5, z: -110.0, patrolRadius: 0 },
    { type: 'obelisk', x: 4.5, y: 19.5, z: -110.0, patrolRadius: 0 },
    { type: 'drone', x: 0, y: 19.5, z: -104.0, patrolRadius: 2.5 },
    { type: 'wisp', x: 0, y: 26.2, z: -144.0, patrolRadius: 1.6 },
    { type: 'stalker', x: -2.8, y: 28.0, z: -157.0, patrolRadius: 2.8 },
    { type: 'drone', x: 2.8, y: 28.0, z: -157.0, patrolRadius: 2.0 },
  ],
};

export const BASE_LEVELS: LevelConfig[] = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4];

export const LEVEL_SUMMARIES: LevelSummary[] = BASE_LEVELS.map((lvl) => ({
  levelNumber: lvl.levelNumber,
  name: lvl.name,
  subtitle: lvl.subtitle,
  skyTop: lvl.skyColors.top,
  skyHorizon: lvl.skyColors.horizon,
  bossName: lvl.boss.name,
  enemyCount: lvl.enemies.length,
  parkourDifficulty: lvl.parkourDifficulty,
}));

export function getLevelConfig(levelNumber: number): LevelConfig {
  const clampedIdx = Math.min(BASE_LEVELS.length - 1, Math.max(0, levelNumber - 1));
  const base = BASE_LEVELS[clampedIdx];
  const ascension = Math.max(0, levelNumber - BASE_LEVELS.length);
  if (ascension === 0) return base;

  // Endless Ascension scaling beyond Level 4!
  return {
    ...base,
    levelNumber,
    name: `${base.name} (Ascension +${ascension})`,
    subtitle: `Endless Mastery · Tier ${levelNumber}`,
    boss: {
      ...base.boss,
      name: `${base.boss.name} +${ascension}`,
      maxHp: Math.round(base.boss.maxHp * (1 + ascension * 0.28)),
      speedMult: base.boss.speedMult + ascension * 0.1,
      cooldownMult: Math.max(0.42, base.boss.cooldownMult * Math.pow(0.92, ascension)),
      volleyBonus: base.boss.volleyBonus + ascension,
      skyBeamCount: Math.min(8, base.boss.skyBeamCount + ascension),
    },
  };
}

export const ENDLESS_LEVEL_CONFIG: LevelConfig = {
  levelNumber: 99,
  name: 'The Eternal Spire',
  subtitle: 'Endless Astral Rift · Escalating Waves & Titans',
  parkourDifficulty: 'Infinite',
  skyColors: {
    top: '#070312',
    mid: '#1e1040',
    horizon: '#ec4899',
    fog: 0x1a0c34,
    bg: 0x100722,
    stoneTint: 0xf5d0fe,
    sunColor: 0xf472b6,
  },
  bossArena: {
    x: 0,
    y: 0,
    z: 0,
    radius: 26.0,
    triggerZ: 999,
    bossSpawn: { x: 0, y: 0, z: -14 },
  },
  boss: {
    name: 'Astral Echo Colossus',
    maxHp: 1200,
    speedMult: 1.25,
    cooldownMult: 0.78,
    volleyBonus: 2,
    skyBeamCount: 4,
    doubleShockwave: true,
    coreColor: 0xf472b6,
    phase2Summons: ['stalker', 'wisp'],
  },
  platforms: [
    { id: 'endless_nexus', x: 0, y: 0, z: 0, width: 52, depth: 52, thickness: 3.4, shape: 'cylinder', radius: 26, zoneName: 'Eternal Nexus' },
    { id: 'endless_west', x: -24, y: 5.5, z: 0, width: 7.5, depth: 7.5, thickness: 1.8, zoneName: 'West Bastion' },
    { id: 'endless_east', x: 24, y: 5.5, z: 0, width: 7.5, depth: 7.5, thickness: 1.8, zoneName: 'East Bastion' },
    { id: 'endless_north', x: 0, y: 5.5, z: -24, width: 7.5, depth: 7.5, thickness: 1.8, zoneName: 'North Bastion' },
    { id: 'endless_south', x: 0, y: 5.5, z: 24, width: 7.5, depth: 7.5, thickness: 1.8, zoneName: 'South Bastion' },
    {
      id: 'endless_barge_1', x: -12, y: 9.2, z: -12, width: 5.0, depth: 5.0, thickness: 1.0, zoneName: 'Skyway Ring',
      moving: { axis: 'x', amplitude: 6.5, speed: 1.5, phase: 0 },
    },
    {
      id: 'endless_barge_2', x: 12, y: 9.2, z: 12, width: 5.0, depth: 5.0, thickness: 1.0, zoneName: 'Skyway Ring',
      moving: { axis: 'z', amplitude: 6.5, speed: 1.5, phase: 1.5 },
    },
  ],
  checkpoints: [
    { index: 0, x: 0, y: 0, z: 12, zoneName: 'Eternal Nexus' },
  ],
  crystalSwitches: [],
  grappleAnchors: [
    { x: 0, y: 15.0, z: 0 },
    { x: -16, y: 12.5, z: 0 },
    { x: 16, y: 12.5, z: 0 },
    { x: 0, y: 12.5, z: -16 },
    { x: 0, y: 12.5, z: 16 },
  ],
  collectibles: [
    { type: 'shard', x: -24, y: 6.7, z: 0 },
    { type: 'shard', x: 24, y: 6.7, z: 0 },
    { type: 'shard', x: 0, y: 6.7, z: -24 },
    { type: 'shard', x: 0, y: 6.7, z: 24 },
    { type: 'vitality', x: -14, y: 1.2, z: 14 },
    { type: 'vitality', x: 14, y: 1.2, z: -14 },
  ],
  enemies: [],
};

