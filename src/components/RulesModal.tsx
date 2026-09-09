import React from 'react';
import { X, HelpCircle, Sparkles, MoveRight, ArrowUpDown, Volume2 } from 'lucide-react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700/80 p-6 shadow-2xl text-slate-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400">
            <HelpCircle className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">遊戲玩法與特色說明</h2>
            <p className="text-xs text-slate-400">經典泡泡龍（Puzzle Bobble）規則指引</p>
          </div>
        </div>

        <div className="space-y-3.5 text-sm">
          <div className="flex gap-3 items-start bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <div className="h-7 w-7 shrink-0 rounded-lg bg-red-500/20 text-red-400 flex items-center justify-center font-bold text-xs">
              01
            </div>
            <div>
              <div className="font-semibold text-white">六角蜂巢網格與同色消除</div>
              <p className="text-xs text-slate-300 mt-0.5">
                泡泡精確吸附於蜂巢網格。當射出的泡泡讓 <strong className="text-amber-400">同色相連達 3 顆或以上</strong> 時，泡泡將會爆破破裂並計分！
              </p>
            </div>
          </div>

          <div className="flex gap-3 items-start bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <div className="h-7 w-7 shrink-0 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center font-bold text-xs">
              02
            </div>
            <div>
              <div className="font-semibold text-white">懸空連鎖掉落高分機制</div>
              <p className="text-xs text-slate-300 mt-0.5">
                消除後，若下方泡泡失去與頂部天花板的連接，將會 <strong className="text-sky-300">連鎖墜落</strong>，每顆可獲得高達 60 分（加倍獎勵）！
              </p>
            </div>
          </div>

          <div className="flex gap-3 items-start bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <div className="h-7 w-7 shrink-0 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
              03
            </div>
            <div>
              <div className="font-semibold text-white">動態折射瞄準輔助線</div>
              <p className="text-xs text-slate-300 mt-0.5">
                發射台提供動態折射虛線預測，可碰觸左右牆壁反彈，把泡泡精準送入死角！
              </p>
            </div>
          </div>

          <div className="flex gap-3 items-start bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <div className="h-7 w-7 shrink-0 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs">
              04
            </div>
            <div>
              <div className="font-semibold text-white">天花板下壓與警戒線 (Game Over)</div>
              <p className="text-xs text-slate-300 mt-0.5">
                每 6 次未達成消除的射擊，天花板會向下推進一排！泡泡一旦觸及下方紅色虛線警戒線即判判定結束。
              </p>
            </div>
          </div>

          <div className="flex gap-3 items-start bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <div className="h-7 w-7 shrink-0 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs">
              05
            </div>
            <div>
              <div className="font-semibold text-white">操作技巧</div>
              <p className="text-xs text-slate-300 mt-0.5">
                點擊「交換泡泡」按鈕或鍵盤 <kbd className="px-1.5 py-0.5 bg-slate-700 rounded text-[11px] text-amber-300">空白鍵 Space</kbd>，可與下一顆預覽泡泡交換顏色。
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-5 w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-md transition cursor-pointer"
        >
          我知道了，開始暢玩！
        </button>
      </div>
    </div>
  );
};
