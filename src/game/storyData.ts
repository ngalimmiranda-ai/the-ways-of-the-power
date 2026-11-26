import { StoryBeat } from './types';

export const STAGE_INTROS: Record<number, StoryBeat> = {
  1: {
    id: 'stage_1_intro',
    chapterLabel: 'Chapter I · The Shattered Loom',
    title: 'Sunstone Citadel',
    paragraphs: [
      'Centuries ago, the floating sanctuaries of Aetheris were bound by the Astral Loom. When Arch-Warden Malakor shattered the Loom to claim its starlight, the sky-citadels drifted apart and their ancient guardians turned hostile.',
      'As the last Loomweaver, awaken at the Sunstone Courtyard. Use your Arcane Bolt to rekindle resonance bridges, swing across chasms with your Astral Tether, and defeat Malakor’s outer avatar.',
    ],
    actionLabel: 'Enter Sunstone Citadel',
    kind: 'intro',
    targetLevel: 1,
  },
  2: {
    id: 'stage_2_intro',
    chapterLabel: 'Chapter II · Tempest Above the Clouds',
    title: 'Verdant Stormspire',
    paragraphs: [
      'With the first Loom-shard reclaimed, the emerald tempest above the Spire parts to reveal the Stormward Bastion. Here, Void Stalkers slip through shadows and Frost Obelisks rain cryo-mortars across drifting lifts.',
      'Master your Gale Updraft and pendulum Tether swings to ascend the wind-carved towers and topple Vaelkor, the Stormward Colossus.',
    ],
    actionLabel: 'Ascend Stormspire',
    kind: 'intro',
    targetLevel: 2,
  },
  3: {
    id: 'stage_3_intro',
    chapterLabel: 'Chapter III · Heart of the Furnace',
    title: 'Obsidian Crucible',
    paragraphs: [
      'Higher still, the sky burns amber with volcanic ash. The ancient rune-stones here fracture seconds after touching them, demanding swift momentum, Blink Dashes, and well-timed Aegis Shields.',
      'Cross the crumbling causeways and extinguish Ignis Malakor before the Crucible consumes the remaining shards of the Loom.',
    ],
    actionLabel: 'Enter the Crucible',
    kind: 'intro',
    targetLevel: 3,
  },
  4: {
    id: 'stage_4_intro',
    chapterLabel: 'Chapter IV · Summit of the Cosmos',
    title: 'Astral Zenith',
    paragraphs: [
      'At the edge of the starlit firmament lies the Astral Zenith, where Malakor Prime sits enthroned amidst the shattered Crown of Aetheris.',
      'Every power you have honed—Bolt, Blink, Gale, Starfall, Aegis, and Tether—will be tested across crumbling zenith spans before the final sovereign confrontation.',
    ],
    actionLabel: 'Challenge Malakor Prime',
    kind: 'intro',
    targetLevel: 4,
  },
};

export const STAGE_EPILOGUES: Record<number, StoryBeat> = {
  1: {
    id: 'stage_1_epilogue',
    chapterLabel: 'Chapter I Complete',
    title: 'The First Strand Rewoven',
    paragraphs: [
      'Malakor’s sentinel avatar crumbles into golden dust. The Sunstone Loom-shard rises into orbit, illuminating the emerald tempests of the Stormspire far above.',
    ],
    actionLabel: 'Continue to Chapter II',
    kind: 'epilogue',
    targetLevel: 2,
  },
  2: {
    id: 'stage_2_epilogue',
    chapterLabel: 'Chapter II Complete',
    title: 'Calm After the Gale',
    paragraphs: [
      'Vaelkor collapses across the Stormward Sanctum. The swirling storm-wall clears, revealing the ember-lit peaks of the Obsidian Crucible.',
    ],
    actionLabel: 'Continue to Chapter III',
    kind: 'epilogue',
    targetLevel: 3,
  },
  3: {
    id: 'stage_3_epilogue',
    chapterLabel: 'Chapter III Complete',
    title: 'Ashes of the Crucible',
    paragraphs: [
      'The Crucible Titan shatters. Three of the four Astral Strands now hum in unison, pointing straight toward the starlit Astral Zenith.',
    ],
    actionLabel: 'Continue to Final Chapter',
    kind: 'epilogue',
    targetLevel: 4,
  },
  4: {
    id: 'stage_4_epilogue',
    chapterLabel: 'Campaign Complete · The Loom Restored',
    title: 'Sovereign of the Skyways',
    paragraphs: [
      'With a final blinding burst of starlight, Malakor Prime falls silent. The four shards of the Astral Loom fuse together overhead, binding the floating islands of Aetheris in peace once more.',
      'Yet beyond the restored sky lies the Eternal Spire—an endless rift of surging astral echoes. Endless Mode is now unlocked for true Loomweavers.',
    ],
    actionLabel: 'Unlock Endless Mode',
    kind: 'endless',
  },
};

export const ENDLESS_INTRO: StoryBeat = {
  id: 'endless_intro',
  chapterLabel: 'Unlocked Mastery · The Eternal Spire',
  title: 'Endless Astral Rift',
  paragraphs: [
    'Within the heart of the restored Loom lies an infinite echo of every guardian and colossus across time. Enemies grow swifter and deadlier with every passing wave, sky-beams tear through the arena, and a Colossus Titan descends every third wave.',
    'Grapple across the Nexus platforms with your Astral Tether, harvest shards to sustain your mana, and see how long you can endure.',
  ],
  actionLabel: 'Enter Endless Mode',
  kind: 'endless',
};
