import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronRight,
  Code2,
  Copy,
  Lightbulb,
  Play,
  RotateCcw,
  StepForward,
  Terminal,
} from 'lucide-react';
import { LevelDefinition } from '../types/game';

export interface ConsoleEntry {
  id: number;
  text: string;
  kind: 'stdout' | 'input' | 'system' | 'error' | 'success';
}

interface CodeEditorPanelProps {
  level: LevelDefinition;
  code: string;
  onCodeChange: (nextCode: string) => void;
  activeLine: number | null;
  errorLine: number | null;
  isRunning: boolean;
  consoleEntries: ConsoleEntry[];
  variables: Record<string, string>;
  pendingInputPrompt: string | null;
  onSubmitInput: (value: string) => void;
  onRun: () => void;
  onStep: () => void;
  onResetWorld: () => void;
  onResetCode: () => void;
  revealedHints: number;
  onRevealHint: () => void;
  activeTab: 'code' | 'briefing' | 'hints';
  onTabChange: (tab: 'code' | 'briefing' | 'hints') => void;
}

export const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({
  level,
  code,
  onCodeChange,
  activeLine,
  errorLine,
  isRunning,
  consoleEntries,
  variables,
  pendingInputPrompt,
  onSubmitInput,
  onRun,
  onStep,
  onResetWorld,
  onResetCode,
  revealedHints,
  onRevealHint,
  activeTab,
  onTabChange,
}) => {
  const [inputDraft, setInputDraft] = useState('');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const inputFieldRef = useRef<HTMLInputElement | null>(null);
  const consoleEndRef = useRef<HTMLDivElement | null>(null);

  const lines = code.split('\n');

  useEffect(() => {
    if (pendingInputPrompt) {
      setInputDraft('');
      setTimeout(() => inputFieldRef.current?.focus(), 40);
    }
  }, [pendingInputPrompt]);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [consoleEntries, pendingInputPrompt]);

  const handleTextareaScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = code.slice(0, start) + '    ' + code.slice(end);
      onCodeChange(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 4;
          textareaRef.current.selectionEnd = start + 4;
        }
      });
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isRunning && !pendingInputPrompt) onRun();
    }
  };

  const insertCommand = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      onCodeChange(code + (code.endsWith('\n') || code.length === 0 ? '' : '\n') + snippet);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = code.slice(0, start) + snippet + code.slice(end);
    onCodeChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.selectionStart = pos;
      el.selectionEnd = pos;
    });
  };

  const handleCopyExample = async (snippet: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      // Fallback: ignore if clipboard unavailable
    }
  };

  const handleInputFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitInput(inputDraft);
    setInputDraft('');
  };

  const quickCommands = [
    'ileri()',
    'sola_don()',
    'saga_don()',
    'topla()',
    'print("")',
    ...(level.gates.length > 0 ? ['kapi_ac(sifre)'] : []),
    ...(level.id >= 9 ? ['kristal_var()'] : []),
    ...(level.id >= 10 ? ['engel_var()'] : []),
    ...(level.colorTiles.length > 0 ? ['zemin_rengi()'] : []),
    ...(level.id >= 17 ? ['hedefte_mi()'] : []),
  ];

  const varEntries = Object.entries(variables);

  return (
    <section className="h-full flex flex-col bg-white border-l border-slate-200 overflow-hidden">
      {/* Workspace Segmented Navigation */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => onTabChange('code')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'code'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Görev ve Kod</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('briefing')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'briefing'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Konu Özeti</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('hints')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'hints'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>İpucu ve Örnek</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onResetCode}
          className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Başlangıç koduna dön"
        >
          Kodu Sıfırla
        </button>
      </div>

      {/* TAB 1: CODE EDITOR & CONSOLE */}
      {activeTab === 'code' && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Concise Mission Objective */}
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 shrink-0">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Modül {level.moduleNumber} · {level.moduleTitle}
              </span>
              <span className="font-mono tabular-nums">Önerilen ≤ {level.parLines} satır</span>
            </div>
            <p className="text-sm text-slate-800 mt-1 leading-relaxed">{level.objectiveText}</p>
            {level.inputHintText && (
              <p className="text-xs text-blue-700 font-medium mt-1.5">{level.inputHintText}</p>
            )}
          </div>

          {/* Quick Command Insertion Bar */}
          <div className="px-4 py-2 border-b border-slate-200 bg-white flex items-center gap-1.5 overflow-x-auto shrink-0">
            <span className="text-[11px] font-medium text-slate-400 mr-1 whitespace-nowrap shrink-0">
              Ekle:
            </span>
            {quickCommands.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => insertCommand(cmd)}
                className="px-2 py-1 text-xs font-mono text-slate-700 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Dark High-Contrast Python Editor */}
          <div className="flex-1 min-h-[180px] bg-[#111827] text-slate-100 flex overflow-hidden relative">
            {/* Line Number Gutter */}
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-11 bg-[#0B1120] text-slate-500 font-mono text-[13px] leading-6 py-3 text-right pr-2.5 select-none overflow-hidden shrink-0 border-r border-slate-800"
            >
              {lines.map((_, idx) => {
                const ln = idx + 1;
                const isActive = activeLine === ln;
                const isErr = errorLine === ln;
                return (
                  <div
                    key={ln}
                    className={`tabular-nums pr-1 rounded-sm ${
                      isErr
                        ? 'bg-red-500/25 text-red-300 font-semibold'
                        : isActive
                          ? 'bg-blue-500/30 text-blue-200 font-semibold'
                          : ''
                    }`}
                  >
                    {ln}
                  </div>
                );
              })}
            </div>

            {/* Code Input */}
            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => onCodeChange(e.target.value)}
              onScroll={handleTextareaScroll}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-label="Python kod editörü"
              className="flex-1 bg-transparent text-slate-100 font-mono text-[13px] leading-6 py-3 px-3.5 resize-none focus:outline-none whitespace-pre overflow-auto"
              placeholder="# Python kodunu buraya yaz..."
            />
          </div>

          {/* Primary Action Bar */}
          <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRun}
                disabled={isRunning || Boolean(pendingInputPrompt)}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isRunning ? 'Çalışıyor...' : 'Çalıştır'}</span>
              </button>

              <button
                type="button"
                onClick={onStep}
                disabled={isRunning || Boolean(pendingInputPrompt)}
                className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Kodu adım adım izle"
              >
                <StepForward className="w-4 h-4" />
                <span>Adım Adım</span>
              </button>

              <button
                type="button"
                onClick={onResetWorld}
                className="px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Rover’ı başlangıç konumuna al"
              >
                <RotateCcw className="w-4 h-4" />
                <span className="hidden sm:inline">Sıfırla</span>
              </button>
            </div>

            <span className="text-[11px] font-mono text-slate-400 hidden xl:inline whitespace-nowrap">
              Ctrl + Enter
            </span>
          </div>

          {/* Interactive Python Terminal & Live Variables */}
          <div className="h-[190px] bg-[#0F172A] text-slate-200 border-t border-slate-800 flex flex-col shrink-0">
            <div className="px-3.5 py-1.5 border-b border-slate-800 flex items-center justify-between gap-3 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5 font-medium text-slate-300">
                <Terminal className="w-3.5 h-3.5" />
                <span>Python Konsolu</span>
              </div>
              {varEntries.length > 0 && (
                <div className="flex items-center gap-2.5 overflow-x-auto font-mono tabular-nums text-[11px]">
                  {varEntries.map(([k, v]) => (
                    <span key={k} className="text-sky-300 whitespace-nowrap">
                      {k}={v}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-3.5 py-2 font-mono text-xs space-y-1">
              {consoleEntries.length === 0 && !pendingInputPrompt && (
                <p className="text-slate-500">
                  Kodunu yazdığında &quot;Çalıştır&quot; düğmesine bas; print() çıktıları ve sensör mesajları burada görünür.
                </p>
              )}

              {consoleEntries.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex items-start gap-2 leading-relaxed ${
                    entry.kind === 'error'
                      ? 'text-red-300'
                      : entry.kind === 'success'
                        ? 'text-emerald-300'
                        : entry.kind === 'input'
                          ? 'text-amber-300'
                          : entry.kind === 'system'
                            ? 'text-slate-400'
                            : 'text-slate-100'
                  }`}
                >
                  {entry.kind === 'error' && <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
                  {entry.kind === 'stdout' && <ChevronRight className="w-3.5 h-3.5 mt-0.5 text-blue-400 shrink-0" />}
                  <span className="break-words">{entry.text}</span>
                </div>
              ))}

              {/* Interactive live input() prompt */}
              {pendingInputPrompt !== null && (
                <form
                  onSubmit={handleInputFormSubmit}
                  className="mt-2 pt-2 border-t border-slate-700/80 flex items-center gap-2"
                >
                  <label htmlFor="py-input-box" className="text-amber-300 shrink-0">
                    {pendingInputPrompt}
                  </label>
                  <input
                    id="py-input-box"
                    ref={inputFieldRef}
                    type="text"
                    value={inputDraft}
                    onChange={(e) => setInputDraft(e.target.value)}
                    className="flex-1 min-w-0 bg-slate-800 border border-amber-500/70 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-amber-400"
                    placeholder="Değer yazıp Enter'a bas..."
                  />
                  <button
                    type="submit"
                    className="px-3 py-1 text-xs font-sans font-medium bg-amber-600 hover:bg-amber-500 text-white rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Gönder
                  </button>
                </form>
              )}
              <div ref={consoleEndRef} />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CURRICULUM MICRO-LESSON BRIEFING */}
      {activeTab === 'briefing' && (
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div>
            <div className="text-xs font-medium text-blue-700">
              Seviye {level.id} Konu Anlatımı · {level.topicLabel}
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">{level.briefing.conceptTitle}</h2>
            <p className="text-sm text-slate-700 mt-2.5 leading-relaxed">{level.briefing.summary}</p>
          </div>

          <div className="bg-[#111827] text-slate-100 rounded-xl p-4 border border-slate-800">
            <div className="text-xs font-medium text-slate-400 mb-2">{level.briefing.syntaxTitle}</div>
            <pre className="font-mono text-xs leading-6 overflow-x-auto text-sky-200">
              {level.briefing.syntaxCode}
            </pre>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2.5">Bu Bölümdeki Komutlar</h3>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {level.briefing.commands.map((cmd) => (
                <div key={cmd.name} className="px-4 py-3 bg-white">
                  <div className="font-mono text-xs font-semibold text-blue-700">{cmd.name}</div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{cmd.description}</p>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onTabChange('code')}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
          >
            Kod Editörüne Geç
          </button>
        </div>
      )}

      {/* TAB 3: PROGRESSIVE HINTS & EXAMPLE CODE SNIPPETS */}
      {activeTab === 'hints' && (
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">Adım Adım İpuçları</h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {revealedHints} / {level.hints.length} açıldı
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Takıldığında sırayla ipucu açabilirsin. İpucu kullanmadan tamamlamak &quot;İpuçsuz Zeka&quot; rozetini kazandırır.
            </p>

            <div className="mt-3 space-y-2.5">
              {level.hints.slice(0, revealedHints).map((hint, idx) => (
                <div
                  key={idx}
                  className="bg-amber-50/70 border border-amber-200/90 rounded-xl p-3.5 text-xs text-slate-800 leading-relaxed whitespace-pre-line"
                >
                  <div className="font-semibold text-amber-900 mb-1">İpucu {idx + 1}</div>
                  {hint}
                </div>
              ))}

              {revealedHints < level.hints.length ? (
                <button
                  type="button"
                  onClick={onRevealHint}
                  className="w-full py-2.5 px-4 text-xs font-medium text-amber-900 bg-amber-100 hover:bg-amber-200/80 border border-amber-200 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Lightbulb className="w-4 h-4" />
                  <span>İpucu {revealedHints + 1} Göster</span>
                </button>
              ) : (
                <p className="text-xs text-slate-500">Bu bölümün tüm ipuçları açıldı.</p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Örnek Python Kodları</h3>
            <p className="text-xs text-slate-600 mt-1">
              Benzer müfredat problemlerinin nasıl yazıldığını inceleyebilir ve kopyalayabilirsin.
            </p>

            <div className="mt-3 space-y-3.5">
              {level.examples.map((ex, idx) => (
                <div key={ex.title} className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-900">{ex.title}</div>
                      <div className="text-[11px] text-slate-600">{ex.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyExample(ex.code, idx)}
                      className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Kopyala</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-3.5 bg-[#111827] text-sky-200 font-mono text-xs leading-6 overflow-x-auto">
                    {ex.code}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
