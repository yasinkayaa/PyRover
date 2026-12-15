import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { isSupabaseSchemaMissingError, supabase } from '../supabase';
import {
  AvatarId,
  GradeLevel,
  LeaderboardEntry,
  LeaderboardSnapshot,
  StudentProfile,
} from '../types/game';

const VALID_GRADES: GradeLevel[] = ['9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf', 'Diğer'];
const VALID_AVATARS: AvatarId[] = ['rover', 'saturn', 'chip', 'compass', 'prism', 'rocket'];

function sanitizeName(name: string): string {
  const cleaned = name.trim().slice(0, 60);
  return cleaned.length > 0 ? cleaned : 'PyRover Öğrencisi';
}

function sanitizeGrade(grade: string): GradeLevel {
  return VALID_GRADES.includes(grade as GradeLevel) ? (grade as GradeLevel) : '10. Sınıf';
}

function sanitizeAvatar(avatar: string): AvatarId {
  return VALID_AVATARS.includes(avatar as AvatarId) ? (avatar as AvatarId) : 'rover';
}

function computeXpToNextRank(
  entries: LeaderboardEntry[],
  myRank: number,
  myUid: string | null,
  safeXp: number,
): number | null {
  if (myRank <= 1) return null;
  const myIdx = myUid ? entries.findIndex((e) => e.uid === myUid) : -1;
  const aheadEntry =
    myIdx > 0
      ? entries[myIdx - 1]
      : entries.filter((e) => e.totalXp > safeXp).slice(-1)[0];
  if (!aheadEntry) return null;
  return Math.max(1, aheadEntry.totalXp - safeXp + 1);
}

export async function syncLeaderboardEntry(profile: StudentProfile): Promise<void> {
  if (profile.isGuest) return;

  const displayName = sanitizeName(profile.displayName);
  const gradeLevel = sanitizeGrade(profile.gradeLevel);
  const avatarId = sanitizeAvatar(profile.avatarId);
  const totalXp = Math.min(20000, Math.max(0, Math.floor(profile.totalXp)));
  const completedCount = Math.min(20, Math.max(0, profile.completedLevels.length));
  const badgeCount = Math.min(15, Math.max(0, profile.earnedBadges.length));

  if (supabase) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user || session.user.id !== profile.uid) return;

    const { error } = await supabase.from('leaderboard').upsert(
      {
        user_id: profile.uid,
        display_name: displayName,
        grade_level: gradeLevel,
        avatar_id: avatarId,
        total_xp: totalXp,
        completed_count: completedCount,
        badge_count: badgeCount,
      },
      { onConflict: 'user_id' },
    );

    if (error) {
      if (isSupabaseSchemaMissingError(error)) return;
      throw new Error(`Supabase leaderboard sync failed: ${error.message}`);
    }
    return;
  }

  if (!auth.currentUser || auth.currentUser.uid !== profile.uid) {
    return;
  }

  const path = `leaderboard/${profile.uid}`;
  const ref = doc(db, 'leaderboard', profile.uid);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        displayName,
        gradeLevel,
        avatarId,
        totalXp,
        completedCount,
        badgeCount,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: profile.uid,
        displayName,
        gradeLevel,
        avatarId,
        totalXp,
        completedCount,
        badgeCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchLeaderboardSnapshot(
  myXp: number,
  myUid: string | null,
): Promise<LeaderboardSnapshot> {
  const safeXp = Math.min(20000, Math.max(0, Math.floor(myXp)));

  if (supabase) {
    const [topRes, totalRes, higherRes] = await Promise.all([
      supabase
        .from('leaderboard')
        .select(
          'user_id, display_name, grade_level, avatar_id, total_xp, completed_count, badge_count',
        )
        .gte('total_xp', 0)
        .order('total_xp', { ascending: false })
        .limit(50),
      supabase
        .from('leaderboard')
        .select('*', { count: 'exact', head: true })
        .gte('total_xp', 0),
      supabase
        .from('leaderboard')
        .select('*', { count: 'exact', head: true })
        .gt('total_xp', safeXp),
    ]);

    if (
      isSupabaseSchemaMissingError(topRes.error) ||
      isSupabaseSchemaMissingError(totalRes.error) ||
      isSupabaseSchemaMissingError(higherRes.error)
    ) {
      return {
        entries: [],
        totalPlayers: 0,
        myRank: 1,
        xpToNextRank: null,
      };
    }

    if (topRes.error) {
      throw new Error(`Supabase leaderboard fetch failed: ${topRes.error.message}`);
    }
    if (totalRes.error) {
      throw new Error(`Supabase leaderboard count failed: ${totalRes.error.message}`);
    }
    if (higherRes.error) {
      throw new Error(`Supabase leaderboard rank failed: ${higherRes.error.message}`);
    }

    const entries: LeaderboardEntry[] = (topRes.data ?? []).map((row) => ({
      uid: String(row.user_id),
      displayName: sanitizeName(String(row.display_name ?? 'Öğrenci')),
      gradeLevel: sanitizeGrade(String(row.grade_level ?? '10. Sınıf')),
      avatarId: sanitizeAvatar(String(row.avatar_id ?? 'rover')),
      totalXp: Math.min(20000, Math.max(0, Math.floor(Number(row.total_xp ?? 0)))),
      completedCount: Math.min(20, Math.max(0, Math.floor(Number(row.completed_count ?? 0)))),
      badgeCount: Math.min(15, Math.max(0, Math.floor(Number(row.badge_count ?? 0)))),
    }));

    const totalPlayers = totalRes.count ?? entries.length;
    const higherCount = higherRes.count ?? 0;
    const myRank = higherCount + 1;

    return {
      entries,
      totalPlayers,
      myRank,
      xpToNextRank: computeXpToNextRank(entries, myRank, myUid, safeXp),
    };
  }

  const colRef = collection(db, 'leaderboard');

  try {
    const topQuery = query(
      colRef,
      where('totalXp', '>=', 0),
      orderBy('totalXp', 'desc'),
      limit(50),
    );
    const totalQuery = query(colRef, where('totalXp', '>=', 0));
    const higherQuery = query(colRef, where('totalXp', '>', safeXp));

    const [topSnap, totalSnap, higherSnap] = await Promise.all([
      getDocs(topQuery),
      getCountFromServer(totalQuery),
      getCountFromServer(higherQuery),
    ]);

    const entries: LeaderboardEntry[] = [];
    topSnap.forEach((docSnap) => {
      const d = docSnap.data();
      entries.push({
        uid: String(d.uid ?? docSnap.id),
        displayName: sanitizeName(String(d.displayName ?? 'Öğrenci')),
        gradeLevel: sanitizeGrade(String(d.gradeLevel ?? '10. Sınıf')),
        avatarId: sanitizeAvatar(String(d.avatarId ?? 'rover')),
        totalXp: Math.min(20000, Math.max(0, Math.floor(Number(d.totalXp ?? 0)))),
        completedCount: Math.min(20, Math.max(0, Math.floor(Number(d.completedCount ?? 0)))),
        badgeCount: Math.min(15, Math.max(0, Math.floor(Number(d.badgeCount ?? 0)))),
      });
    });

    const totalPlayers = totalSnap.data().count;
    const higherCount = higherSnap.data().count;
    const myRank = higherCount + 1;

    return {
      entries,
      totalPlayers,
      myRank,
      xpToNextRank: computeXpToNextRank(entries, myRank, myUid, safeXp),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'leaderboard');
  }
}
