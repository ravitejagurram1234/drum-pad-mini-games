import { Injectable } from '@angular/core';

import { GameId } from '../../shared/models/game.model';
import { DrumLevelId, TapLevelId, EchoLevelId } from '../../shared/models/level.model';

/**
 * ProgressService — localStorage-backed progress tracker for Drum Pad Mini Games.
 */

export interface GameStats {
  bestStreak: number;
  totalPlays: number;
  totalCorrect: number;
  totalQuestions: number;
  lastPlayedAt?: number;
}

export interface ProgressState {
  version: 1;
  perGame: Partial<Record<GameId, GameStats>>;
  drumBestByLevel: Partial<Record<DrumLevelId, number>>;
  tapBestByLevel: Partial<Record<TapLevelId, number>>;
  echoBestByLevel: Partial<Record<EchoLevelId, number>>;
}

const STORAGE_KEY = 'drum-mini-games-v1';

function emptyState(): ProgressState {
  return {
    version: 1,
    perGame: {},
    drumBestByLevel: {},
    tapBestByLevel: {},
    echoBestByLevel: {},
  };
}

function emptyGameStats(): GameStats {
  return {
    bestStreak: 0,
    totalPlays: 0,
    totalCorrect: 0,
    totalQuestions: 0,
  };
}

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private state: ProgressState = emptyState();
  private storageAvailable = false;

  constructor() {
    this.storageAvailable = this.checkStorage();
    this.load();
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  getGameStats(gameId: GameId): GameStats {
    return this.state.perGame[gameId] ?? emptyGameStats();
  }

  getDrumLevelBest(levelId: DrumLevelId): number {
    return this.state.drumBestByLevel[levelId] ?? 0;
  }

  getTapLevelBest(levelId: TapLevelId): number {
    return this.state.tapBestByLevel[levelId] ?? 0;
  }

  getEchoLevelBest(levelId: EchoLevelId): number {
    return this.state.echoBestByLevel[levelId] ?? 0;
  }

  recordRoundEnd(
    gameId: GameId,
    streak: number,
    correct: number,
    questions: number,
  ): void {
    const existing = this.state.perGame[gameId] ?? emptyGameStats();
    this.state.perGame[gameId] = {
      bestStreak:     Math.max(existing.bestStreak, streak),
      totalPlays:     existing.totalPlays + 1,
      totalCorrect:   existing.totalCorrect + correct,
      totalQuestions:  existing.totalQuestions + questions,
      lastPlayedAt:   Date.now(),
    };
    this.save();
  }

  recordDrumLevelStreak(levelId: DrumLevelId, streak: number): void {
    const current = this.state.drumBestByLevel[levelId] ?? 0;
    if (streak > current) {
      this.state.drumBestByLevel[levelId] = streak;
      this.save();
    }
  }

  recordTapLevelStreak(levelId: TapLevelId, streak: number): void {
    const current = this.state.tapBestByLevel[levelId] ?? 0;
    if (streak > current) {
      this.state.tapBestByLevel[levelId] = streak;
      this.save();
    }
  }

  recordEchoLevelStreak(levelId: EchoLevelId, streak: number): void {
    const current = this.state.echoBestByLevel[levelId] ?? 0;
    if (streak > current) {
      this.state.echoBestByLevel[levelId] = streak;
      this.save();
    }
  }

  resetGame(gameId: GameId): void {
    delete this.state.perGame[gameId];
    if (gameId === 'name-that-drum') this.state.drumBestByLevel = {};
    if (gameId === 'tap-to-beat') this.state.tapBestByLevel = {};
    if (gameId === 'echo-pattern') this.state.echoBestByLevel = {};
    this.save();
  }

  resetAll(): void {
    this.state = emptyState();
    this.save();
  }

  // ── Storage plumbing ───────────────────────────────────────────────────────

  private checkStorage(): boolean {
    try {
      const probeKey = '__drum_mini_games_probe__';
      window.localStorage.setItem(probeKey, '1');
      window.localStorage.removeItem(probeKey);
      return true;
    } catch {
      return false;
    }
  }

  private load(): void {
    if (!this.storageAvailable) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as ProgressState;
      if (parsed && parsed.version === 1 && parsed.perGame) {
        this.state = {
          version: 1,
          perGame: parsed.perGame ?? {},
          drumBestByLevel: parsed.drumBestByLevel ?? {},
          tapBestByLevel: parsed.tapBestByLevel ?? {},
          echoBestByLevel: parsed.echoBestByLevel ?? {},
        };
      }
    } catch {
      this.state = emptyState();
    }
  }

  private save(): void {
    if (!this.storageAvailable) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Out of quota — silently skip
    }
  }
}
