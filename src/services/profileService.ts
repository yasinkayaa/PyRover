import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { isSupabaseConfigured, supabase } from '../supabase';
import { BADGE_MAP } from '../data/badges';
import {
  AvatarId,
  GradeLevel,
  LevelDefinition,
  LevelSolutionRecord,
  StudentProfile,
} from '../types/game';
import { syncLeaderboardEntry } from './leaderboardService';

export interface AuthUserSession {
  uid: string;
  displayName: string | null;
  email: string | null;
}

export const isSupabaseAuthMode: boolean = isSupabaseConfigured;

const GUEST_STORAGE_KEY = 'pyrover_akademi_guest_profile_v1';

const VALID_GRADES: GradeLevel[] = ['9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf', 'Diğer'];
const VALID_AVATARS: AvatarId[] = ['rover', 'saturn', 'chip', 'compass', 'prism', 'rocket'];

function sanitizeDisplayName(name: string): string {
  const cleaned = name.trim().slice(0, 60);
  return cleaned.length > 0 ? cleaned : 'PyRover Öğrencisi';
}

function sanitizeGrade(grade: string): GradeLevel {
  return VALID_GRADES.includes(grade as GradeLevel) ? (grade as GradeLevel) : '10. Sınıf';
}

function sanitizeAvatar(avatar: string): AvatarId {
  return VALID_AVATARS.includes(avatar as AvatarId) ? (avatar as AvatarId) : 'rover';
}

function sanitizeLevels(levels: number[]): number[] {
  const unique = Array.from(
    new Set(levels.filter((n) => Number.isInteger(n) && n >= 1 && n <= 20)),
  ).sort((a, b) => a - b);
  return unique.slice(0, 20);
}

function sanitizeBadges(badges: string[]): string[] {
  const unique = Array.from(
    new Set(badges.filter((b) => typeof b === 'string' && b.length >= 1 && b.length <= 40)),
  );
  return unique.slice(0, 15);
}

export function createDefaultGuestProfile(): StudentProfile {
  return {
    uid: 'guest',
    displayName: 'Misafir Öğrenci',
    gradeLevel: '10. Sınıf',
    avatarId: 'rover',
    completedLevels: [],
    earnedBadges: [],
    totalXp: 0,
    hintsUsedCount: 0,
    totalPlaySeconds: 0,
    currentLevelId: 1,
    solutions: {},
    isGuest: true,
  };
}

export function loadGuestProfile(): StudentProfile {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return createDefaultGuestProfile();
    const parsed = JSON.parse(raw) as Partial<StudentProfile>;
    return {
      uid: 'guest',
      displayName: sanitizeDisplayName(parsed.displayName ?? 'Misafir Öğrenci'),
      gradeLevel: sanitizeGrade(parsed.gradeLevel ?? '10. Sınıf'),
      avatarId: sanitizeAvatar(parsed.avatarId ?? 'rover'),
      completedLevels: sanitizeLevels(parsed.completedLevels ?? []),
      earnedBadges: sanitizeBadges(parsed.earnedBadges ?? []),
      totalXp: Math.min(20000, Math.max(0, Math.floor(parsed.totalXp ?? 0))),
      hintsUsedCount: Math.min(500, Math.max(0, Math.floor(parsed.hintsUsedCount ?? 0))),
      totalPlaySeconds: Math.min(1000000, Math.max(0, Math.floor(parsed.totalPlaySeconds ?? 0))),
      currentLevelId: Math.min(20, Math.max(1, Math.floor(parsed.currentLevelId ?? 1))),
      solutions: parsed.solutions ?? {},
      isGuest: true,
    };
  } catch {
    return createDefaultGuestProfile();
  }
}

export function saveGuestProfile(profile: StudentProfile): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function evaluateUnlockedBadges(
  completedLevels: number[],
  existingBadges: string[],
  context: {
    level: LevelDefinition;
    usedHint: boolean;
    lineCount: number;
    attempts: number;
  },
): string[] {
  const earned = new Set<string>(existingBadges);
  const done = new Set<number>(completedLevels);

  if (done.has(1) || done.has(2)) earned.add('ilk_sinyal');
  if (done.has(4) && done.has(8)) earned.add('veri_mimari');
  if (done.has(6)) earned.add('kapi_kirici');
  if (done.has(10) && done.has(12)) earned.add('karar_ustasi');
  if (done.has(14) && done.has(16)) earned.add('dongu_muhendisi');
  if (done.has(18)) earned.add('otonom_pilot');
  if (!context.usedHint) earned.add('ipucsuz_zeka');
  if (context.lineCount <= context.level.parLines) earned.add('temiz_kodcu');
  if (context.attempts <= 1) earned.add('ilk_deneme');
  if (done.size >= 20) earned.add('akademi_mezunu');

  const newlyUnlocked: string[] = [];
  earned.forEach((b) => {
    if (!existingBadges.includes(b)) {
      newlyUnlocked.push(b);
    }
  });
  return newlyUnlocked;
}

export function computeBadgeXpBonus(badgeIds: string[]): number {
  return badgeIds.reduce((sum, id) => sum + (BADGE_MAP[id]?.xpBonus ?? 0), 0);
}

function getEmailRedirectUrl(): string {
  const configuredSiteUrl = (import.meta.env.VITE_SITE_URL ?? '').trim();
  if (configuredSiteUrl && /^https?:\/\//i.test(configuredSiteUrl)) {
    return configuredSiteUrl;
  }
  return `${window.location.origin}${window.location.pathname}`;
}

export interface AuthCallbackOutcome {
  verified: boolean;
  isPasswordRecovery: boolean;
  errorMessage: string | null;
}

export async function handleAuthRedirectCallback(): Promise<AuthCallbackOutcome> {
  if (!supabase || typeof window === 'undefined') {
    return { verified: false, isPasswordRecovery: false, errorMessage: null };
  }

  const searchParams = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
  const hashParams = new URLSearchParams(rawHash);

  const errorCode = searchParams.get('error_code') ?? hashParams.get('error_code');
  const errorDesc =
    searchParams.get('error_description') ??
    hashParams.get('error_description') ??
    searchParams.get('error') ??
    hashParams.get('error');

  const cleanUrl = () => {
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  if (errorCode || errorDesc) {
    cleanUrl();
    const combined = `${errorCode ?? ''} ${errorDesc ?? ''}`.toLowerCase();
    if (combined.includes('expired') || combined.includes('otp_expired')) {
      return {
        verified: false,
        isPasswordRecovery: false,
        errorMessage:
          'Bağlantının süresi dolmuş. Profil sayfasından yeni doğrulama veya şifre sıfırlama maili isteyebilirsin.',
      };
    }
    return {
      verified: false,
      isPasswordRecovery: false,
      errorMessage:
        'Bağlantı geçersiz veya daha önce kullanılmış. Giriş yapmayı ya da yeni kod istemeyi dene.',
    };
  }

  const pkceCode = searchParams.get('code');
  const queryType = searchParams.get('type');
  if (pkceCode) {
    const { error } = await supabase.auth.exchangeCodeForSession(pkceCode);
    cleanUrl();
    if (error) {
      return {
        verified: false,
        isPasswordRecovery: false,
        errorMessage:
          'Bağlantı doğrulanamadı. Aynı tarayıcıda tekrar dene veya gelen 6 haneli kodu gir.',
      };
    }
    const isRecovery = queryType === 'recovery';
    return { verified: !isRecovery, isPasswordRecovery: isRecovery, errorMessage: null };
  }

  const tokenHash = searchParams.get('token_hash');
  if (tokenHash && queryType) {
    const validTypes = ['signup', 'email', 'magiclink', 'recovery', 'email_change'] as const;
    type SupportedOtpType = (typeof validTypes)[number];
    const safeType: SupportedOtpType = validTypes.includes(queryType as SupportedOtpType)
      ? (queryType as SupportedOtpType)
      : 'signup';
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: safeType,
    });
    cleanUrl();
    if (error) {
      return {
        verified: false,
        isPasswordRecovery: false,
        errorMessage:
          'Bağlantı geçersiz veya süresi dolmuş. Profil bölümünden yeni mail isteyebilirsin.',
      };
    }
    return {
      verified: safeType !== 'recovery',
      isPasswordRecovery: safeType === 'recovery',
      errorMessage: null,
    };
  }

  const hashType = hashParams.get('type');
  const accessToken = hashParams.get('access_token');
  if (accessToken) {
    await supabase.auth.getSession();
    cleanUrl();
    return {
      verified: hashType === 'signup' || hashType === 'email' || hashType === 'magiclink',
      isPasswordRecovery: hashType === 'recovery',
      errorMessage: null,
    };
  }

  return { verified: false, isPasswordRecovery: false, errorMessage: null };
}

export function subscribeAuthChanges(
  onUserChange: (user: AuthUserSession | null) => void,
  onPasswordRecovery?: () => void,
): () => void {
  if (supabase) {
    let active = true;
    let lastEmittedKey: string | undefined;

    const toSessionUser = (
      user: {
        id: string;
        email?: string | null;
        user_metadata?: Record<string, unknown>;
      } | null,
    ): AuthUserSession | null => {
      if (!user) return null;
      const metaName =
        typeof user.user_metadata?.full_name === 'string'
          ? user.user_metadata.full_name
          : typeof user.user_metadata?.name === 'string'
            ? user.user_metadata.name
            : null;
      return {
        uid: user.id,
        displayName: metaName,
        email: user.email ?? null,
      };
    };

    const emitIfChanged = (nextUser: AuthUserSession | null) => {
      if (!active) return;
      const nextKey = nextUser ? `${nextUser.uid}:${nextUser.email ?? ''}` : 'guest';
      if (lastEmittedKey === nextKey) return;
      lastEmittedKey = nextKey;
      onUserChange(nextUser);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // Defer outside Supabase's internal auth lock to prevent DB query deadlocks/races
      window.setTimeout(() => {
        if (!active) return;
        if (event === 'PASSWORD_RECOVERY' && onPasswordRecovery) {
          onPasswordRecovery();
        }
        emitIfChanged(toSessionUser(session?.user ?? null));
      }, 0);
    });

    supabase.auth
      .getSession()
      .then(({ data }) => {
        emitIfChanged(toSessionUser(data.session?.user ?? null));
      })
      .catch(() => {
        emitIfChanged(null);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }

  return onAuthStateChanged(auth, (fbUser) => {
    if (!fbUser) {
      onUserChange(null);
      return;
    }
    onUserChange({
      uid: fbUser.uid,
      displayName: fbUser.displayName,
      email: fbUser.email,
    });
  });
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  if (!supabase) {
    throw new Error('E-posta girişi yalnızca Supabase modunda kullanılabilir.');
  }
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
): Promise<{ needsEmailConfirmation: boolean }> {
  if (!supabase) {
    throw new Error('E-posta kaydı yalnızca Supabase modunda kullanılabilir.');
  }
  const safeName = sanitizeDisplayName(displayName);
  const normalizedEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      emailRedirectTo: getEmailRedirectUrl(),
      data: {
        full_name: safeName,
      },
    },
  });
  if (error) {
    throw new Error(error.message);
  }
  // Supabase returns empty identities array when email is already registered (anti-enumeration)
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('User already registered');
  }
  return { needsEmailConfirmation: !data.session };
}

export async function verifyEmailOtp(email: string, token: string): Promise<void> {
  if (!supabase) {
    throw new Error('E-posta doğrulama yalnızca Supabase modunda kullanılabilir.');
  }
  const normalizedEmail = email.trim().toLowerCase();
  const cleanedToken = token.replace(/\s+/g, '');
  const { error } = await supabase.auth.verifyOtp({
    email: normalizedEmail,
    token: cleanedToken,
    type: 'signup',
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function resendConfirmationEmail(email: string): Promise<void> {
  if (!supabase) {
    throw new Error('Doğrulama maili yalnızca Supabase modunda gönderilebilir.');
  }
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: getEmailRedirectUrl(),
    },
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  if (!supabase) {
    throw new Error('Şifre sıfırlama yalnızca Supabase modunda kullanılabilir.');
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: getEmailRedirectUrl(),
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function verifyPasswordResetOtp(email: string, token: string): Promise<void> {
  if (!supabase) {
    throw new Error('Şifre sıfırlama yalnızca Supabase modunda kullanılabilir.');
  }
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: token.replace(/\s+/g, ''),
    type: 'recovery',
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function updateAccountPassword(newPassword: string): Promise<void> {
  if (!supabase) {
    throw new Error('Şifre güncelleme yalnızca Supabase modunda kullanılabilir.');
  }
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export function formatSupabaseAuthError(err: unknown): {
  message: string;
  unconfirmedEmail: boolean;
} {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const msg = raw.toLowerCase();

  if (
    msg.includes('error sending confirmation email') ||
    msg.includes('error sending recovery email') ||
    msg.includes('error sending magic link')
  ) {
    return {
      message:
        'E-posta sunucusu (SMTP) mail gönderemedi. Supabase SMTP ayarlarında Port 587, Gmail adresi ve boşluksuz 16 haneli Google Uygulama Şifresi girildiğini kontrol et.',
      unconfirmedEmail: false,
    };
  }
  if (msg.includes('email not confirmed')) {
    return {
      message:
        'E-posta adresin henüz doğrulanmamış. Mail kutundaki bağlantıya tıkla ya da gelen 6 haneli kodu aşağıya gir.',
      unconfirmedEmail: true,
    };
  }
  if (msg.includes('invalid login credentials')) {
    return {
      message: 'E-posta veya şifre hatalı. Bilgilerini kontrol edip tekrar dene.',
      unconfirmedEmail: false,
    };
  }
  if (msg.includes('already registered') || msg.includes('already exists')) {
    return {
      message: 'Bu e-posta adresi zaten kayıtlı. Giriş Yap sekmesinden hesabına girebilirsin.',
      unconfirmedEmail: false,
    };
  }
  if (msg.includes('rate limit') || msg.includes('security purposes') || msg.includes('too many')) {
    return {
      message:
        'Çok kısa sürede fazla e-posta isteği gönderildi. Biraz bekleyip tekrar dene.',
      unconfirmedEmail: false,
    };
  }
  if (msg.includes('signup') && msg.includes('disabled')) {
    return {
      message:
        'Supabase projesinde yeni kullanıcı kaydı kapalı görünüyor. Authentication > Providers > Email ayarını kontrol et.',
      unconfirmedEmail: false,
    };
  }
  if (msg.includes('same password') || msg.includes('different from the old password')) {
    return {
      message: 'Yeni şifren mevcut şifrenden farklı olmalıdır.',
      unconfirmedEmail: false,
    };
  }
  if (msg.includes('password')) {
    return {
      message: 'Şifre en az 6 karakter olmalıdır.',
      unconfirmedEmail: false,
    };
  }
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return {
      message: 'Geçerli bir e-posta adresi girmelisin.',
      unconfirmedEmail: false,
    };
  }
  if (msg.includes('token') || msg.includes('otp') || msg.includes('expired')) {
    return {
      message:
        'Doğrulama kodu hatalı veya süresi dolmuş. Yeni bir mail gönderip tekrar dene.',
      unconfirmedEmail: true,
    };
  }

  return {
    message: raw
      ? `İşlem tamamlanamadı: ${raw}`
      : 'Giriş/kayıt sırasında bir hata oluştu. Bilgilerini kontrol edip tekrar dene.',
    unconfirmedEmail: false,
  };
}

export async function signInWithGoogle(): Promise<void> {
  if (supabase) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getEmailRedirectUrl(),
      },
    });
    if (error) {
      throw new Error(error.message);
    }
    return;
  }

  await signInWithPopup(auth, googleProvider);
}

export async function signOutAccount(): Promise<void> {
  if (supabase) {
    await supabase.auth.signOut();
    return;
  }
  await signOut(auth);
}

export async function loadOrCreateCloudProfile(
  user: AuthUserSession,
  guestFallback: StudentProfile,
): Promise<StudentProfile> {
  if (supabase) {
    const { data: row, error: profileErr } = await supabase
      .from('student_profiles')
      .select('*')
      .eq('id', user.uid)
      .maybeSingle();

    if (profileErr) {
      const err = new Error(profileErr.message) as Error & { code?: string };
      err.code = profileErr.code;
      throw err;
    }

    if (row) {
      const solutions: Record<number, LevelSolutionRecord> = {};
      try {
        const { data: solRows } = await supabase
          .from('level_solutions')
          .select('level_id, code, line_count, attempts, used_hint, stars, updated_at')
          .eq('user_id', user.uid)
          .limit(25);

        (solRows ?? []).forEach((s) => {
          const lvlId = Number(s.level_id);
          if (lvlId >= 1 && lvlId <= 20) {
            solutions[lvlId] = {
              levelId: lvlId,
              code: String(s.code ?? ''),
              lineCount: Number(s.line_count ?? 1),
              attempts: Number(s.attempts ?? 1),
              usedHint: Boolean(s.used_hint),
              stars: Number(s.stars ?? 1),
              updatedAtIso: String(s.updated_at ?? new Date().toISOString()),
            };
          }
        });
      } catch {
        // Non-fatal: keep profile usable even if solutions table query fails
      }

      const loaded: StudentProfile = {
        uid: user.uid,
        displayName: sanitizeDisplayName(
          String(row.display_name ?? user.displayName ?? user.email?.split('@')[0] ?? 'Öğrenci'),
        ),
        gradeLevel: sanitizeGrade(String(row.grade_level ?? '10. Sınıf')),
        avatarId: sanitizeAvatar(String(row.avatar_id ?? 'rover')),
        completedLevels: sanitizeLevels((row.completed_levels as number[]) ?? []),
        earnedBadges: sanitizeBadges((row.earned_badges as string[]) ?? []),
        totalXp: Math.min(20000, Math.max(0, Math.floor(Number(row.total_xp ?? 0)))),
        hintsUsedCount: Math.min(500, Math.max(0, Math.floor(Number(row.hints_used_count ?? 0)))),
        totalPlaySeconds: Math.min(
          1000000,
          Math.max(0, Math.floor(Number(row.total_play_seconds ?? 0))),
        ),
        currentLevelId: Math.min(20, Math.max(1, Math.floor(Number(row.current_level_id ?? 1)))),
        solutions,
        isGuest: false,
      };

      syncLeaderboardEntry(loaded).catch(() => {});
      return loaded;
    }

    const mergedCompleted = sanitizeLevels(guestFallback.completedLevels);
    const mergedBadges = sanitizeBadges(guestFallback.earnedBadges);
    const fallbackName =
      user.displayName ??
      (guestFallback.displayName !== 'Misafir Öğrenci'
        ? guestFallback.displayName
        : user.email?.split('@')[0] ?? 'PyRover Öğrencisi');
    const displayName = sanitizeDisplayName(fallbackName);
    const gradeLevel = sanitizeGrade(guestFallback.gradeLevel);
    const avatarId = sanitizeAvatar(guestFallback.avatarId);
    const totalXp = Math.min(20000, Math.max(0, Math.floor(guestFallback.totalXp)));
    const hintsUsedCount = Math.min(500, Math.max(0, Math.floor(guestFallback.hintsUsedCount)));
    const totalPlaySeconds = Math.min(
      1000000,
      Math.max(0, Math.floor(guestFallback.totalPlaySeconds)),
    );
    const currentLevelId = Math.min(20, Math.max(1, Math.floor(guestFallback.currentLevelId)));

    const { error: insertErr } = await supabase.from('student_profiles').insert({
      id: user.uid,
      display_name: displayName,
      grade_level: gradeLevel,
      avatar_id: avatarId,
      completed_levels: mergedCompleted,
      earned_badges: mergedBadges,
      total_xp: totalXp,
      hints_used_count: hintsUsedCount,
      total_play_seconds: totalPlaySeconds,
      current_level_id: currentLevelId,
    });

    if (insertErr && insertErr.code !== '23505') {
      const err = new Error(insertErr.message) as Error & { code?: string };
      err.code = insertErr.code;
      throw err;
    }

    for (const sol of Object.values(guestFallback.solutions)) {
      await saveCloudSolution(user.uid, sol).catch(() => {});
    }

    const created: StudentProfile = {
      uid: user.uid,
      displayName,
      gradeLevel,
      avatarId,
      completedLevels: mergedCompleted,
      earnedBadges: mergedBadges,
      totalXp,
      hintsUsedCount,
      totalPlaySeconds,
      currentLevelId,
      solutions: { ...guestFallback.solutions },
      isGuest: false,
    };

    syncLeaderboardEntry(created).catch(() => {});
    return created;
  }

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const data = snap.data();
      const cloudCompleted = sanitizeLevels((data.completedLevels as number[]) ?? []);
      const cloudBadges = sanitizeBadges((data.earnedBadges as string[]) ?? []);

      const solutionsPath = `users/${user.uid}/solutions`;
      const solQuery = query(
        collection(db, solutionsPath),
        where('ownerId', '==', user.uid),
        limit(25),
      );
      const solSnaps = await getDocs(solQuery);
      const solutions: Record<number, LevelSolutionRecord> = {};
      solSnaps.forEach((d) => {
        const s = d.data();
        const lvlId = Number(s.levelId);
        if (lvlId >= 1 && lvlId <= 20) {
          solutions[lvlId] = {
            levelId: lvlId,
            code: String(s.code ?? ''),
            lineCount: Number(s.lineCount ?? 1),
            attempts: Number(s.attempts ?? 1),
            usedHint: Boolean(s.usedHint),
            stars: Number(s.stars ?? 1),
            updatedAtIso: new Date().toISOString(),
          };
        }
      });

      const loaded: StudentProfile = {
        uid: user.uid,
        displayName: sanitizeDisplayName(String(data.displayName ?? user.displayName ?? 'Öğrenci')),
        gradeLevel: sanitizeGrade(String(data.gradeLevel ?? '10. Sınıf')),
        avatarId: sanitizeAvatar(String(data.avatarId ?? 'rover')),
        completedLevels: cloudCompleted,
        earnedBadges: cloudBadges,
        totalXp: Math.min(20000, Math.max(0, Math.floor(Number(data.totalXp ?? 0)))),
        hintsUsedCount: Math.min(500, Math.max(0, Math.floor(Number(data.hintsUsedCount ?? 0)))),
        totalPlaySeconds: Math.min(
          1000000,
          Math.max(0, Math.floor(Number(data.totalPlaySeconds ?? 0))),
        ),
        currentLevelId: Math.min(20, Math.max(1, Math.floor(Number(data.currentLevelId ?? 1)))),
        solutions,
        isGuest: false,
      };

      syncLeaderboardEntry(loaded).catch(() => {});
      return loaded;
    }

    const mergedCompleted = sanitizeLevels(guestFallback.completedLevels);
    const mergedBadges = sanitizeBadges(guestFallback.earnedBadges);
    const displayName = sanitizeDisplayName(user.displayName ?? guestFallback.displayName);
    const gradeLevel = sanitizeGrade(guestFallback.gradeLevel);
    const avatarId = sanitizeAvatar(guestFallback.avatarId);
    const totalXp = Math.min(20000, Math.max(0, Math.floor(guestFallback.totalXp)));
    const hintsUsedCount = Math.min(500, Math.max(0, Math.floor(guestFallback.hintsUsedCount)));
    const totalPlaySeconds = Math.min(
      1000000,
      Math.max(0, Math.floor(guestFallback.totalPlaySeconds)),
    );
    const currentLevelId = Math.min(20, Math.max(1, Math.floor(guestFallback.currentLevelId)));

    await setDoc(userRef, {
      uid: user.uid,
      displayName,
      gradeLevel,
      avatarId,
      completedLevels: mergedCompleted,
      earnedBadges: mergedBadges,
      totalXp,
      hintsUsedCount,
      totalPlaySeconds,
      currentLevelId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const sol of Object.values(guestFallback.solutions)) {
      await saveCloudSolution(user.uid, sol);
    }

    const created: StudentProfile = {
      uid: user.uid,
      displayName,
      gradeLevel,
      avatarId,
      completedLevels: mergedCompleted,
      earnedBadges: mergedBadges,
      totalXp,
      hintsUsedCount,
      totalPlaySeconds,
      currentLevelId,
      solutions: { ...guestFallback.solutions },
      isGuest: false,
    };

    await syncLeaderboardEntry(created);
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function updateCloudProfileMeta(
  profile: StudentProfile,
  meta: { displayName: string; gradeLevel: GradeLevel; avatarId: AvatarId },
): Promise<void> {
  const updatedProfile: StudentProfile = {
    ...profile,
    displayName: sanitizeDisplayName(meta.displayName),
    gradeLevel: sanitizeGrade(meta.gradeLevel),
    avatarId: sanitizeAvatar(meta.avatarId),
  };

  if (supabase) {
    const { error } = await supabase
      .from('student_profiles')
      .update({
        display_name: updatedProfile.displayName,
        grade_level: updatedProfile.gradeLevel,
        avatar_id: updatedProfile.avatarId,
      })
      .eq('id', profile.uid);

    if (error) {
      throw new Error(`Supabase profile meta update failed: ${error.message}`);
    }
    await syncLeaderboardEntry(updatedProfile);
    return;
  }

  const userPath = `users/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      displayName: updatedProfile.displayName,
      gradeLevel: updatedProfile.gradeLevel,
      avatarId: updatedProfile.avatarId,
      updatedAt: serverTimestamp(),
    });
    await syncLeaderboardEntry(updatedProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveCloudProgress(profile: StudentProfile): Promise<void> {
  if (profile.isGuest) return;

  if (supabase) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user || session.user.id !== profile.uid) return;

    const { error } = await supabase
      .from('student_profiles')
      .update({
        completed_levels: sanitizeLevels(profile.completedLevels),
        earned_badges: sanitizeBadges(profile.earnedBadges),
        total_xp: Math.min(20000, Math.max(0, Math.floor(profile.totalXp))),
        hints_used_count: Math.min(500, Math.max(0, Math.floor(profile.hintsUsedCount))),
        total_play_seconds: Math.min(1000000, Math.max(0, Math.floor(profile.totalPlaySeconds))),
        current_level_id: Math.min(20, Math.max(1, Math.floor(profile.currentLevelId))),
      })
      .eq('id', profile.uid);

    if (error) {
      throw new Error(`Supabase progress save failed: ${error.message}`);
    }
    await syncLeaderboardEntry(profile);
    return;
  }

  if (!auth.currentUser) return;
  const userPath = `users/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      completedLevels: sanitizeLevels(profile.completedLevels),
      earnedBadges: sanitizeBadges(profile.earnedBadges),
      totalXp: Math.min(20000, Math.max(0, Math.floor(profile.totalXp))),
      hintsUsedCount: Math.min(500, Math.max(0, Math.floor(profile.hintsUsedCount))),
      totalPlaySeconds: Math.min(1000000, Math.max(0, Math.floor(profile.totalPlaySeconds))),
      currentLevelId: Math.min(20, Math.max(1, Math.floor(profile.currentLevelId))),
      updatedAt: serverTimestamp(),
    });
    await syncLeaderboardEntry(profile);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveCloudSolution(
  uid: string,
  solution: LevelSolutionRecord,
): Promise<void> {
  const safeCode = (solution.code.trim() || '# boş').slice(0, 4000);
  const safeLines = Math.min(200, Math.max(1, Math.floor(solution.lineCount || 1)));
  const safeAttempts = Math.min(500, Math.max(1, Math.floor(solution.attempts || 1)));
  const safeStars = Math.min(3, Math.max(1, Math.floor(solution.stars || 1)));

  if (supabase) {
    const { error } = await supabase.from('level_solutions').upsert(
      {
        user_id: uid,
        level_id: solution.levelId,
        code: safeCode,
        line_count: safeLines,
        attempts: safeAttempts,
        used_hint: Boolean(solution.usedHint),
        stars: safeStars,
      },
      { onConflict: 'user_id,level_id' },
    );

    if (error) {
      throw new Error(`Supabase solution save failed: ${error.message}`);
    }
    return;
  }

  const solId = `level_${solution.levelId}`;
  const path = `users/${uid}/solutions/${solId}`;
  const solRef = doc(db, 'users', uid, 'solutions', solId);

  try {
    const existing = await getDoc(solRef);
    if (existing.exists()) {
      await updateDoc(solRef, {
        code: safeCode,
        lineCount: safeLines,
        attempts: safeAttempts,
        usedHint: Boolean(solution.usedHint),
        stars: safeStars,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(solRef, {
        ownerId: uid,
        levelId: solution.levelId,
        code: safeCode,
        lineCount: safeLines,
        attempts: safeAttempts,
        usedHint: Boolean(solution.usedHint),
        stars: safeStars,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
