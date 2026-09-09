import React from 'react';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  RefreshCw,
  HelpCircle,
  FileCode,
  Trophy,
} from 'lucide-react';
import { GameStats } from '../types';

interface GameHeaderProps {
  stats: GameStats;
  isMuted: boolean;
  onToggleMute: () => void;
  onSwap: () => void;
  onReset: () => void;
  onOpenRules: () => void;
  onOpenExport: () => void;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  stats,
  isMuted,
  onToggleMute,
  onSwap,
  onReset,
  onOpenRules,
  onOpenExport,
}) => {
  return (
    <div className="w-full max-w-[420px] flex flex-col gap-2.5 mb-2.5">
      {/* Title & Top Bar */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          {/* Decorative bubble icon */}
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-pink-500 shadow-md shadow-blue-500/30">
            <span className="h-3.5 w-3.5 rounded-full bg-white/90 shadow-sm" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-wider text-white leading-tight flex items-center gap-1.5">
              經典泡泡龍
              <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400 bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 rounded-md">
                BOBBLE
              </span>
            </h1>
            <p className="text-[11px] text-slate-400">Puzzle Bobble / Bust-A-Move</p>
          </div>
        </div>

        {/* High Score Badge */}
        <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-700/60 rounded-xl px-3 py-1 text-right shadow-sm">
          <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
          <div>
            <div className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider leading-none">
              最高分 / BEST
            </div>
            <div className="text-sm font-black font-mono text-amber-400 leading-tight">
              {stats.highScore}
            </div>
          </div>
        </div>
      </div>

      {/* Control Buttons Ribbon */}
      <div className="grid grid-cols-5 gap-1.5">
        <button
          onClick={onSwap}
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-slate-800/90 hover:bg-slate-750 border border-slate-700/60 text-slate-200 hover:text-white transition shadow-sm active:scale-95 cursor-pointer"
          title="交換當前泡泡 (快捷鍵: 空白鍵 Space)"
        >
          <RefreshCw className="h-4 w-4 text-sky-400 mb-0.5" />
          <span className="text-[10px] font-semibold">交換 (Space)</span>
        </button>

        <button
          onClick={onToggleMute}
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-slate-800/90 hover:bg-slate-750 border border-slate-700/60 text-slate-200 hover:text-white transition shadow-sm active:scale-95 cursor-pointer"
          title="切換音效開關"
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4 text-rose-400 mb-0.5" />
          ) : (
            <Volume2 className="h-4 w-4 text-emerald-400 mb-0.5" />
          )}
          <span className="text-[10px] font-semibold">{isMuted ? '靜音' : '音效'}</span>
        </button>

        <button
          onClick={onReset}
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-slate-800/90 hover:bg-slate-750 border border-slate-700/60 text-slate-200 hover:text-white transition shadow-sm active:scale-95 cursor-pointer"
          title="重置並開始新局"
        >
          <RotateCcw className="h-4 w-4 text-amber-400 mb-0.5" />
          <span className="text-[10px] font-semibold">重玩</span>
        </button>

        <button
          onClick={onOpenRules}
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-slate-800/90 hover:bg-slate-750 border border-slate-700/60 text-slate-200 hover:text-white transition shadow-sm active:scale-95 cursor-pointer"
          title="檢視玩法規則"
        >
          <HelpCircle className="h-4 w-4 text-purple-400 mb-0.5" />
          <span className="text-[10px] font-semibold">玩法</span>
        </button>

        <button
          onClick={onOpenExport}
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-slate-800/90 hover:bg-slate-750 border border-slate-700/60 text-slate-200 hover:text-white transition shadow-sm active:scale-95 cursor-pointer"
          title="下載獨立單檔 bubble_shooter.html"
        >
          <FileCode className="h-4 w-4 text-teal-400 mb-0.5" />
          <span className="text-[10px] font-semibold">單檔HTML</span>
        </button>
      </div>
    </div>
  );
};
