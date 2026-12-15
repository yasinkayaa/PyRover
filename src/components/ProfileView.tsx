import React, { useEffect, useState } from 'react';
import {
  Check,
  Compass,
  Cpu,
  Hexagon,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  Orbit,
  Play,
  RefreshCw,
  Rocket,
  Save,
  Star,
} from 'lucide-react';
import { LEVELS } from '../data/levels';
import { formatSupabaseAuthError } from '../services/profileService';
import { AvatarId, GradeLevel, StudentProfile } from '../types/game';

interface ProfileViewProps {
  profile: StudentProfile;
  authLoading: boolean;
  isSupabaseMode: boolean;
  isPasswordRecoveryMode: boolean;
  onSignIn: () => void;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (
    email: string,
    password: string,
    displayName: string,
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  onVerifyEmailCode: (email: string, code: string) => Promise<void>;
  onResendConfirmation: (email: string) => Promise<void>;
  onSendPasswordReset: (email: string) => Promise<void>;
  onVerifyResetCode: (email: string, code: string) => Promise<void>;
  onUpdatePassword: (newPassword: string) => Promise<void>;
  onCancelPasswordRecovery: () => void;
  onSignOut: () => void;
  onSaveProfileMeta: (meta: {
    displayName: string;
    gradeLevel: GradeLevel;
    avatarId: AvatarId;
  }) => Promise<void>;
  onOpenLevel: (levelId: number) => void;
}

const GRADES: GradeLevel[] = ['9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf', 'Diğer'];

const AVATARS: { id: AvatarId; label: string }[] = [
  { id: 'rover', label: 'Rover' },
  { id: 'saturn', label: 'Yörünge' },
  { id: 'chip', label: 'İşlemci' },
  { id: 'compass', label: 'Pusula' },
  { id: 'prism', label: 'Prizma' },
  { id: 'rocket', label: 'Roket' },
];

function renderAvatarGlyph(id: AvatarId, className = 'w-5 h-5') {
  switch (id) {
    case 'saturn':
      return <Orbit className={className} />;
    case 'chip':
      return <Cpu className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'prism':
      return <Hexagon className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    default:
      return <Cpu className={className} />;
  }
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  authLoading,
  isSupabaseMode,
  isPasswordRecoveryMode,
  onSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onVerifyEmailCode,
  onResendConfirmation,
  onSendPasswordReset,
  onVerifyResetCode,
  onUpdatePassword,
  onCancelPasswordRecovery,
  onSignOut,
  onSaveProfileMeta,
  onOpenLevel,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(profile.gradeLevel);
  const [avatarId, setAvatarId] = useState<AvatarId>(profile.avatarId);
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  // Supabase email/password, OTP verification & password reset state
  const [authTab, setAuthTab] = useState<'login' | 'signup' | 'reset'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState(
    profile.displayName === 'Misafir Öğrenci' ? '' : profile.displayName,
  );
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [pendingVerifyKind, setPendingVerifyKind] = useState<'signup' | 'recovery'>('signup');
  const [verifyCode, setVerifyCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [emailAuthError, setEmailAuthError] = useState<string | null>(null);
  const [emailAuthNotice, setEmailAuthNotice] = useState<string | null>(null);
  const [emailAuthBusy, setEmailAuthBusy] = useState(false);

  // New password form state (when password recovery link/code is verified)
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordUpdateBusy, setPasswordUpdateBusy] = useState(false);
  const [passwordUpdateError, setPasswordUpdateError] = useState<string | null>(null);
  const [passwordUpdateSuccess, setPasswordUpdateSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailAuthError(null);
    setEmailAuthNotice(null);
    setEmailAuthBusy(true);
    const trimmedEmail = authEmail.trim().toLowerCase();
    try {
      if (authTab === 'login') {
        await onEmailSignIn(trimmedEmail, authPassword);
      } else if (authTab === 'signup') {
        const res = await onEmailSignUp(
          trimmedEmail,
          authPassword,
          authName.trim() || 'PyRover Öğrencisi',
        );
        if (res.needsEmailConfirmation) {
          setPendingVerifyKind('signup');
          setPendingVerifyEmail(trimmedEmail);
          setResendCooldown(60);
          setEmailAuthNotice(
            'Doğrulama e-postası gönderildi! Maildeki bağlantıya tıklayabilir ya da gelen 6 haneli kodu aşağıya girerek hesabını anında onaylayabilirsin.',
          );
        }
      } else {
        await onSendPasswordReset(trimmedEmail);
        setPendingVerifyKind('recovery');
        setPendingVerifyEmail(trimmedEmail);
        setResendCooldown(60);
        setEmailAuthNotice(
          'Şifre sıfırlama e-postası gönderildi! Maildeki bağlantıya tıklayabilir ya da gelen 6 haneli kodu aşağıya girebilirsin.',
        );
      }
    } catch (err) {
      const formatted = formatSupabaseAuthError(err);
      setEmailAuthError(formatted.message);
      if (formatted.unconfirmedEmail && trimmedEmail) {
        setPendingVerifyKind('signup');
        setPendingVerifyEmail(trimmedEmail);
      }
    } finally {
      setEmailAuthBusy(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingVerifyEmail) return;
    setEmailAuthError(null);
    setEmailAuthNotice(null);
    setEmailAuthBusy(true);
    try {
      if (pendingVerifyKind === 'recovery') {
        await onVerifyResetCode(pendingVerifyEmail, verifyCode);
      } else {
        await onVerifyEmailCode(pendingVerifyEmail, verifyCode);
      }
      setPendingVerifyEmail(null);
      setVerifyCode('');
    } catch (err) {
      const formatted = formatSupabaseAuthError(err);
      setEmailAuthError(formatted.message);
    } finally {
      setEmailAuthBusy(false);
    }
  };

  const handleResendClick = async () => {
    if (!pendingVerifyEmail || resendCooldown > 0) return;
    setEmailAuthError(null);
    setEmailAuthNotice(null);
    setEmailAuthBusy(true);
    try {
      if (pendingVerifyKind === 'recovery') {
        await onSendPasswordReset(pendingVerifyEmail);
      } else {
        await onResendConfirmation(pendingVerifyEmail);
      }
      setResendCooldown(60);
      setEmailAuthNotice(
        `${pendingVerifyEmail} adresine yeni e-posta gönderildi. Spam/Gereksiz klasörünü de kontrol etmeyi unutma.`,
      );
    } catch (err) {
      const formatted = formatSupabaseAuthError(err);
      setEmailAuthError(formatted.message);
    } finally {
      setEmailAuthBusy(false);
    }
  };

  const handleNewPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordUpdateError(null);
    setPasswordUpdateSuccess(null);

    if (newPassword.length < 6) {
      setPasswordUpdateError('Yeni şifren en az 6 karakter olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordUpdateError('Girdiğin şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setPasswordUpdateBusy(true);
    try {
      await onUpdatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordUpdateSuccess('Şifren başarıyla güncellendi! Artık yeni şifrenle giriş yapabilirsin.');
    } catch (err) {
      const formatted = formatSupabaseAuthError(err);
      setPasswordUpdateError(formatted.message);
    } finally {
      setPasswordUpdateBusy(false);
    }
  };

  useEffect(() => {
    setDisplayName(profile.displayName);
    setGradeLevel(profile.gradeLevel);
    setAvatarId(profile.avatarId);
  }, [profile.displayName, profile.gradeLevel, profile.avatarId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfileMeta({
        displayName: displayName.trim() || 'PyRover Öğrencisi',
        gradeLevel,
        avatarId,
      });
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const modulesMastery = [
    { label: 'print() ve Değişkenler', ids: [1, 2, 3, 4] },
    { label: 'input() ve Tip Dönüşümü', ids: [5, 6, 7, 8] },
    { label: 'if / elif / else Karar Yapıları', ids: [9, 10, 11, 12] },
    { label: 'for Döngüsü ve range()', ids: [13, 14, 15, 16] },
    { label: 'while Döngüsü ve Final', ids: [17, 18, 19, 20] },
  ].map((m) => {
    const done = m.ids.filter((id) => profile.completedLevels.includes(id)).length;
    return { ...m, done, total: m.ids.length, pct: Math.round((done / m.ids.length) * 100) };
  });

  const playMinutes = Math.max(1, Math.round(profile.totalPlaySeconds / 60));

  return (
    <main className="flex-1 overflow-y-auto bg-[#F4F6F9] py-8 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header & Cloud Sync Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              {renderAvatarGlyph(profile.avatarId, 'w-7 h-7')}
            </div>
            <div>
              <div className="text-xs text-slate-500">
                {profile.isGuest ? 'Misafir Oturumu (Yerel Kayıt)' : 'Bulut Hesabı Aktif'} · {profile.gradeLevel}
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mt-0.5">{profile.displayName}</h1>
            </div>
          </div>

          <div>
            {profile.isGuest ? (
              !isSupabaseMode && (
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onSignIn}
                  className="px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{authLoading ? 'Bağlanıyor...' : 'Google ile Giriş Yap ve Kaydet'}</span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Çıkış Yap</span>
              </button>
            )}
          </div>
        </div>

        {/* Password Recovery — Set New Password Card */}
        {isSupabaseMode && (isPasswordRecoveryMode || passwordUpdateSuccess) && (
          <section className="bg-white border border-blue-200 rounded-xl p-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Yeni Şifre Belirle</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    PyRover Akademi hesabın için yeni bir şifre belirle.
                  </p>
                </div>
              </div>
              {isPasswordRecoveryMode && (
                <button
                  type="button"
                  onClick={onCancelPasswordRecovery}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Kapat
                </button>
              )}
            </div>

            {isPasswordRecoveryMode && (
              <form
                onSubmit={handleNewPasswordSubmit}
                className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
              >
                <div>
                  <label htmlFor="new-password" className="block text-xs font-medium text-slate-700 mb-1">
                    Yeni Şifre
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="En az 6 karakter"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="confirm-new-password"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Yeni Şifre (Tekrar)
                  </label>
                  <input
                    id="confirm-new-password"
                    type="password"
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Şifreni tekrar yaz"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                    required
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    disabled={passwordUpdateBusy}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{passwordUpdateBusy ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}</span>
                  </button>
                </div>
              </form>
            )}

            {passwordUpdateError && (
              <p className="mt-3 text-xs text-red-700 font-medium">{passwordUpdateError}</p>
            )}
            {passwordUpdateSuccess && (
              <p className="mt-3 text-xs text-emerald-700 font-medium">{passwordUpdateSuccess}</p>
            )}
          </section>
        )}

        {/* Supabase Account Sign-In / Registration / Password Reset Card */}
        {profile.isGuest && isSupabaseMode && (
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">Öğrenci Hesabı ile Bulut Kaydı</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  İlerlemeni, rozetlerini ve ortak puan tablosu sıranı buluta kaydetmek için giriş yap, hesap oluştur veya şifreni sıfırla.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setEmailAuthError(null);
                    setEmailAuthNotice(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    authTab === 'login'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Giriş Yap
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('signup');
                    setEmailAuthError(null);
                    setEmailAuthNotice(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    authTab === 'signup'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Hesap Oluştur
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('reset');
                    setEmailAuthError(null);
                    setEmailAuthNotice(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    authTab === 'reset'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Şifremi Unuttum
                </button>
              </div>
            </div>

            <form
              onSubmit={handleEmailAuthSubmit}
              className={`mt-4 grid grid-cols-1 ${authTab === 'reset' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-3 items-end`}
            >
              {authTab === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Ad Soyad veya Takma Ad
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    maxLength={60}
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Örn: Deniz Yılmaz"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                    required
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
                  E-posta
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="ogrenci@okul.edu.tr"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              {authTab !== 'reset' && (
                <div>
                  <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1">
                    Şifre
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="En az 6 karakter"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                    required
                  />
                </div>
              )}

              <div className={`flex items-center gap-2 ${authTab === 'signup' ? 'sm:col-span-3 justify-end' : ''}`}>
                <button
                  type="submit"
                  disabled={emailAuthBusy || authLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {authTab === 'reset' ? <KeyRound className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                  <span>
                    {emailAuthBusy
                      ? 'İşleniyor...'
                      : authTab === 'login'
                        ? 'E-posta ile Giriş Yap'
                        : authTab === 'signup'
                          ? 'Ücretsiz Hesap Oluştur'
                          : 'Sıfırlama Maili Gönder'}
                  </span>
                </button>
              </div>
            </form>

            {emailAuthError && (
              <p className="mt-3 text-xs text-red-700 font-medium">{emailAuthError}</p>
            )}
            {emailAuthNotice && (
              <p className="mt-3 text-xs text-emerald-700 font-medium">{emailAuthNotice}</p>
            )}

            {/* Inline 6-digit Email Verification / Password Reset OTP Box */}
            {pendingVerifyEmail && (
              <div className="mt-4 pt-4 border-t border-slate-200 bg-slate-50/80 -mx-6 px-6 pb-1 rounded-b-xl">
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-slate-900">
                      {pendingVerifyKind === 'recovery' ? 'Şifre Sıfırlama Kodu:' : 'E-posta Doğrulaması:'}{' '}
                      <span className="font-mono text-blue-700">{pendingVerifyEmail}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {pendingVerifyKind === 'recovery'
                        ? 'Gelen kutundaki şifre sıfırlama bağlantısına tıkla veya maildeki 6 haneli kodu aşağıya gir.'
                        : 'Gelen kutundaki doğrulama bağlantısına tıkla veya maildeki 6 haneli kodu aşağıya yazarak hesabını doğrula.'}
                    </p>

                    <form onSubmit={handleVerifyOtpSubmit} className="mt-3 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        value={verifyCode}
                        onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                        placeholder="6 haneli kod"
                        className="w-40 px-3 py-1.5 text-sm font-mono tracking-widest border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600"
                        required
                      />
                      <button
                        type="submit"
                        disabled={emailAuthBusy || verifyCode.length < 6}
                        className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                      >
                        Kodu Doğrula
                      </button>
                      <button
                        type="button"
                        disabled={emailAuthBusy || resendCooldown > 0}
                        onClick={handleResendClick}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>
                          {resendCooldown > 0
                            ? `Tekrar Gönder (${resendCooldown}s)`
                            : 'Maili Tekrar Gönder'}
                        </span>
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Full-Width 4-Column KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Tamamlanan Seviye</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {profile.completedLevels.length} / 20
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Toplam Puan</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
              {profile.totalXp} XP
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Kazanılan Rozet</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
              {profile.earnedBadges.length} / 10
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Çalışma Süresi</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {playMinutes} dk
            </div>
          </div>
        </div>

        {/* Two-Column Settings & Curriculum Mastery */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Edit Student Profile Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Öğrenci Profil Bilgileri</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {profile.isGuest
                    ? 'Bilgilerin bu tarayıcıda saklanır. Giriş yaparak farklı cihazlardan erişebilir ve ortak sıralamaya katılabilirsin.'
                    : 'Değişiklikler bulut öğrenci profiline güvenli şekilde kaydedilir.'}
                </p>
              </div>

              <div>
                <label htmlFor="student-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Ad Soyad veya Takma Ad
                </label>
                <input
                  id="student-name"
                  type="text"
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label htmlFor="student-grade" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Sınıf Düzeyi
                </label>
                <select
                  id="student-grade"
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value as GradeLevel)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-600"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">Profil Simgesi</span>
                <div className="grid grid-cols-3 gap-2">
                  {AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarId(av.id)}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                        avatarId === av.id
                          ? 'bg-blue-50 border-blue-600 text-blue-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {renderAvatarGlyph(av.id, 'w-4 h-4')}
                      <span>{av.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              {savedFeedback ? (
                <span className="text-xs font-medium text-emerald-700 flex items-center gap-1">
                  <Check className="w-4 h-4" />
                  <span>Profil kaydedildi</span>
                </span>
              ) : (
                <span />
              )}

              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Kaydediliyor...' : 'Kaydet'}</span>
              </button>
            </div>
          </form>

          {/* Curriculum Mastery Breakdown */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Müfredat Konu Hakimiyeti</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Lise Bilgisayar Bilimi dersi temel Python kazanımlarındaki ilerleme durumun.
              </p>

              <div className="mt-5 space-y-4">
                {modulesMastery.map((item) => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-800">{item.label}</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {item.done}/{item.total} ({item.pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-500 mt-6 pt-4 border-t border-slate-100">
              İpuçsuz çözümler ve hedef satır sayısında yazılan algoritmalar ekstra yıldız ve rozet kazandırır.
            </p>
          </div>
        </div>

        {/* Saved Solutions Table */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">Kaydedilen Bölüm Çözümleri</h2>
          </div>

          {Object.keys(profile.solutions).length === 0 ? (
            <div className="px-6 py-8 text-sm text-slate-500 text-center">
              Henüz tamamlanmış bir çözümün yok. İlk bölümü tamamlayarak kod geçmişini oluşturmaya başla.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {LEVELS.filter((lvl) => Boolean(profile.solutions[lvl.id])).map((lvl) => {
                const sol = profile.solutions[lvl.id];
                return (
                  <div
                    key={lvl.id}
                    className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Seviye {lvl.id}: {lvl.title}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                        {lvl.topicLabel} · {sol.lineCount} satır · {sol.attempts} deneme
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= sol.stars
                                ? 'fill-amber-400 text-amber-500'
                                : 'fill-slate-100 text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenLevel(lvl.id)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Kodu Aç</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
