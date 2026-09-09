import React from 'react';
import { Trophy, RotateCcw, Award, Flame } from 'lucide-react';
import { GameStats } from '../types';

interface GameOverModalProps {
  isOpen: boolean;
  isWin: boolean;
  stats: GameStats;
  onRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  isWin,
  stats,
  onRestart,
}) => {
  if (!isOpen) return null;

  const isNewHighScore = stats.score > 0 && stats.score >= stats.highScore;

  return (
    <div
      id="game-over-screen"
      className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 bg-slate-950/85 backdrop-blur-md rounded-2xl animate-fade-in"
    >
      <div className="w-full max-w-xs text-center">
        {/* Status Badge & Icon */}
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr shadow-lg shadow-black/40">
          {isWin ? (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 ring-2 ring-emerald-500/50">
              <Trophy className="h-9 w-9 animate-bounce" />
            </div>
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400 ring-2 ring-rose-500/50">
              <Flame className="h-9 w-9" />
            </div>
          )}
        </div>

        <h1
          id="modal-title"
          className={`text-3xl font-extrabold tracking-tight mb-1 ${
            isWin
              ? 'text-emerald-400 drop-shadow-[0_2px_12px_rgba(16,185,129,0.5)]'
              : 'text-rose-500 drop-shadow-[0_2px_12px_rgba(239,68,68,0.5)]'
          }`}
        >
          {isWin ? 'VICTORY! 恭喜過關' : 'GAME OVER'}
        </h1>

        <p className="text-xs text-slate-400 mb-4">
          {isWin ? '太厲害了！你成功清空了所有泡泡！' : '泡泡觸及了安全警戒線！'}
        </p>

        {/* Score Box */}
        <div className="mb-4 rounded-xl border border-slate-700/80 bg-slate-900/90 p-4 shadow-inner">
          <div className="text-xs font-medium text-slate-400">最終得分</div>
          <div
            id="final-score"
            className="text-4xl font-black font-mono tracking-tight text-amber-400 my-1"
          >
            {stats.score}
          </div>

          {isNewHighScore && (
            <div className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300 ring-1 ring-amber-500/40 animate-pulse">
              <Award className="h-3.5 w-3.5" /> 創下新最高紀錄！
            </div>
          )}

          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-800 pt-3 text-center text-xs">
            <div>
              <div className="text-slate-500">消除</div>
              <div className="font-bold font-mono text-slate-200">{stats.poppedCount} 顆</div>
            </div>
            <div>
              <div className="text-slate-500">掉落</div>
              <div className="font-bold font-mono text-sky-400">{stats.droppedCount} 顆</div>
            </div>
            <div>
              <div className="text-slate-500">總發射</div>
              <div className="font-bold font-mono text-slate-200">{stats.shotsCount} 發</div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <button
          id="restart-btn"
          onClick={onRestart}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-3 font-bold text-white shadow-lg shadow-emerald-500/30 transition hover:from-emerald-400 hover:to-teal-500 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" /> 再玩一局 (RESTART)
        </button>
      </div>
    </div>
  );
};
