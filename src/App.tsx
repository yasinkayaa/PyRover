import { useCallback, useEffect, useRef, useState } from 'react';
import { isSupabaseSchemaMissingError } from './supabase';
import { LEVEL_MAP, LEVELS } from './data/levels';
import {
  createInitialRoverState,
  evaluateLevelOutcome,
  executePythonCode,
} from './engine/pythonInterpreter';
import { soundEngine } from './engine/sound';
import {
  computeBadgeXpBonus,
  evaluateUnlockedBadges,
  handleAuthRedirectCallback,
  isSupabaseAuthMode,
  loadGuestProfile,
  loadOrCreateCloudProfile,
  resendConfirmationEmail,
  saveCloudProgress,
  saveCloudSolution,
  saveGuestProfile,
  sendPasswordResetEmail,
  signInWithEmail,
  signInWithGoogle,
  signOutAccount,
  signUpWithEmail,
  subscribeAuthChanges,
  updateAccountPassword,
  updateCloudProfileMeta,
  verifyEmailOtp,
  verifyPasswordResetOtp,
} from './services/profileService';
import {
  AvatarId,
  ExecutionResult,
  ExecutionStep,
  GradeLevel,
  RoverWorldState,
  StudentProfile,
} from './types/game';
import { RoverViewport3D } from './scene/RoverViewport3D';
import { CodeEditorPanel, ConsoleEntry } from './components/CodeEditorPanel';
import { LevelMapView } from './components/LevelMapView';
import { LeaderboardView } from './components/LeaderboardView';
import { BadgesView } from './components/BadgesView';
import { ProfileView } from './components/ProfileView';
import { LevelSuccessOverlay } from './components/LevelSuccessOverlay';
import { AppView, TopNav } from './components/TopNav';
import { ErrorBoundary } from './components/ErrorBoundary';

function PyRoverApp() {
  const [activeView, setActiveView] = useState<AppView>('play');
  const [profile, setProfile] = useState<StudentProfile>(() => loadGuestProfile());
  const [authLoading, setAuthLoading] = useState(false);
  const [authBannerError, setAuthBannerError] = useState<string | null>(null);
  const [authBannerSuccess, setAuthBannerSuccess] = useState<string | null>(null);
  const [isPasswordRecoveryMode, setIsPasswordRecoveryMode] = useState(false);

  const [activeLevelId, setActiveLevelId] = useState<number>(() => {
    const guest = loadGuestProfile();
    return Math.min(LEVELS.length, Math.max(1, guest.currentLevelId));
  });

  const level = LEVEL_MAP[activeLevelId] ?? LEVELS[0];

  // Code drafts per level
  const [codeByLevel, setCodeByLevel] = useState<Record<number, string>>(() => {
    const initial: Record<number, string> = {};
    const guest = loadGuestProfile();
    LEVELS.forEach((l) => {
      initial[l.id] = guest.solutions[l.id]?.code ?? l.starterCode;
    });
    return initial;
  });

  const currentCode = codeByLevel[level.id] ?? level.starterCode;

  // Editor & simulation states
  const [editorTab, setEditorTab] = useState<'code' | 'briefing' | 'hints'>('code');
  const [roverState, setRoverState] = useState<RoverWorldState>(() => createInitialRoverState(level));
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [actionTick, setActionTick] = useState(0);
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 2>(1);
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [pendingInputPrompt, setPendingInputPrompt] = useState<string | null>(null);
  const [collectedInputs, setCollectedInputs] = useState<string[]>([]);
  const [revealedHintsByLevel, setRevealedHintsByLevel] = useState<Record<number, number>>({});
  const [attemptsByLevel, setAttemptsByLevel] = useState<Record<number, number>>({});

  // Step-by-step execution state
  const [stepQueue, setStepQueue] = useState<ExecutionStep[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [lastExecResult, setLastExecResult] = useState<ExecutionResult | null>(null);

  // Success modal state
  const [successModal, setSuccessModal] = useState<{
    stars: 1 | 2 | 3;
    xpGained: number;
    newBadges: string[];
    lineCount: number;
  } | null>(null);

  const playbackTimerRef = useRef<number | null>(null);
  const consoleIdRef = useRef(1);
  const sessionStartRef = useRef<number>(Date.now());
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const stopPlayback = useCallback(() => {
    if (playbackTimerRef.current !== null) {
      window.clearTimeout(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    setIsRunning(false);
  }, []);

  const appendConsole = useCallback((text: string, kind: ConsoleEntry['kind']) => {
    const id = consoleIdRef.current++;
    setConsoleEntries((prev) => [...prev, { id, text, kind }]);
  }, []);

  // Handle email verification / password recovery redirect links cleanly on load
  useEffect(() => {
    handleAuthRedirectCallback()
      .then((outcome) => {
        if (outcome.errorMessage) {
          setAuthBannerError(outcome.errorMessage);
          setActiveView('profile');
        } else if (outcome.isPasswordRecovery) {
          setIsPasswordRecoveryMode(true);
          setActiveView('profile');
        } else if (outcome.verified) {
          setAuthBannerSuccess(
            'E-posta adresin doğrulandı! PyRover Akademi bulut hesabın aktif, ilerlemen artık otomatik kaydediliyor.',
          );
        }
      })
      .catch(() => {});
  }, []);

  // Auth listener with proper readiness gate
  useEffect(() => {
    const unsubscribe = subscribeAuthChanges(
      async (user) => {
        if (!user) {
          const guest = loadGuestProfile();
          setProfile(guest);
          return;
        }
        setAuthLoading(true);
        setAuthBannerError(null);
        try {
          const cloud = await loadOrCreateCloudProfile(user, profileRef.current);
          setProfile(cloud);
          setActiveLevelId(cloud.currentLevelId);
          setCodeByLevel((prev) => {
            const merged = { ...prev };
            Object.values(cloud.solutions).forEach((sol) => {
              merged[sol.levelId] = sol.code;
            });
            return merged;
          });
        } catch (err) {
          if (isSupabaseSchemaMissingError(err)) {
            setAuthBannerError(
              'Supabase tabloları henüz oluşturulmamış. Supabase SQL Editor bölümünde supabase/schema.sql dosyasını çalıştırıp sayfayı yenile.',
            );
          } else {
            const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
            setAuthBannerError(
              `Bulut profili yüklenemedi${detail}. Supabase SQL Editor'de supabase/schema.sql dosyasını çalıştırıp sayfayı yenilemeyi dene.`,
            );
          }
        } finally {
          setAuthLoading(false);
        }
      },
      () => {
        setIsPasswordRecoveryMode(true);
        setActiveView('profile');
      },
    );
    return unsubscribe;
  }, []);

  // Reset world cleanly when level changes
  const resetWorldState = useCallback(
    (targetLevel = level) => {
      stopPlayback();
      setRoverState(createInitialRoverState(targetLevel));
      setActiveLine(null);
      setErrorLine(null);
      setConsoleEntries([]);
      setVariables({});
      setPendingInputPrompt(null);
      setCollectedInputs([]);
      setStepQueue([]);
      setStepIndex(0);
      setLastExecResult(null);
      setSuccessModal(null);
    },
    [level, stopPlayback],
  );

  const selectLevel = useCallback(
    (nextLevelId: number) => {
      const target = LEVEL_MAP[nextLevelId] ?? LEVELS[0];
      setActiveLevelId(target.id);
      setActiveView('play');
      setEditorTab('code');
      resetWorldState(target);

      setProfile((prev) => {
        const updated: StudentProfile = { ...prev, currentLevelId: target.id };
        if (updated.isGuest) saveGuestProfile(updated);
        else saveCloudProgress(updated).catch(() => {});
        return updated;
      });
    },
    [resetWorldState],
  );

  const applyStepVisuals = useCallback(
    (step: ExecutionStep) => {
      setRoverState(step.rover);
      setActiveLine(step.line);
      setVariables(step.variables);
      setActiveAction(step.action);
      setActionTick((t) => t + 1);

      if (step.consoleLine) {
        appendConsole(step.consoleLine, step.consoleKind ?? 'stdout');
      }

      switch (step.action) {
        case 'move':
          soundEngine.playMove();
          break;
        case 'turn_left':
        case 'turn_right':
          soundEngine.playTurn();
          break;
        case 'collect':
          soundEngine.playCollect();
          break;
        case 'print':
          soundEngine.playPrint();
          break;
        case 'open_gate':
          soundEngine.playGateOpen();
          break;
        case 'bump':
          soundEngine.playBump();
          break;
        default:
          break;
      }
    },
    [appendConsole],
  );

  const finalizeRun = useCallback(
    (execResult: ExecutionResult, runAttemptCount: number) => {
      setIsRunning(false);
      setActiveLine(null);

      if (execResult.status === 'error') {
        setErrorLine(execResult.errorLine ?? null);
        if (execResult.errorMessage) {
          appendConsole(execResult.errorMessage, 'error');
        }
        soundEngine.playBump();
        return;
      }

      const usedHint = (revealedHintsByLevel[level.id] ?? 0) > 0;
      const evaluation = evaluateLevelOutcome(level, execResult, usedHint);

      if (!evaluation.passed) {
        evaluation.reasons.forEach((reason) => appendConsole(reason, 'error'));
        return;
      }

      // Level passed!
      soundEngine.playSuccess();
      appendConsole(`Seviye ${level.id} başarıyla tamamlandı!`, 'success');

      const elapsedSec = Math.max(10, Math.round((Date.now() - sessionStartRef.current) / 1000));
      sessionStartRef.current = Date.now();

      const prev = profileRef.current;
      const alreadyDone = prev.completedLevels.includes(level.id);
      const nextCompleted = alreadyDone
        ? prev.completedLevels
        : [...prev.completedLevels, level.id].sort((a, b) => a - b);

      const newBadges = evaluateUnlockedBadges(nextCompleted, prev.earnedBadges, {
        level,
        usedHint,
        lineCount: execResult.nonEmptyLines,
        attempts: runAttemptCount,
      });

      const levelXp = alreadyDone ? 0 : level.xpReward;
      const badgeXp = computeBadgeXpBonus(newBadges);
      const xpGained = levelXp + badgeXp;

      const nextSolution = {
        levelId: level.id,
        code: currentCode,
        lineCount: Math.max(1, execResult.nonEmptyLines),
        attempts: runAttemptCount,
        usedHint,
        stars: Math.max(prev.solutions[level.id]?.stars ?? 0, evaluation.stars),
        updatedAtIso: new Date().toISOString(),
      };

      const nextProfile: StudentProfile = {
        ...prev,
        completedLevels: nextCompleted,
        earnedBadges: [...prev.earnedBadges, ...newBadges],
        totalXp: Math.min(20000, prev.totalXp + xpGained),
        totalPlaySeconds: Math.min(1000000, prev.totalPlaySeconds + elapsedSec),
        currentLevelId: Math.min(LEVELS.length, Math.max(prev.currentLevelId, level.id)),
        solutions: {
          ...prev.solutions,
          [level.id]: nextSolution,
        },
      };

      setProfile(nextProfile);
      if (nextProfile.isGuest) {
        saveGuestProfile(nextProfile);
      } else {
        saveCloudProgress(nextProfile).catch(() => {});
        saveCloudSolution(nextProfile.uid, nextSolution).catch(() => {});
      }

      setSuccessModal({
        stars: evaluation.stars,
        xpGained: xpGained > 0 ? xpGained : 25,
        newBadges,
        lineCount: execResult.nonEmptyLines,
      });
    },
    [appendConsole, currentCode, level, revealedHintsByLevel],
  );

  const executeAndPlay = useCallback(
    (inputs: string[], autoPlay: boolean, attemptNum: number) => {
      stopPlayback();
      setRoverState(createInitialRoverState(level));
      setConsoleEntries([]);
      setVariables({});
      setErrorLine(null);
      setActiveLine(null);
      setSuccessModal(null);

      const result = executePythonCode(currentCode, level, inputs);
      setLastExecResult(result);

      if (result.status === 'needs_input') {
        // Show any console output produced before the input() line
        result.steps.forEach((st) => {
          if (st.consoleLine) appendConsole(st.consoleLine, st.consoleKind ?? 'stdout');
        });
        setRoverState(result.finalState);
        setActiveLine(result.inputLine ?? null);
        setPendingInputPrompt(result.inputPrompt ?? 'Değer gir: ');
        return;
      }

      setPendingInputPrompt(null);

      if (result.steps.length === 0) {
        finalizeRun(result, attemptNum);
        return;
      }

      if (!autoPlay) {
        setStepQueue(result.steps);
        setStepIndex(1);
        applyStepVisuals(result.steps[0]);
        if (result.steps.length === 1) {
          finalizeRun(result, attemptNum);
        }
        return;
      }

      // Play animated trace smoothly
      setIsRunning(true);
      let idx = 0;
      const playNext = () => {
        if (idx >= result.steps.length) {
          playbackTimerRef.current = null;
          finalizeRun(result, attemptNum);
          return;
        }
        const st = result.steps[idx];
        applyStepVisuals(st);
        idx += 1;
        const baseDelay =
          st.action === 'step'
            ? 140
            : st.action === 'print' || st.action === 'input'
              ? 260
              : 380;
        playbackTimerRef.current = window.setTimeout(
          playNext,
          Math.round(baseDelay / playbackSpeed),
        );
      };
      playNext();
    },
    [appendConsole, applyStepVisuals, currentCode, finalizeRun, level, playbackSpeed, stopPlayback],
  );

  const handleRun = () => {
    const nextAttempt = (attemptsByLevel[level.id] ?? 0) + 1;
    setAttemptsByLevel((prev) => ({ ...prev, [level.id]: nextAttempt }));
    setCollectedInputs([]);
    setStepQueue([]);
    setStepIndex(0);
    executeAndPlay([], true, nextAttempt);
  };

  const handleStep = () => {
    if (stepQueue.length > 0 && stepIndex < stepQueue.length) {
      const nextStep = stepQueue[stepIndex];
      applyStepVisuals(nextStep);
      const nextIdx = stepIndex + 1;
      setStepIndex(nextIdx);
      if (nextIdx >= stepQueue.length && lastExecResult) {
        finalizeRun(lastExecResult, attemptsByLevel[level.id] ?? 1);
      }
      return;
    }

    const nextAttempt = (attemptsByLevel[level.id] ?? 0) + 1;
    setAttemptsByLevel((prev) => ({ ...prev, [level.id]: nextAttempt }));
    setCollectedInputs([]);
    executeAndPlay([], false, nextAttempt);
  };

  const handleSubmitInput = (val: string) => {
    const updatedInputs = [...collectedInputs, val];
    setCollectedInputs(updatedInputs);
    setPendingInputPrompt(null);
    executeAndPlay(updatedInputs, true, attemptsByLevel[level.id] ?? 1);
  };

  const handleRevealHint = () => {
    const current = revealedHintsByLevel[level.id] ?? 0;
    if (current >= level.hints.length) return;
    setRevealedHintsByLevel((prev) => ({ ...prev, [level.id]: current + 1 }));
    setProfile((prev) => {
      const updated: StudentProfile = {
        ...prev,
        hintsUsedCount: Math.min(500, prev.hintsUsedCount + 1),
      };
      if (updated.isGuest) saveGuestProfile(updated);
      else saveCloudProgress(updated).catch(() => {});
      return updated;
    });
  };

  const handleSignInAction = async () => {
    if (isSupabaseAuthMode) {
      setActiveView('profile');
      return;
    }
    setAuthLoading(true);
    setAuthBannerError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // User dismissed the sign-in popup; remain quietly in guest mode
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthBannerError(
          'Tarayıcı açılır pencereyi engelledi. Google ile giriş yapmak için bu sitede açılır pencerelere izin ver.',
        );
        return;
      }
      setAuthBannerError('Giriş yapılamadı. Lütfen tekrar dene veya misafir olarak devam et.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setProfile(loadGuestProfile());
  };

  const handleSaveProfileMeta = async (meta: {
    displayName: string;
    gradeLevel: GradeLevel;
    avatarId: AvatarId;
  }) => {
    const nextProfile: StudentProfile = {
      ...profile,
      displayName: meta.displayName,
      gradeLevel: meta.gradeLevel,
      avatarId: meta.avatarId,
    };
    setProfile(nextProfile);
    if (nextProfile.isGuest) {
      saveGuestProfile(nextProfile);
    } else {
      await updateCloudProfileMeta(nextProfile, meta);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F4F6F9] overflow-hidden">
      <TopNav
        activeView={activeView}
        onNavigate={setActiveView}
        profile={profile}
        authLoading={authLoading}
        onSignIn={handleSignInAction}
      />

      {authBannerSuccess && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2 flex items-center justify-between text-xs text-emerald-900 shrink-0">
          <span>{authBannerSuccess}</span>
          <button
            type="button"
            onClick={() => setAuthBannerSuccess(null)}
            className="font-medium underline ml-4 cursor-pointer"
          >
            Kapat
          </button>
        </div>
      )}

      {authBannerError && (
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 flex items-center justify-between text-xs text-amber-900 shrink-0">
          <span>{authBannerError}</span>
          <button
            type="button"
            onClick={() => setAuthBannerError(null)}
            className="font-medium underline ml-4 cursor-pointer"
          >
            Kapat
          </button>
        </div>
      )}

      {activeView === 'play' && (
        <main className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Stage: Interactive 3D Three.js Robotics Environment (~58%) */}
          <div className="w-full lg:w-[58%] h-[42vh] lg:h-full shrink-0">
            <RoverViewport3D
              level={level}
              roverState={roverState}
              activeAction={activeAction}
              actionTick={actionTick}
              playbackSpeed={playbackSpeed}
              onPlaybackSpeedChange={setPlaybackSpeed}
            />
          </div>

          {/* Right Studio: Mission, Python Editor, Live Console, Briefing & Hints (~42%) */}
          <div className="w-full lg:w-[42%] flex-1 lg:h-full min-h-0">
            <CodeEditorPanel
              level={level}
              code={currentCode}
              onCodeChange={(nextCode) => {
                setCodeByLevel((prev) => ({ ...prev, [level.id]: nextCode }));
                if (errorLine !== null) setErrorLine(null);
              }}
              activeLine={activeLine}
              errorLine={errorLine}
              isRunning={isRunning}
              consoleEntries={consoleEntries}
              variables={variables}
              pendingInputPrompt={pendingInputPrompt}
              onSubmitInput={handleSubmitInput}
              onRun={handleRun}
              onStep={handleStep}
              onResetWorld={() => resetWorldState(level)}
              onResetCode={() => {
                setCodeByLevel((prev) => ({ ...prev, [level.id]: level.starterCode }));
                resetWorldState(level);
              }}
              revealedHints={revealedHintsByLevel[level.id] ?? 0}
              onRevealHint={handleRevealHint}
              activeTab={editorTab}
              onTabChange={setEditorTab}
            />
          </div>
        </main>
      )}

      {activeView === 'map' && (
        <LevelMapView
          profile={profile}
          activeLevelId={activeLevelId}
          onSelectLevel={selectLevel}
        />
      )}

      {activeView === 'leaderboard' && (
        <LeaderboardView
          profile={profile}
          authLoading={authLoading}
          onSignIn={handleSignInAction}
        />
      )}

      {activeView === 'badges' && <BadgesView profile={profile} />}

      {activeView === 'profile' && (
        <ProfileView
          profile={profile}
          authLoading={authLoading}
          isSupabaseMode={isSupabaseAuthMode}
          isPasswordRecoveryMode={isPasswordRecoveryMode}
          onSignIn={handleSignInAction}
          onEmailSignIn={signInWithEmail}
          onEmailSignUp={signUpWithEmail}
          onVerifyEmailCode={verifyEmailOtp}
          onResendConfirmation={resendConfirmationEmail}
          onSendPasswordReset={sendPasswordResetEmail}
          onVerifyResetCode={async (email, code) => {
            await verifyPasswordResetOtp(email, code);
            setIsPasswordRecoveryMode(true);
          }}
          onUpdatePassword={async (nextPwd) => {
            await updateAccountPassword(nextPwd);
            setIsPasswordRecoveryMode(false);
          }}
          onCancelPasswordRecovery={() => setIsPasswordRecoveryMode(false)}
          onSignOut={handleSignOut}
          onSaveProfileMeta={handleSaveProfileMeta}
          onOpenLevel={selectLevel}
        />
      )}

      {successModal && (
        <LevelSuccessOverlay
          level={level}
          stars={successModal.stars}
          xpGained={successModal.xpGained}
          newBadges={successModal.newBadges}
          lineCount={successModal.lineCount}
          hasNextLevel={level.id < LEVELS.length}
          onReplay={() => resetWorldState(level)}
          onNextLevel={() => selectLevel(level.id + 1)}
          onViewBadges={() => {
            setSuccessModal(null);
            setActiveView('badges');
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PyRoverApp />
    </ErrorBoundary>
  );
}
