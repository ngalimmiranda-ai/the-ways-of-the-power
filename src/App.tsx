import { useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameEngine } from './game/engine';
import { HudSnapshot, SpellId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  currentLevel: 1,
  maxUnlockedLevel: 1,
  levelName: 'Sunstone Citadel',
  levelSubtitle: 'Awakening Skyway · Balanced Parkour',
  totalLevels: 4,
  heroLevel: 1,
  heroXp: 0,
  heroXpToNext: 120,
  hp: 100,
  maxHp: 100,
  mana: 100,
  maxMana: 100,
  score: 0,
  shards: 0,
  totalShards: 15,
  checkpointIndex: 0,
  totalCheckpoints: 4,
  zoneName: 'Sunstone Courtyard',
  elapsedSeconds: 0,
  isPointerLocked: false,
  isGrounded: true,
  glideActive: false,
  aegisActive: false,
  tetherSwinging: false,
  tetherLength: 0,
  tetherPendingRelease: false,
  isEndlessMode: false,
  endlessUnlocked: false,
  endlessWave: 0,
  endlessDifficulty: 1,
  bestEndlessWave: 0,
  bestEndlessScore: 0,
  activeStory: null,
  bannerText: null,
  enemiesRemaining: 10,
  enemiesTotal: 10,
  clearedLevels: [],
  spells: [
    {
      id: 'bolt',
      name: 'Arcane Bolt',
      keyLabel: 'LMB / F',
      mobilityRole: 'Activates sky-bridges',
      combatRole: 'Homing arcane shot',
      manaCost: 8,
      cooldown: 0.26,
      remainingCooldown: 0,
      ready: true,
    },
    {
      id: 'blink',
      name: 'Blink Dash',
      keyLabel: 'Shift / RMB',
      mobilityRole: '7.8m warp + i-frames',
      combatRole: 'Implosion nova',
      manaCost: 16,
      cooldown: 1.4,
      remainingCooldown: 0,
      ready: true,
    },
    {
      id: 'gale',
      name: 'Gale Updraft',
      keyLabel: 'E',
      mobilityRole: 'High launch + glide',
      combatRole: 'Radial knockback',
      manaCost: 20,
      cooldown: 2.5,
      remainingCooldown: 0,
      ready: true,
    },
    {
      id: 'starfall',
      name: 'Starfall Slam',
      keyLabel: 'R / Q',
      mobilityRole: 'Precision aerial dive',
      combatRole: 'Crater shockwave',
      manaCost: 28,
      cooldown: 3.8,
      remainingCooldown: 0,
      ready: true,
    },
    {
      id: 'aegis',
      name: 'Aegis Shield',
      keyLabel: 'C / 1',
      mobilityRole: '+38% sprint & air speed',
      combatRole: 'Reflects bolts & pulse',
      manaCost: 24,
      cooldown: 6.5,
      remainingCooldown: 0,
      ready: true,
    },
    {
      id: 'tether',
      name: 'Astral Tether',
      keyLabel: 'V / 2',
      mobilityRole: 'Swing on any platform · Hold retract · 2x tap release',
      combatRole: 'Zip-strike enemies',
      manaCost: 12,
      cooldown: 1.2,
      remainingCooldown: 0,
      ready: true,
    },
  ],
  boss: {
    active: false,
    name: 'Malakor, the Astral Colossus',
    subtitle: 'Phase I · Sanctum Warden',
    hp: 680,
    maxHp: 680,
    phase: 1,
    defeated: false,
  },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine(mount, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    engineRef.current?.sound.setMuted(next);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b0e17]">
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      <GameHUD
        hud={hud}
        muted={muted}
        onStart={(lvl) => engineRef.current?.startGame(lvl)}
        onStartEndless={() => engineRef.current?.startEndlessMode(true)}
        onConfirmStory={() => engineRef.current?.confirmStory()}
        onSelectLevel={(lvl) => engineRef.current?.selectLevel(lvl)}
        onNextLevel={() => engineRef.current?.advanceNextLevel()}
        onResume={() => engineRef.current?.setPhase('playing')}
        onPause={() => engineRef.current?.setPhase('paused')}
        onRespawn={() => engineRef.current?.respawnAtCheckpoint()}
        onRestart={() => engineRef.current?.startGame(hud.currentLevel)}
        onReturnToTitle={() => engineRef.current?.setPhase('title')}
        onToggleMute={handleToggleMute}
        onCastSpell={(id: SpellId) => engineRef.current?.triggerSpellFromUi(id)}
        onTetherRelease={() => engineRef.current?.releaseTetherFromUi()}
      />
    </div>
  );
}
