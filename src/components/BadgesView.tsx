import React, { useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Compass,
  Database,
  GitBranch,
  KeyRound,
  Lock,
  Radio,
  Repeat,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { BADGES } from '../data/badges';
import { StudentProfile } from '../types/game';

interface BadgesViewProps {
  profile: StudentProfile;
}

function renderBadgeIcon(iconName: string, earned: boolean, accent: string) {
  const cls = 'w-6 h-6';
  const style = earned ? { color: accent } : { color: '#94A3B8' };
  switch (iconName) {
    case 'radio':
      return <Radio className={cls} style={style} />;
    case 'database':
      return <Database className={cls} style={style} />;
    case 'key':
      return <KeyRound className={cls} style={style} />;
    case 'git-branch':
      return <GitBranch className={cls} style={style} />;
    case 'repeat':
      return <Repeat className={cls} style={style} />;
    case 'compass':
      return <Compass className={cls} style={style} />;
    case 'sparkles':
      return <Sparkles className={cls} style={style} />;
    case 'code':
      return <Code2 className={cls} style={style} />;
    case 'target':
      return <Target className={cls} style={style} />;
    default:
      return <Trophy className={cls} style={style} />;
  }
}

export const BadgesView: React.FC<BadgesViewProps> = ({ profile }) => {
  const [filter, setFilter] = useState<'all' | 'Müfredat' | 'Ustalık'>('all');

  const visibleBadges =
    filter === 'all' ? BADGES : BADGES.filter((b) => b.category === filter);

  const earnedCount = BADGES.filter((b) => profile.earnedBadges.includes(b.id)).length;

  return (
    <main className="flex-1 overflow-y-auto bg-[#F4F6F9] py-8 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-blue-700">Motivasyon ve Başarı Sistemi</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Başarı Rozetleri
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              Müfredat kavramlarını tamamladıkça ve temiz, ipuçsuz çözümler ürettikçe yeni rozetlerin kilidi açılır.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
            {(
              [
                { id: 'all', label: `Tümü (${earnedCount}/${BADGES.length})` },
                { id: 'Müfredat', label: 'Müfredat' },
                { id: 'Ustalık', label: 'Ustalık' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleBadges.map((badge) => {
            const isEarned = profile.earnedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between transition-colors ${
                  isEarned ? 'border-slate-200' : 'border-slate-200/70 bg-slate-50/60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center border ${
                        isEarned
                          ? 'bg-slate-50 border-slate-200'
                          : 'bg-slate-100 border-slate-200/60'
                      }`}
                    >
                      {renderBadgeIcon(badge.icon, isEarned, badge.accent)}
                    </div>

                    <div className="flex items-center gap-1 text-xs font-medium">
                      {isEarned ? (
                        <span className="text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Kazanıldı</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" />
                          <span>Kilitli</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 mt-4">
                    {badge.category} · +{badge.xpBonus} XP
                  </div>
                  <h2 className="text-base font-bold text-slate-900 mt-0.5">{badge.title}</h2>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {badge.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
};
