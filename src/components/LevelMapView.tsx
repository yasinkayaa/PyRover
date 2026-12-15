import React from 'react';
import { CheckCircle2, Lock, Play, Star } from 'lucide-react';
import { LEVELS } from '../data/levels';
import { StudentProfile } from '../types/game';

interface LevelMapViewProps {
  profile: StudentProfile;
  activeLevelId: number;
  onSelectLevel: (levelId: number) => void;
}

export const LevelMapView: React.FC<LevelMapViewProps> = ({
  profile,
  activeLevelId,
  onSelectLevel,
}) => {
  const modules = Array.from(new Set(LEVELS.map((l) => l.moduleNumber))).map((modNum) => {
    const items = LEVELS.filter((l) => l.moduleNumber === modNum);
    return {
      moduleNumber: modNum,
      title: items[0].moduleTitle,
      levels: items,
    };
  });

  const maxCompleted = profile.completedLevels.length > 0 ? Math.max(...profile.completedLevels) : 0;
  const highestUnlocked = Math.min(LEVELS.length, Math.max(1, maxCompleted + 1, activeLevelId));
  const totalEstimatedMins = LEVELS.reduce((sum, l) => sum + l.estimatedMinutes, 0);

  return (
    <main className="flex-1 overflow-y-auto bg-[#F4F6F9] py-8 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-blue-700">Lise Python Müfredat Haritası</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              20 Aşamalı Robotik Kodlama Yolculuğu
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              Her konunun başında kolay ısınma bölümleriyle başlayıp print, değişkenler, input, if/elif/else, for ve while kavramlarında adım adım ustalaş.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 flex items-center gap-3 shrink-0">
            <span>Tamamlanan: {profile.completedLevels.length}/{LEVELS.length}</span>
            <span aria-hidden="true">·</span>
            <span>Toplam ~{totalEstimatedMins} dk</span>
          </div>
        </div>

        <div className="mt-8 space-y-8">
          {modules.map((mod) => (
            <section key={mod.moduleNumber}>
              <div className="flex items-baseline justify-between mb-3.5">
                <h2 className="text-lg font-semibold text-slate-900">
                  0{mod.moduleNumber}. {mod.title}
                </h2>
                <span className="text-xs text-slate-500">
                  {mod.levels.filter((l) => profile.completedLevels.includes(l.id)).length}/{mod.levels.length} tamamlandı
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mod.levels.map((lvl) => {
                  const isCompleted = profile.completedLevels.includes(lvl.id);
                  const isUnlocked = lvl.id <= highestUnlocked || isCompleted;
                  const isCurrent = lvl.id === activeLevelId;
                  const sol = profile.solutions[lvl.id];

                  return (
                    <div
                      key={lvl.id}
                      className={`bg-white border rounded-xl p-5 flex flex-col justify-between transition-colors ${
                        isCurrent
                          ? 'border-blue-500 ring-1 ring-blue-500/20'
                          : isUnlocked
                            ? 'border-slate-200 hover:border-slate-300'
                            : 'border-slate-200/70 opacity-75'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span>
                            Seviye {lvl.id} · {lvl.topicLabel} · {lvl.difficulty} · ~{lvl.estimatedMinutes} dk
                          </span>
                          {isCompleted ? (
                            <span className="flex items-center gap-1 text-emerald-700 font-medium shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Tamam</span>
                            </span>
                          ) : !isUnlocked ? (
                            <span className="flex items-center gap-1 text-slate-400 shrink-0">
                              <Lock className="w-3.5 h-3.5" />
                              <span>Kilitli</span>
                            </span>
                          ) : null}
                        </div>

                        <h3 className="text-base font-bold text-slate-900 mt-1.5">{lvl.title}</h3>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{lvl.subtitle}</p>
                      </div>

                      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  sol && s <= sol.stars
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'fill-slate-100 text-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-mono tabular-nums text-slate-500">
                            +{lvl.xpReward} XP
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={!isUnlocked}
                          onClick={() => onSelectLevel(lvl.id)}
                          className={`px-3.5 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                            !isUnlocked
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : isCurrent
                                ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                                : 'bg-slate-900 hover:bg-slate-800 text-white cursor-pointer'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{isCompleted ? 'Tekrar Oyna' : isCurrent ? 'Devam Et' : 'Başla'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
};
