import React, { useEffect, useState } from 'react';
import {
  Anchor,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Flame,
  Infinity as InfinityIcon,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { LEVEL_SUMMARIES } from '../game/levelData';
import { STAGE_INTROS } from '../game/storyData';
import { HudSnapshot, SpellId } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  onStart: (levelNumber?: number) => void;
  onStartEndless: () => void;
  onConfirmStory: () => void;
  onSelectLevel: (levelNumber: number) => void;
  onNextLevel: () => void;
  onResume: () => void;
  onPause: () => void;
  onRespawn: () => void;
  onRestart: () => void;
  onReturnToTitle: () => void;
  onToggleMute: () => void;
  onCastSpell: (id: SpellId) => void;
  onTetherRelease: () => void;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function SpellIcon({ id }: { id: SpellId }) {
  switch (id) {
    case 'bolt':
      return <Sparkles className="w-4 h-4 text-sky-300" />;
    case 'blink':
      return <Zap className="w-4 h-4 text-indigo-300" />;
    case 'gale':
      return <Wind className="w-4 h-4 text-emerald-300" />;
    case 'starfall':
      return <Flame className="w-4 h-4 text-amber-300" />;
    case 'aegis':
      return <Shield className="w-4 h-4 text-yellow-300" />;
    case 'tether':
      return <Anchor className="w-4 h-4 text-cyan-300" />;
  }
}

const SPELL_ACCENTS: Record<SpellId, string> = {
  bolt: 'border-sky-400/40 bg-sky-500/15',
  blink: 'border-indigo-400/40 bg-indigo-500/15',
  gale: 'border-emerald-400/40 bg-emerald-500/15',
  starfall: 'border-amber-400/40 bg-amber-500/15',
  aegis: 'border-yellow-400/40 bg-yellow-500/15',
  tether: 'border-cyan-400/40 bg-cyan-500/15',
};

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  onStart,
  onStartEndless,
  onConfirmStory,
  onSelectLevel,
  onNextLevel,
  onResume,
  onPause,
  onRespawn,
  onRestart,
  onReturnToTitle,
  onToggleMute,
  onCastSpell,
  onTetherRelease,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH' && hud.phase === 'playing') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.phase]);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const manaPct = Math.max(0, Math.min(100, (hud.mana / hud.maxMana) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.heroXp / hud.heroXpToNext) * 100));
  const bossPct = Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100));
  const selectedStoryIntro = STAGE_INTROS[hud.currentLevel];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* TOP BAR */}
      {hud.phase !== 'title' && (
        <div className="flex items-start justify-between gap-4">
          {/* Top-Left Vitals, Stage / Endless Wave & Mage Rank */}
          <div className="pointer-events-auto w-68 sm:w-76 rounded-lg border border-white/12 bg-[#0b0e18]/88 px-4 py-3 shadow-lg">
            <div className="flex items-baseline justify-between text-xs text-slate-300 mb-1 gap-2">
              {hud.isEndlessMode ? (
                <>
                  <span className="font-semibold text-fuchsia-200 truncate">
                    Endless · Wave {hud.endlessWave}
                  </span>
                  <span className="font-mono-num text-fuchsia-300 shrink-0">
                    {hud.endlessDifficulty.toFixed(1)}x Threat
                  </span>
                </>
              ) : (
                <>
                  <span className="font-semibold text-amber-200 truncate">
                    Stage {hud.currentLevel} · {hud.levelName}
                  </span>
                  <span className="font-mono-num text-slate-400 shrink-0">
                    CP {hud.checkpointIndex + 1}/{hud.totalCheckpoints}
                  </span>
                </>
              )}
            </div>
            <div className="text-[11px] text-slate-400 truncate mb-2">
              {hud.zoneName} · Rank {hud.heroLevel}
              {hud.isEndlessMode ? ` · ${hud.enemiesRemaining} Hostiles` : ''}
            </div>

            {/* Health */}
            <div className="mb-1.5">
              <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
                <span>Health</span>
                <span className="font-mono-num text-rose-300">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="h-2 w-full rounded-sm bg-slate-800/90 overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-[width] duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>

            {/* Mana */}
            <div className="mb-1.5">
              <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
                <span>Mana</span>
                <span className="font-mono-num text-sky-300">
                  {hud.mana}/{hud.maxMana}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-sm bg-slate-800/90 overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-[width] duration-100"
                  style={{ width: `${manaPct}%` }}
                />
              </div>
            </div>

            {/* Arcane XP */}
            <div className="mb-2">
              <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                <span>Arcane XP</span>
                <span className="font-mono-num text-amber-300">
                  {hud.heroXp}/{hud.heroXpToNext}
                </span>
              </div>
              <div className="h-1 w-full rounded-sm bg-slate-800/90 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-[width] duration-150"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-300 font-mono-num border-t border-white/10 pt-2">
              {hud.isEndlessMode ? (
                <span>Best W{Math.max(hud.bestEndlessWave, hud.endlessWave)}</span>
              ) : (
                <span>
                  Shards {hud.shards}/{hud.totalShards}
                </span>
              )}
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span>Score {hud.score}</span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span>{formatTime(hud.elapsedSeconds)}</span>
            </div>
          </div>

          {/* Top-Center Boss Bar */}
          {hud.boss.active && !hud.boss.defeated && (
            <div className="hidden md:flex flex-col items-center w-full max-w-md rounded-lg border border-amber-400/25 bg-[#0b0e18]/90 px-5 py-3 shadow-lg">
              <div className="flex w-full items-baseline justify-between mb-1.5">
                <span className="font-display text-sm font-bold tracking-wide text-amber-200">
                  {hud.boss.name}
                </span>
                <span className="text-xs text-slate-300 font-mono-num">
                  {hud.boss.hp}/{hud.boss.maxHp}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-sm bg-slate-800 overflow-hidden mb-1">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 via-fuchsia-500 to-amber-400 transition-[width] duration-150"
                  style={{ width: `${bossPct}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-400">{hud.boss.subtitle}</div>
            </div>
          )}

          {/* Top-Right Utility Controls */}
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-[#0b0e18]/88 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {hud.phase === 'playing' && (
              <button
                type="button"
                onClick={onPause}
                aria-label="Pause game"
                className="flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0b0e18]/88 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Boss Bar */}
      {hud.phase === 'playing' && hud.boss.active && !hud.boss.defeated && (
        <div className="md:hidden mx-auto mt-2 w-full max-w-sm rounded-lg border border-amber-400/25 bg-[#0b0e18]/90 px-4 py-2">
          <div className="flex items-baseline justify-between text-xs mb-1">
            <span className="font-display font-bold text-amber-200">{hud.boss.name}</span>
            <span className="font-mono-num text-slate-300">
              {hud.boss.hp}/{hud.boss.maxHp}
            </span>
          </div>
          <div className="h-2 w-full rounded-sm bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-rose-500 transition-[width] duration-150"
              style={{ width: `${bossPct}%` }}
            />
          </div>
        </div>
      )}

      {/* CENTER BANNER + CROSSHAIR + ACTIVE POWER PROMPTS */}
      {hud.phase === 'playing' && (
        <div className="relative flex-1 flex flex-col items-center justify-center">
          <div className="w-2 h-2 rounded-full border border-sky-300/70 bg-sky-200/30" />

          {hud.bannerText && (
            <div className="mt-6 rounded-lg border border-amber-300/30 bg-[#0b0e18]/90 px-5 py-2 text-center shadow-lg">
              <span className="font-display text-sm sm:text-base font-semibold tracking-wide text-amber-100">
                {hud.bannerText}
              </span>
            </div>
          )}

          {hud.tetherSwinging && (
            <div
              className={`mt-2.5 text-xs font-medium bg-[#0b0e18]/88 px-3.5 py-1.5 rounded border ${
                hud.tetherPendingRelease
                  ? 'text-amber-200 border-amber-400/50'
                  : 'text-cyan-200 border-cyan-400/40'
              }`}
            >
              {hud.tetherPendingRelease
                ? `Tether Hooked (${hud.tetherLength.toFixed(1)}m) · Press V / 2 once more to Release`
                : `Tether Swinging (${hud.tetherLength.toFixed(1)}m) · Hold V to Retract · Press V Twice to Release`}
            </div>
          )}

          {hud.glideActive && !hud.isGrounded && !hud.tetherSwinging && (
            <div className="mt-2 text-xs font-medium text-emerald-300 bg-[#0b0e18]/80 px-3 py-1 rounded border border-emerald-400/30">
              Hold Space to Glide
            </div>
          )}

          {hud.aegisActive && (
            <div className="mt-1.5 text-xs font-medium text-yellow-300 bg-[#0b0e18]/80 px-3 py-1 rounded border border-yellow-400/30">
              Aegis Shield Active · Reflecting Bolts
            </div>
          )}
        </div>
      )}

      {/* COLLAPSIBLE BOTTOM 6-SPELL DOCK */}
      {hud.phase === 'playing' && (
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-md border border-white/12 bg-[#0b0e18]/88 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Show Powers (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Hide Powers (H)</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto w-full max-w-[1060px] rounded-xl border border-white/12 bg-[#0b0e18]/90 px-3 py-2.5 shadow-2xl">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {hud.spells.map((sp) => {
                  const cdRatio =
                    sp.cooldown > 0 ? Math.min(1, sp.remainingCooldown / sp.cooldown) : 0;
                  const isTetherActive = sp.id === 'tether' && hud.tetherSwinging;

                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={sp.id === 'tether' ? undefined : () => onCastSpell(sp.id)}
                      onPointerDown={
                        sp.id === 'tether'
                          ? (e) => {
                              e.preventDefault();
                              onCastSpell('tether');
                            }
                          : undefined
                      }
                      onPointerUp={sp.id === 'tether' ? onTetherRelease : undefined}
                      onPointerLeave={sp.id === 'tether' ? onTetherRelease : undefined}
                      onPointerCancel={sp.id === 'tether' ? onTetherRelease : undefined}
                      className={`relative flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer overflow-hidden ${
                        isTetherActive
                          ? 'border-cyan-300 bg-cyan-500/25'
                          : sp.ready
                            ? `${SPELL_ACCENTS[sp.id]} hover:border-white/35`
                            : 'border-white/10 bg-slate-900/80 opacity-65'
                      }`}
                    >
                      {cdRatio > 0 && !isTetherActive && (
                        <div
                          className="absolute inset-0 bg-slate-950/75 pointer-events-none"
                          style={{ height: `${cdRatio * 100}%` }}
                        />
                      )}
                      <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-950/70 border border-white/10">
                        <SpellIcon id={sp.id} />
                      </div>
                      <div className="relative z-10 min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-slate-100 truncate">
                            {sp.name}
                          </span>
                          <span className="font-mono-num text-[10px] text-slate-300 shrink-0">
                            {isTetherActive
                              ? 'SWING'
                              : sp.remainingCooldown > 0.05
                                ? `${sp.remainingCooldown.toFixed(1)}s`
                                : sp.keyLabel}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-300 truncate mt-0.5">
                          {sp.mobilityRole}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {sp.combatRole}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-400 border-t border-white/8 pt-1.5">
                <span>WASD Move</span>
                <span aria-hidden="true">·</span>
                <span>Space Jump / Glide</span>
                <span aria-hidden="true">·</span>
                <span>Drag or Arrows Camera</span>
                <span aria-hidden="true">·</span>
                <span>Tether (V): Hook Any Platform · Hold to Retract · 2x Press to Release</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TITLE & STAGE SELECT OVERLAY */}
      {hud.phase === 'title' && (
        <div className="pointer-events-auto m-auto w-full max-w-3xl rounded-xl border border-white/15 bg-[#0b0e18]/92 p-6 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto">
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-2">
            <p className="text-xs font-medium tracking-wide text-amber-300">
              Chronicle of the Astral Loom
            </p>
            <span className="text-xs font-mono-num text-slate-300">
              Mage Rank {hud.heroLevel} · +{Math.round((hud.heroLevel - 1) * 12)}% Spell Power
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight mb-2 text-balance">
            Aether Spire
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed mb-4">
            Arch-Warden Malakor shattered the Astral Loom, sending the sky-citadels of Aetheris adrift.
            Wield six dual-purpose spells, swing across any platform with your Astral Tether, and reclaim all four realms to unlock the Eternal Spire.
          </p>

          {/* STAGE SELECTOR */}
          <div className="mb-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-200 mb-2">
              <span>Story Campaign ({hud.clearedLevels.length}/{hud.totalLevels} Cleared)</span>
              {selectedStoryIntro && (
                <span className="text-[11px] font-normal text-amber-200/90 flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{selectedStoryIntro.chapterLabel}</span>
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {LEVEL_SUMMARIES.map((lvl) => {
                const unlocked = lvl.levelNumber <= hud.maxUnlockedLevel;
                const cleared = hud.clearedLevels.includes(lvl.levelNumber);
                const selected = hud.currentLevel === lvl.levelNumber;

                return (
                  <button
                    key={lvl.levelNumber}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectLevel(lvl.levelNumber)}
                    className={`flex items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
                      !unlocked
                        ? 'border-white/8 bg-slate-900/45 opacity-55 cursor-not-allowed'
                        : selected
                          ? 'border-amber-400 bg-amber-500/12 cursor-pointer'
                          : 'border-white/12 bg-slate-900/75 hover:border-white/30 cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold text-white">
                        <span>
                          Level {lvl.levelNumber}: {lvl.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5 truncate">
                        {lvl.bossName}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 font-mono-num">
                        {lvl.parkourDifficulty} Parkour · {lvl.enemyCount} Enemies
                      </div>
                    </div>
                    <div className="shrink-0 text-[11px] font-medium">
                      {!unlocked ? (
                        <span className="flex items-center gap-1 text-slate-400">
                          <Lock className="w-3.5 h-3.5" />
                          Locked
                        </span>
                      ) : cleared ? (
                        <span className="text-emerald-300">Cleared</span>
                      ) : (
                        <span className="text-amber-300">Open</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* ENDLESS MODE UNLOCKABLE CARD */}
            <button
              type="button"
              disabled={!hud.endlessUnlocked}
              onClick={onStartEndless}
              className={`mt-2.5 w-full flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                hud.endlessUnlocked
                  ? 'border-fuchsia-400/50 bg-fuchsia-500/12 hover:bg-fuchsia-500/20 cursor-pointer'
                  : 'border-white/10 bg-slate-900/45 opacity-65 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
                    hud.endlessUnlocked
                      ? 'border-fuchsia-400/40 bg-fuchsia-500/20 text-fuchsia-200'
                      : 'border-white/10 bg-slate-950/70 text-slate-400'
                  }`}
                >
                  {hud.endlessUnlocked ? (
                    <InfinityIcon className="w-4 h-4" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white">
                    Endless Mode · The Eternal Spire
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {hud.endlessUnlocked
                      ? 'Escalating endless waves, sky-beams & Colossus titans every 3rd wave.'
                      : `Complete all 4 Story Stages to unlock (${hud.clearedLevels.length}/4 cleared).`}
                  </div>
                </div>
              </div>
              <div className="shrink-0 text-right font-mono-num text-[11px]">
                {hud.endlessUnlocked ? (
                  <div>
                    <div className="text-fuchsia-200 font-semibold">Enter Rift</div>
                    {hud.bestEndlessWave > 0 && (
                      <div className="text-slate-400">
                        Best W{hud.bestEndlessWave} · {hud.bestEndlessScore}
                      </div>
                    )}
                  </div>
                ) : (
                  <span className="text-slate-400">Locked</span>
                )}
              </div>
            </button>
          </div>

          {/* 6 POWERS OVERVIEW */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-6 text-[11px]">
            {hud.spells.map((sp) => (
              <div
                key={sp.id}
                className="rounded-lg border border-white/10 bg-slate-900/75 p-2.5"
              >
                <div className="flex items-center justify-between gap-1 font-semibold text-slate-100 mb-0.5">
                  <span className="truncate">{sp.name}</span>
                  <span className="font-mono-num text-[10px] text-amber-300 shrink-0">
                    {sp.keyLabel}
                  </span>
                </div>
                <div className="text-slate-300 truncate">{sp.mobilityRole}</div>
                <div className="text-slate-400 truncate">{sp.combatRole}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onStart(hud.currentLevel)}
              className="flex items-center gap-2 rounded-lg bg-amber-400 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Story Level {hud.currentLevel}</span>
            </button>
            <div className="text-xs text-slate-400">
              WASD Move · Space Jump / Glide · V Tether Swing
            </div>
          </div>
        </div>
      )}

      {/* STORY CHAPTER MODAL */}
      {hud.phase === 'story' && hud.activeStory && (
        <div className="pointer-events-auto m-auto w-full max-w-xl rounded-xl border border-amber-400/30 bg-[#0b0e18]/94 p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-300 mb-2">
            <BookOpen className="w-4 h-4" />
            <span>{hud.activeStory.chapterLabel}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-4">
            {hud.activeStory.title}
          </h2>
          <div className="space-y-3.5 text-sm text-slate-200 leading-relaxed mb-6">
            {hud.activeStory.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onConfirmStory}
              className="flex items-center gap-2 rounded-lg bg-amber-400 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
            >
              <span>{hud.activeStory.actionLabel}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-xs text-slate-400">Press Enter or Space</span>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {hud.phase === 'paused' && (
        <div className="pointer-events-auto m-auto w-full max-w-sm rounded-xl border border-white/15 bg-[#0b0e18]/94 p-6 text-center shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-white mb-2">Game Paused</h2>
          <p className="text-xs text-slate-300 mb-6">
            {hud.isEndlessMode
              ? `Endless Wave ${hud.endlessWave} · ${hud.endlessDifficulty.toFixed(1)}x Threat · Score ${hud.score}`
              : `Stage ${hud.currentLevel}: ${hud.levelName} · Rank ${hud.heroLevel} · Score ${hud.score}`}
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
            >
              Resume
            </button>
            {!hud.isEndlessMode && (
              <button
                type="button"
                onClick={onRespawn}
                className="w-full rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Return to Checkpoint
              </button>
            )}
            <button
              type="button"
              onClick={hud.isEndlessMode ? onStartEndless : onRestart}
              className="w-full rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {hud.isEndlessMode ? 'Restart Endless Run' : 'Restart Stage'}
            </button>
            <button
              type="button"
              onClick={onReturnToTitle}
              className="w-full rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Stage Select
            </button>
          </div>
        </div>
      )}

      {/* DEFEAT MODAL */}
      {hud.phase === 'defeat' && (
        <div className="pointer-events-auto m-auto w-full max-w-sm rounded-xl border border-rose-500/30 bg-[#0b0e18]/94 p-6 text-center shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-rose-200 mb-2">
            {hud.isEndlessMode ? 'Endless Run Ended' : 'Fallen in the Sky'}
          </h2>
          <p className="text-sm text-slate-300 mb-5">
            {hud.isEndlessMode
              ? `The Eternal Spire overwhelmed you on Wave ${hud.endlessWave} (${hud.endlessDifficulty.toFixed(1)}x threat).`
              : `Your arcane ward shattered at ${hud.zoneName} on Stage ${hud.currentLevel}.`}
          </p>

          {hud.isEndlessMode && (
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-slate-900/80 p-3 mb-5 font-mono-num">
              <div>
                <div className="text-[11px] text-slate-400">Wave</div>
                <div className="text-base font-semibold text-fuchsia-300">
                  {hud.endlessWave}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Score</div>
                <div className="text-base font-semibold text-amber-300">{hud.score}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Best Wave</div>
                <div className="text-base font-semibold text-emerald-300">
                  {hud.bestEndlessWave}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            {hud.isEndlessMode ? (
              <button
                type="button"
                onClick={onStartEndless}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-fuchsia-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-fuchsia-300 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Endless Again</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onRespawn}
                  className="w-full rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  Respawn at Checkpoint
                </button>
                <button
                  type="button"
                  onClick={onRestart}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart Stage</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onReturnToTitle}
              className="w-full rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Stage Select
            </button>
          </div>
        </div>
      )}

      {/* VICTORY MODAL WITH STORY EPILOGUE & PROGRESSION */}
      {hud.phase === 'victory' && (
        <div className="pointer-events-auto m-auto w-full max-w-lg rounded-xl border border-amber-400/35 bg-[#0b0e18]/94 p-7 text-center shadow-2xl">
          <p className="text-xs font-medium text-amber-300 mb-1">
            {hud.activeStory?.chapterLabel ?? `Stage ${hud.currentLevel} Cleared`}
          </p>
          <h2 className="font-display text-3xl font-bold text-white mb-3">
            {hud.activeStory?.title ?? `${hud.boss.name.split(',')[0]} Vanquished`}
          </h2>
          <div className="space-y-2.5 text-sm text-slate-300 leading-relaxed mb-5 text-left">
            {hud.activeStory ? (
              hud.activeStory.paragraphs.map((p, idx) => <p key={idx}>{p}</p>)
            ) : (
              <p>
                Stage {hud.currentLevel + 1} is now unlocked with tougher parkour, stronger enemies,
                and an upgraded Colossus boss.
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-slate-900/80 p-3 mb-6 font-mono-num">
            <div>
              <div className="text-[11px] text-slate-400">Score</div>
              <div className="text-base font-semibold text-amber-300">{hud.score}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Mage Rank</div>
              <div className="text-base font-semibold text-sky-300">Lv. {hud.heroLevel}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Time</div>
              <div className="text-base font-semibold text-emerald-300">
                {formatTime(hud.elapsedSeconds)}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {hud.currentLevel >= hud.totalLevels ? (
              <button
                type="button"
                onClick={onStartEndless}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-fuchsia-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-fuchsia-300 transition-colors cursor-pointer"
              >
                <InfinityIcon className="w-4 h-4" />
                <span>Enter Unlocked Endless Mode</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onNextLevel}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
              >
                <span>Advance to Level {hud.currentLevel + 1}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay Stage</span>
              </button>
              <button
                type="button"
                onClick={onReturnToTitle}
                className="rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Stage Select
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
