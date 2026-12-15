import React, { useCallback, useEffect, useState } from 'react';
import {
  Compass,
  Cpu,
  Hexagon,
  LogIn,
  Orbit,
  RefreshCw,
  Rocket,
  Trophy,
} from 'lucide-react';
import { fetchLeaderboardSnapshot } from '../services/leaderboardService';
import { AvatarId, GradeLevel, LeaderboardSnapshot, StudentProfile } from '../types/game';

interface LeaderboardViewProps {
  profile: StudentProfile;
  authLoading: boolean;
  onSignIn: () => void;
}

type GradeFilter = 'Tümü' | GradeLevel;

const GRADE_FILTERS: GradeFilter[] = ['Tümü', '9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf'];

function renderAvatarSmall(id: AvatarId) {
  const cls = 'w-4 h-4';
  switch (id) {
    case 'saturn':
      return <Orbit className={cls} />;
    case 'compass':
      return <Compass className={cls} />;
    case 'prism':
      return <Hexagon className={cls} />;
    case 'rocket':
      return <Rocket className={cls} />;
    default:
      return <Cpu className={cls} />;
  }
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  profile,
  authLoading,
  onSignIn,
}) => {
  const [snapshot, setSnapshot] = useState<LeaderboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('Tümü');

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLeaderboardSnapshot(
        profile.totalXp,
        profile.isGuest ? null : profile.uid,
      );
      setSnapshot(data);
    } catch {
      setError('Puan tablosu yüklenemedi. Lütfen tekrar dene.');
    } finally {
      setLoading(false);
    }
  }, [profile.isGuest, profile.totalXp, profile.uid]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const filteredEntries =
    !snapshot
      ? []
      : gradeFilter === 'Tümü'
        ? snapshot.entries
        : snapshot.entries.filter((e) => e.gradeLevel === gradeFilter);

  const totalCompared = snapshot
    ? profile.isGuest
      ? snapshot.totalPlayers + 1
      : Math.max(snapshot.totalPlayers, 1)
    : 0;

  return (
    <main className="flex-1 overflow-y-auto bg-[#F4F6F9] py-8 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-blue-700">Ortak Öğrenci Puan Tablosu</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Akademi Sıralaması
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              Tüm öğrenciler arasındaki gerçek puan sıralamanı gör; bölümleri ve rozetleri tamamladıkça sıralamada yüksel.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={loadBoard}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-60 rounded-lg flex items-center gap-1.5 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sıralamayı Yenile</span>
          </button>
        </div>

        {/* User's Current Position Summary Strip */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-slate-500">
                {profile.isGuest
                  ? 'Tahmini Sıran (Misafir Oturumu)'
                  : 'Diğer Öğrenciler Arasındaki Yerin'}
              </div>
              <div className="flex items-baseline gap-3 mt-0.5 flex-wrap">
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {snapshot ? `#${snapshot.myRank}` : '—'}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {snapshot ? `${totalCompared} öğrenci arasında` : 'Hesaplanıyor...'}
                </span>
                <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                <span className="text-sm font-mono tabular-nums font-semibold text-blue-700">
                  {profile.totalXp} XP
                </span>
                <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                <span className="text-xs font-mono tabular-nums text-slate-600">
                  {profile.completedLevels.length}/20 seviye
                </span>
              </div>
              {snapshot && snapshot.xpToNextRank !== null && (
                <p className="text-xs text-slate-600 mt-1">
                  Bir üst sıraya çıkmak için <span className="font-mono font-semibold text-slate-900">+{snapshot.xpToNextRank} XP</span> gerekiyor.
                </p>
              )}
              {snapshot && snapshot.myRank === 1 && snapshot.totalPlayers > 0 && (
                <p className="text-xs text-emerald-700 font-medium mt-1">
                  Şu an liderlik koltuğundasın!
                </p>
              )}
            </div>
          </div>

          {profile.isGuest && (
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignIn}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{authLoading ? 'Bağlanıyor...' : 'Listeye Katılmak İçin Giriş Yap'}</span>
            </button>
          )}
        </section>

        {/* Grade Segmented Filter */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
            {GRADE_FILTERS.map((grade) => (
              <button
                key={grade}
                type="button"
                onClick={() => setGradeFilter(grade)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  gradeFilter === grade
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {grade}
              </button>
            ))}
          </div>

          {snapshot && (
            <span className="text-xs font-mono tabular-nums text-slate-500">
              İlk {filteredEntries.length} kayıt gösteriliyor
            </span>
          )}
        </div>

        {/* Shared Leaderboard Table */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {error ? (
            <div className="p-8 text-center">
              <p className="text-sm text-red-700 font-medium">{error}</p>
              <button
                type="button"
                onClick={loadBoard}
                className="mt-3 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Tekrar Dene
              </button>
            </div>
          ) : loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Ortak puan tablosu yükleniyor...
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800">
                {gradeFilter === 'Tümü'
                  ? 'Henüz ortak puan tablosuna kayıtlı öğrenci yok.'
                  : `${gradeFilter} için henüz kayıtlı öğrenci bulunmuyor.`}
              </p>
              <p className="text-xs text-slate-500">
                Hesabınla giriş yapıp ilk bölümü tamamlayarak tablonun ilk lideri olabilirsin.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 w-20">Sıra</th>
                    <th className="py-3 px-4">Öğrenci</th>
                    <th className="py-3 px-4">Sınıf</th>
                    <th className="py-3 px-4 text-right">Seviye</th>
                    <th className="py-3 px-4 text-right">Rozet</th>
                    <th className="py-3 px-4 text-right">Toplam XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredEntries.map((entry, idx) => {
                    const rank = idx + 1;
                    const isMe = !profile.isGuest && entry.uid === profile.uid;
                    return (
                      <tr
                        key={entry.uid}
                        className={isMe ? 'bg-blue-50/75' : 'hover:bg-slate-50/70 transition-colors'}
                      >
                        <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-slate-800">
                          #{rank}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isMe
                                  ? 'bg-blue-600 text-white'
                                  : rank === 1
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {renderAvatarSmall(entry.avatarId)}
                            </span>
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-900 truncate block">
                                {entry.displayName}
                                {isMe && (
                                  <span className="ml-2 text-xs font-medium text-blue-700">
                                    (Sen)
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {entry.gradeLevel}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                          {entry.completedCount} / 20
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                          {entry.badgeCount} / 10
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-blue-700">
                          {entry.totalXp} XP
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
