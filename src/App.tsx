import React, { useState, useRef, useCallback } from 'react';
import { BubbleShooterGame } from './components/BubbleShooterGame';
import { GameHeader } from './components/GameHeader';
import { GameOverModal } from './components/GameOverModal';
import { RulesModal } from './components/RulesModal';
import { CodeExportModal } from './components/CodeExportModal';
import { GameStats } from './types';

export default function App() {
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    highScore: parseInt((localStorage.getItem('pearl_cannon_high_score') ?? localStorage.getItem('puzzle_bobble_high_score') ?? '0'), 10),
    poppedCount: 0,
    droppedCount: 0,
    shotsCount: 0,
    combo: 0,
  });

  const [isMuted, setIsMuted] = useState(false);
  const [gameOverInfo, setGameOverInfo] = useState<{
    isOpen: boolean;
    isWin: boolean;
    finalScore: number;
  }>({
    isOpen: false,
    isWin: false,
    finalScore: 0,
  });

  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  // Refs for forwarding actions to game engine
  const swapRequestRef = useRef<(() => void) | null>(null);
  const resetRequestRef = useRef<(() => void) | null>(null);

  const handleScoreUpdate = useCallback((newStats: GameStats) => {
    setStats((prev) => {
      const updatedHighScore = Math.max(prev.highScore, newStats.score);
      if (updatedHighScore > prev.highScore) {
        localStorage.setItem('pearl_cannon_high_score', updatedHighScore.toString());
      }
      return {
        ...newStats,
        highScore: updatedHighScore,
      };
    });
  }, []);

  const handleGameOver = useCallback((finalScore: number, isWin: boolean) => {
    setGameOverInfo({
      isOpen: true,
      isWin,
      finalScore,
    });
  }, []);

  const handleRestart = useCallback(() => {
    setGameOverInfo((prev) => ({ ...prev, isOpen: false }));
    if (resetRequestRef.current) {
      resetRequestRef.current();
    }
  }, []);

  const handleSwap = useCallback(() => {
    if (swapRequestRef.current) {
      swapRequestRef.current();
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-3 sm:p-5 bg-radial from-[#1e293b] to-[#0a0f1d] text-slate-100 selection:bg-blue-500/30">
      <div className="w-full max-w-[420px] flex flex-col items-center">
        {/* Arcade HUD Header */}
        <GameHeader
          stats={stats}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onSwap={handleSwap}
          onReset={handleRestart}
          onOpenRules={() => setIsRulesOpen(true)}
          onOpenExport={() => setIsExportOpen(true)}
        />

        {/* Main Canvas with Relative Container for Game Over Modal */}
        <div className="relative w-full flex justify-center">
          <BubbleShooterGame
            onScoreUpdate={handleScoreUpdate}
            isMuted={isMuted}
            onGameOver={handleGameOver}
            onSwapRequestRef={swapRequestRef}
            onResetRequestRef={resetRequestRef}
          />

          {/* Game Over / Victory Screen overlaying canvas */}
          <GameOverModal
            isOpen={gameOverInfo.isOpen}
            isWin={gameOverInfo.isWin}
            stats={stats}
            onRestart={handleRestart}
          />
        </div>

        {/* Interaction hint bar */}
        <div className="mt-3 text-center text-[11px] text-slate-400/90 leading-normal max-w-[380px]">
          <span className="text-amber-300 font-medium">操作提示：</span>
          滑鼠移動瞄準、點擊射擊 ｜ 手機觸控拖曳瞄準、鬆開射擊 ｜ <kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-[10px] text-slate-300">Space</kbd> 交換泡泡
        </div>
      </div>

      {/* Rules Modal */}
      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

      {/* Standalone HTML Code Export Modal */}
      <CodeExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
    </div>
  );
}
