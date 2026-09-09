import React, { useState } from 'react';
import { X, Download, Copy, Check, FileCode } from 'lucide-react';
import { STANDALONE_HTML_CONTENT } from '../standaloneHtml';

interface CodeExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CodeExportModal: React.FC<CodeExportModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleDownload = () => {
    const blob = new Blob([STANDALONE_HTML_CONTENT], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bubble_shooter.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(STANDALONE_HTML_CONTENT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = STANDALONE_HTML_CONTENT;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700/80 p-6 shadow-2xl text-slate-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 mb-3">
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
            <FileCode className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">下載單一檔案版 HTML</h2>
            <p className="text-xs text-slate-400">存成 bubble_shooter.html 隨時離線暢玩</p>
          </div>
        </div>

        <p className="text-xs text-slate-300 mb-4 leading-relaxed">
          這份檔案是完整獨立的單一 HTML 檔案，包含所有六角網格物理、反彈瞄準線、立體球體漸層渲染與 Web Audio 合成音效，不需要任何外部圖片或連網即可在任何瀏覽器雙擊執行！
        </p>

        <div className="relative mb-4">
          <pre className="max-h-48 overflow-y-auto rounded-xl bg-slate-950 p-3 font-mono text-xs text-slate-400 border border-slate-800">
            <code>{STANDALONE_HTML_CONTENT.slice(0, 1500)}...</code>
          </pre>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleDownload}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-sm shadow-md transition cursor-pointer"
          >
            <Download className="h-4 w-4" /> 下載 bubble_shooter.html
          </button>
          <button
            onClick={handleCopy}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-slate-700 transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" /> 已複製代碼
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" /> 複製代碼
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
