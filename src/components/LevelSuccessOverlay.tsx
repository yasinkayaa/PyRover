import React from 'react';
import { Award, ArrowRight, RotateCcw, Star } from 'lucide-react';
import { BADGE_MAP } from '../data/badges';
import { LevelDefinition } from '../types/game';

interface LevelSuccessOverlayProps {
  level: LevelDefinition;
  stars: 1 | 2 | 3;
  xpGained: number;
  newBadges: string[];
  lineCount: number;
  hasNextLevel: boolean;
  onReplay: () => void;
  onNextLevel: () => void;
  onViewBadges: () => void;
}

export const LevelSuccessOverlay: React.FC<LevelSuccessOverlayProps> = ({
  level,
  stars,
  xpGained,
  newBadges,
  lineCount,
  hasNextLevel,
  onReplay,
  onNextLevel,
  onViewBadges,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-success-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
        <div className="text-xs font-medium text-emerald-700">
          Seviye {level.id} Tamamlandı · {level.topicLabel}
        </div>
        <h2 id="level-success-title" className="text-2xl font-bold text-slate-900 mt-1">
          {level.title} Başarıldı
        </h2>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          {hasNextLevel
            ? 'Algoritman 3D sahnede eksiksiz çalıştı. Bir sonraki Python kavramına geçmeye hazırsın.'
            : 'Tebrikler! 20 seviyenin tamamını çözerek PyRover Akademi lise Python müfredatını tamamladın.'}
        </p>

        {/* Stars + Metrics Row */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-1.5" aria-label={`${stars} üzerinden 3 yıldız`}>
            {[1, 2, 3].map((idx) => (
              <Star
                key={idx}
                className={`w-6 h-6 ${
                  idx <= stars
                    ? 'fill-amber-400 text-amber-500'
                    : 'fill-slate-100 text-slate-300'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600">
            <span>+{xpGained} XP</span>
            <span aria-hidden="true">·</span>
            <span>
              {lineCount} satır (Hedef ≤ {level.parLines})
            </span>
          </div>
        </div>

        {/* Newly Unlocked Badges */}
        {newBadges.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-700 mb-2.5 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-600" />
              <span>Yeni Kazanılan Rozetler</span>
            </div>
            <div className="space-y-2">
              {newBadges.map((id) => {
                const badge = BADGE_MAP[id];
                if (!badge) return null;
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{badge.title}</div>
                      <div className="text-xs text-slate-600">{badge.description}</div>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-semibold text-amber-700 ml-3 shrink-0">
                      +{badge.xpBonus} XP
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Tekrar Dene</span>
          </button>

          {hasNextLevel ? (
            <button
              type="button"
              onClick={onNextLevel}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Sonraki Seviye</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onViewBadges}
              className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Rozetlerimi Gör</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
