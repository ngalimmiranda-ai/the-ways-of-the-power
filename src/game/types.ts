export type GamePhase = 'title' | 'story' | 'playing' | 'paused' | 'defeat' | 'victory';

export type SpellId = 'bolt' | 'blink' | 'gale' | 'starfall' | 'aegis' | 'tether';

export interface SpellStatus {
  id: SpellId;
  name: string;
  keyLabel: string;
  mobilityRole: string;
  combatRole: string;
  manaCost: number;
  cooldown: number;
  remainingCooldown: number;
  ready: boolean;
  activeRemaining?: number;
}

export interface BossHudState {
  active: boolean;
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  defeated: boolean;
}

export interface LevelSummary {
  levelNumber: number;
  name: string;
  subtitle: string;
  skyTop: string;
  skyHorizon: string;
  bossName: string;
  enemyCount: number;
  parkourDifficulty: string;
}

export interface StoryBeat {
  id: string;
  chapterLabel: string;
  title: string;
  paragraphs: string[];
  actionLabel: string;
  kind: 'intro' | 'epilogue' | 'endless';
  targetLevel?: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  currentLevel: number;
  maxUnlockedLevel: number;
  levelName: string;
  levelSubtitle: string;
  totalLevels: number;
  heroLevel: number;
  heroXp: number;
  heroXpToNext: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  score: number;
  shards: number;
  totalShards: number;
  checkpointIndex: number;
  totalCheckpoints: number;
  zoneName: string;
  elapsedSeconds: number;
  isPointerLocked: boolean;
  isGrounded: boolean;
  glideActive: boolean;
  aegisActive: boolean;
  tetherSwinging: boolean;
  tetherLength: number;
  tetherPendingRelease: boolean;
  isEndlessMode: boolean;
  endlessUnlocked: boolean;
  endlessWave: number;
  endlessDifficulty: number;
  bestEndlessWave: number;
  bestEndlessScore: number;
  activeStory: StoryBeat | null;
  bannerText: string | null;
  spells: SpellStatus[];
  boss: BossHudState;
  enemiesRemaining: number;
  enemiesTotal: number;
  clearedLevels: number[];
}
