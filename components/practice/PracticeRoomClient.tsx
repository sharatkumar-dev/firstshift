"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Keyboard,
  Loader2,
  LogOut,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { CachedAudioPlayer } from "@/lib/client/audio-player";
import {
  isVoiceRecordingSupported,
  VoiceRecorder,
} from "@/lib/client/audio-recorder";
import {
  recordActiveSessionId,
  removeActiveSessionId,
} from "@/lib/client/storage";
import { usePreferences } from "@/components/shared/PreferencesProvider";
import { LIMITS } from "@/lib/shared/constants";
import type {
  Assessment,
  PracticePhase,
  Scenario,
  Turn,
} from "@/lib/shared/types";

function makeId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function PracticeRoomClient({ scenario }: { scenario: Scenario }) {
  const router = useRouter();
  const {
    hydrated,
    preferences,
    acceptVoiceNotice,
    addCompletedAttempt,
  } = usePreferences();

  const lang = preferences.coachingLanguage;
  const isKn = lang === "kn-IN";

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionInitError, setSessionInitError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [learnerTurns, setLearnerTurns] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [phase, setPhase] = useState<PracticePhase>("initializing");
  const [textMode, setTextMode] = useState(false);
  const [draft, setDraft] = useState("");
  const [draftSource, setDraftSource] = useState<"voice" | "text">("text");
  const [pendingIdempotencyId, setPendingIdempotencyId] = useState<string | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showVoiceNotice, setShowVoiceNotice] = useState(false);
  const [showTranscript, setShowTranscript] = useState(true);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);

  const recorderRef = useRef<VoiceRecorder | null>(null);
  const playerRef = useRef<CachedAudioPlayer | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const startedRef = useRef(false);
  const sessionIdRef = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  sessionIdRef.current = sessionId;

  const isAnyDialogOpen = showVoiceNotice || confirmAbandon;

  // Accessible dialog management: Escape to close, Tab focus trap, restore trigger focus
  useEffect(() => {
    if (!isAnyDialogOpen) return;
    lastFocusedRef.current = document.activeElement as HTMLElement | null;

    const container = dialogRef.current;
    const focusables = () =>
      Array.from(
        container?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) ?? []
      );

    const firstList = focusables();
    firstList[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setShowVoiceNotice(false);
        setConfirmAbandon(false);
        return;
      }
      if (e.key === "Tab") {
        const items = focusables();
        if (items.length === 0) return;
        const first = items[0]!;
        const last = items[items.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      lastFocusedRef.current?.focus();
    };
  }, [isAnyDialogOpen]);

  useEffect(() => {
    setVoiceSupported(isVoiceRecordingSupported());
    playerRef.current = new CachedAudioPlayer();
    recorderRef.current = new VoiceRecorder();
    return () => {
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
      recorderRef.current?.cancel();
      playerRef.current?.dispose();
    };
  }, []);

  const initSession = useCallback(() => {
    setSessionInitError(null);
    setErrorMessage(null);
    setPhase("initializing");
    const creationId = makeId();

    fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scenarioId: scenario.id,
        coachingLanguage: preferences.coachingLanguage,
        creationId,
      }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data?.error?.message || "Could not start the practice session."
          );
        }
        return data;
      })
      .then(
        (data: {
          sessionId: string;
          revision: number;
          learnerTurns: number;
          turns: Turn[];
        }) => {
          setSessionId(data.sessionId);
          recordActiveSessionId(data.sessionId);
          setRevision(data.revision);
          setLearnerTurns(data.learnerTurns);
          setTurns(data.turns);
          setPhase("ready");
        }
      )
      .catch((err: unknown) => {
        const msg =
          err instanceof Error
            ? err.message
            : "Could not start the practice session.";
        setSessionInitError(msg);
        setErrorMessage(msg);
        setPhase("recoverable_error");
      });
  }, [scenario.id, preferences.coachingLanguage]);

  // Initialize anonymous session once preferences hydrate
  useEffect(() => {
    if (!hydrated || startedRef.current) return;
    startedRef.current = true;
    initSession();
  }, [hydrated, initSession]);

  const stopAudio = useCallback(() => {
    playerRef.current?.stop();
    setIsPlayingAudio(false);
  }, []);

  const playTurnAudio = useCallback(
    async (turnId: string) => {
      const sid = sessionIdRef.current;
      const player = playerRef.current;
      if (!sid || !player) return;

      setAudioNotice(null);
      const cachedUrl = player.getCachedUrl(turnId);
      if (cachedUrl) {
        setIsPlayingAudio(true);
        const started = await player.playUrl(turnId, cachedUrl, {
          onEnded: () => setIsPlayingAudio(false),
          onError: () => {
            setIsPlayingAudio(false);
            setAudioNotice("Audio could not play. Text remains readable above.");
          },
        });
        if (!started) {
          setIsPlayingAudio(false);
          setAudioNotice("Tap Replay audio to listen.");
        }
        return;
      }

      setIsAudioLoading(true);
      try {
        const res = await fetch(`/api/sessions/${encodeURIComponent(sid)}/speech`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target: "turn", turnId }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(
            body?.error?.message || "Audio unavailable. Text remains visible."
          );
        }
        const blob = await res.blob();
        const url = player.setCachedBlob(turnId, blob);
        setIsAudioLoading(false);
        setIsPlayingAudio(true);
        const started = await player.playUrl(turnId, url, {
          onEnded: () => setIsPlayingAudio(false),
          onError: () => {
            setIsPlayingAudio(false);
            setAudioNotice("Audio could not play. Text remains readable above.");
          },
        });
        if (!started) {
          setIsPlayingAudio(false);
          setAudioNotice("Audio ready—tap Replay audio to play.");
        }
      } catch (err) {
        setIsAudioLoading(false);
        setIsPlayingAudio(false);
        setAudioNotice(
          err instanceof Error
            ? err.message
            : "Audio unavailable. Text remains visible."
        );
      }
    },
    []
  );

  const transcribeBlob = useCallback(
    async (blob: Blob, extension: string, durationSeconds: number) => {
      const sid = sessionIdRef.current;
      if (!sid) return;
      setPhase("transcribing");
      setErrorMessage(null);
      try {
        const form = new FormData();
        form.append("file", blob, `reply.${extension}`);
        form.append("durationSeconds", String(durationSeconds));
        const res = await fetch(
          `/api/sessions/${encodeURIComponent(sid)}/transcribe`,
          {
            method: "POST",
            body: form,
          }
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data?.error?.message ||
              "Could not transcribe audio. Please try again or type your reply."
          );
        }
        setDraft(data.transcript || "");
        setDraftSource("voice");
        setPendingIdempotencyId(makeId());
        setPhase("review");
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Could not process audio right now."
        );
        setPhase("recoverable_error");
      }
    },
    []
  );

  const beginRecording = useCallback(async () => {
    if (!preferences.voiceNoticeAccepted) {
      setShowVoiceNotice(true);
      return;
    }

    stopAudio();
    setErrorMessage(null);
    setRecordingSeconds(0);

    try {
      await recorderRef.current?.start((autoResult) => {
        if (recTimerRef.current) {
          window.clearInterval(recTimerRef.current);
          recTimerRef.current = null;
        }
        void transcribeBlob(
          autoResult.blob,
          autoResult.extension,
          autoResult.durationSeconds
        );
      });
      setPhase("recording");
      recTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) =>
          Math.min(LIMITS.MAX_RECORDING_SECONDS, s + 1)
        );
      }, 1000);
    } catch {
      setPhase("mic_denied");
    }
  }, [preferences.voiceNoticeAccepted, stopAudio, transcribeBlob]);

  const stopRecording = useCallback(async () => {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    const result = await recorderRef.current?.stop();
    if (!result) {
      setErrorMessage("No audio captured. Please try again or type your reply.");
      setPhase("ready");
      return;
    }
    await transcribeBlob(result.blob, result.extension, result.durationSeconds);
  }, [transcribeBlob]);

  const cancelRecording = useCallback(() => {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    recorderRef.current?.cancel();
    setRecordingSeconds(0);
    setPhase("ready");
  }, []);

  const submitDraft = useCallback(async () => {
    const sid = sessionIdRef.current;
    if (!sid) {
      setErrorMessage("Your practice session is not active yet. Please retry starting the session.");
      return;
    }
    const trimmed = draft.trim();
    if (!trimmed) {
      setErrorMessage("Please enter a short reply before sending.");
      return;
    }

    stopAudio();
    setErrorMessage(null);
    const idempotencyId = pendingIdempotencyId || makeId();
    setPendingIdempotencyId(idempotencyId);
    setPhase("thinking");

    try {
      const res = await fetch(`/api/sessions/${encodeURIComponent(sid)}/turns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyId,
          expectedRevision: revision,
          text: trimmed,
          inputType: draftSource,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data?.error?.message || "Could not send your reply. Please try again."
        );
      }

      setTurns((prev) => [...prev, data.learnerTurn, data.characterTurn]);
      setRevision(data.revision);
      setLearnerTurns(data.learnerTurns);
      setDraft("");
      setPendingIdempotencyId(null);

      if (data.reachedTurnCap) {
        setPhase("ready_to_evaluate");
      } else {
        setPhase("ready");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not reach the server. Your draft is saved—please retry."
      );
      setPhase("recoverable_error");
    }
  }, [draft, draftSource, pendingIdempotencyId, revision, stopAudio]);

  const finishAndEvaluate = useCallback(async () => {
    const sid = sessionIdRef.current;
    if (!sid || learnerTurns < LIMITS.MIN_TURNS_TO_EVALUATE) return;

    stopAudio();
    setErrorMessage(null);
    setPhase("evaluating");

    try {
      const res = await fetch(
        `/api/sessions/${encodeURIComponent(sid)}/evaluate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idempotencyId: makeId(),
            expectedRevision: revision,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data?.assessment) {
        throw new Error(
          data?.error?.message ||
            "Evaluation could not be completed right now. Please try again."
        );
      }
      const assessment = data.assessment as Assessment;
      addCompletedAttempt(assessment);
      removeActiveSessionId(sid);
      setPhase("completed");
      router.push(`/reports/${encodeURIComponent(assessment.attemptId)}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Evaluation unavailable right now. Please try finishing again."
      );
      setPhase("ready_to_evaluate");
    }
  }, [addCompletedAttempt, learnerTurns, revision, router, stopAudio]);

  const abandonSession = useCallback(async () => {
    stopAudio();
    recorderRef.current?.cancel();
    const sid = sessionIdRef.current;
    if (sid) {
      await fetch(`/api/sessions/${encodeURIComponent(sid)}`, {
        method: "DELETE",
      }).catch(() => {});
      removeActiveSessionId(sid);
    }
    router.push("/scenarios");
  }, [router, stopAudio]);

  const latestCharacterTurn =
    [...turns].reverse().find((t) => t.speaker === "character") ?? null;

  const isBusy =
    phase === "initializing" ||
    phase === "transcribing" ||
    phase === "thinking" ||
    phase === "evaluating";

  const canFinish =
    learnerTurns >= LIMITS.MIN_TURNS_TO_EVALUATE &&
    !isBusy &&
    phase !== "recording";

  const formattedTime = `00:${String(recordingSeconds).padStart(2, "0")}`;

  return (
    <div className="min-h-dvh flex flex-col bg-surface">
      {/* Compact Top Bar */}
      <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={`/scenarios/${scenario.id}`}
              className="inline-flex items-center gap-1 min-h-[44px] px-1.5 -ml-1.5 rounded-lg text-sm font-semibold text-on-surface-variant hover:text-on-surface shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Back to Briefing"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Briefing</span>
            </Link>
            <div className="h-5 w-px bg-outline-variant hidden sm:block" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-on-surface truncate">
                {scenario.title.en}
              </p>
              <p className="text-[11px] text-on-surface-variant truncate">
                Turn-based role-play · {scenario.characterName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              aria-label={`Reply ${Math.min(learnerTurns + 1, LIMITS.MAX_LEARNER_TURNS)} of ${LIMITS.MAX_LEARNER_TURNS}`}
              className="px-2.5 py-1 rounded-lg bg-primary-container text-primary text-xs font-semibold tabular-nums"
            >
              Reply {Math.min(learnerTurns + 1, LIMITS.MAX_LEARNER_TURNS)} of{" "}
              {LIMITS.MAX_LEARNER_TURNS}
            </span>

            <button
              type="button"
              onClick={() => setConfirmAbandon(true)}
              aria-label="Leave practice without saving score"
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-outline-variant text-on-surface-variant hover:text-error hover:border-error transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={!canFinish}
              onClick={() => void finishAndEvaluate()}
              className="inline-flex items-center justify-center min-h-[44px] md:min-h-[40px] px-3.5 rounded-lg bg-secondary text-on-secondary text-xs font-semibold hover:bg-primary disabled:opacity-45 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Finish Practice
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Stage */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Character Card */}
          <section className="card-studio p-5 md:p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="relative w-14 h-14 md:w-16 md:h-16 rounded-full overflow-hidden border border-outline-variant shrink-0 bg-surface-container-low">
                  <Image
                    src={scenario.avatarImage}
                    alt={`${scenario.characterName}, ${scenario.characterRole.en}`}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-on-surface">
                    {scenario.characterName}
                  </h1>
                  <p className="text-xs text-on-surface-variant">
                    {scenario.characterRole.en} · {scenario.setting.en}
                  </p>
                </div>
              </div>

              <span
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-surface-container-low border border-outline-variant text-on-surface-variant"
              >
                {phase === "initializing"
                  ? "Starting..."
                  : sessionInitError
                    ? "Session unavailable"
                    : phase === "recording"
                      ? "Recording"
                      : phase === "transcribing"
                        ? "Transcribing"
                        : phase === "thinking"
                          ? "Thinking..."
                          : phase === "evaluating"
                            ? "Evaluating..."
                            : phase === "ready_to_evaluate"
                              ? "Ready for coaching"
                              : phase === "recoverable_error"
                                ? "Needs retry"
                                : "Your turn"}
              </span>
            </div>

            {/* Latest Character Line */}
            {latestCharacterTurn ? (
              <div className="rounded-2xl bg-primary-container/70 border border-outline-variant p-4 md:p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">
                    {scenario.characterName}&apos;s latest message
                  </span>
                  <div className="flex items-center gap-2">
                    {isPlayingAudio ? (
                      <button
                        type="button"
                        onClick={stopAudio}
                        className="inline-flex items-center gap-1.5 min-h-[44px] md:min-h-[36px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        Stop audio
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isAudioLoading || phase === "recording"}
                        onClick={() => void playTurnAudio(latestCharacterTurn.id)}
                        className="inline-flex items-center gap-1.5 min-h-[44px] md:min-h-[36px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {isAudioLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                        )}
                        {isAudioLoading ? "Loading audio..." : "Replay audio"}
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-base md:text-lg leading-relaxed text-on-surface font-medium">
                  &ldquo;{latestCharacterTurn.text}&rdquo;
                </p>

                {audioNotice && (
                  <p className="text-xs text-warning font-medium">{audioNotice}</p>
                )}
              </div>
            ) : sessionInitError ? (
              <div
                role="alert"
                className="rounded-2xl bg-error-container border border-error/40 p-5 flex flex-col gap-3 text-on-error-container"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-error" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold">Could not start this practice session</p>
                    <p className="text-xs mt-1 leading-relaxed">{sessionInitError}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={initSession}
                    className="min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold"
                  >
                    Retry Start
                  </button>
                  <Link
                    href="/scenarios"
                    className="inline-flex items-center min-h-[40px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface"
                  >
                    Back to Scenarios
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-6 flex items-center justify-center gap-2 text-sm text-on-surface-variant">
                <Loader2 className="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
                Preparing your practice scenario...
              </div>
            )}

            {/* Inline Error Banner (only when session exists) */}
            {errorMessage && !sessionInitError && (
              <div
                id="practice-error"
                role="alert"
                className="rounded-xl bg-error-container border border-error/40 p-3.5 flex items-start gap-2.5 text-on-error-container text-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
                <div className="flex-1 flex flex-col gap-2">
                  <span>{errorMessage}</span>
                  <div className="flex flex-wrap gap-2">
                    {draft.trim() && (
                      <button
                        type="button"
                        onClick={() => void submitDraft()}
                        className="min-h-[44px] md:min-h-[36px] px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        Retry Send
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setTextMode(true);
                        if (phase === "recoverable_error") setPhase("ready");
                      }}
                      className="min-h-[44px] md:min-h-[36px] px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Type Reply Instead
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Interaction Controls */}
            {phase === "mic_denied" && (
              <div
                role="alert"
                className="rounded-xl bg-error-container border border-error/40 p-4 flex flex-col gap-3 text-on-error-container"
              >
                <div className="flex items-start gap-2.5">
                  <MicOff className="w-5 h-5 text-error shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold">
                      Microphone permission is turned off
                    </p>
                    <p className="text-xs mt-1 leading-relaxed">
                      Allow microphone access in your browser address bar to speak, or continue right now by typing your reply.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTextMode(true);
                      setPhase("ready");
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold"
                  >
                    Continue with Text Input
                  </button>
                  <button
                    type="button"
                    onClick={() => void beginRecording()}
                    className="min-h-[40px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface"
                  >
                    Try Microphone Again
                  </button>
                </div>
              </div>
            )}

            {phase === "recording" && (
              <div className="rounded-2xl bg-accent-container/60 border border-accent/40 p-6 flex flex-col items-center gap-4">
                <div className="inline-flex items-center gap-2 text-sm font-bold text-on-accent-container tabular-nums">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-accent recording-pulse"
                    aria-hidden="true"
                  />
                  Recording · {formattedTime} / 00:{LIMITS.MAX_RECORDING_SECONDS}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={cancelRecording}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm font-semibold text-on-surface"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void stopRecording()}
                    className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-full bg-accent text-on-accent text-sm font-bold hover:opacity-95"
                  >
                    <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                    Stop Recording
                  </button>
                </div>
              </div>
            )}

            {phase === "transcribing" && (
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-6 flex flex-col items-center gap-2 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
                <p className="text-sm font-bold text-on-surface">
                  Transcribing your English speech...
                </p>
                <p className="text-xs text-on-surface-variant">
                  Sarvam AI is preparing your text so you can review it before sending.
                </p>
              </div>
            )}

            {phase === "thinking" && (
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-6 flex flex-col items-center gap-2 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
                <p className="text-sm font-bold text-on-surface">
                  {scenario.characterName} is thinking of a response...
                </p>
                <p className="text-xs text-on-surface-variant">
                  Please wait a moment.
                </p>
              </div>
            )}

            {phase === "evaluating" && (
              <div className="rounded-2xl bg-primary-container border border-outline-variant p-6 flex flex-col items-center gap-2 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
                <p className="text-sm font-bold text-on-surface">
                  Preparing your coaching report...
                </p>
                <p className={`text-xs text-on-surface-variant ${isKn ? "font-kn" : ""}`}>
                  {isKn
                    ? "ನಿಮ್ಮ ಉತ್ತರಗಳನ್ನು ಆಧರಿಸಿ ಮಾರ್ಗದರ್ಶನ ಸಿದ್ಧವಾಗುತ್ತಿದೆ."
                    : "Reviewing your four workplace communication objectives."}
                </p>
              </div>
            )}

            {phase === "ready_to_evaluate" && (
              <div className="rounded-2xl bg-success-container border border-success/30 p-5 flex flex-col items-center text-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-success" aria-hidden="true" />
                <div>
                  <p className="text-base font-bold text-on-success-container">
                    Practice complete!
                  </p>
                  <p className="text-xs text-on-success-container/90 mt-1">
                    You finished {learnerTurns} turn{learnerTurns === 1 ? "" : "s"}. View your evidence-based coaching report now.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void finishAndEvaluate()}
                  className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors"
                >
                  View Coaching Report
                </button>
              </div>
            )}

            {phase === "review" && (
              <div className="rounded-2xl bg-surface-container-low border border-primary/40 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="review-transcript"
                    className="text-xs font-bold text-on-surface"
                  >
                    Review and edit your reply before sending
                  </label>
                  <span className="px-2 py-0.5 rounded bg-primary-container text-primary text-[11px] font-semibold">
                    Editable
                  </span>
                </div>
                <textarea
                  id="review-transcript"
                  rows={3}
                  maxLength={LIMITS.MAX_LEARNER_TEXT_CHARS}
                  value={draft}
                  aria-invalid={Boolean(errorMessage) || undefined}
                  aria-describedby={errorMessage ? "practice-error" : "review-hint"}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && draft.trim()) {
                      e.preventDefault();
                      void submitDraft();
                    }
                  }}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest p-3 text-base md:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <p id="review-hint" className="hidden sm:block text-[11px] text-on-surface-variant -mt-1">
                  Press Ctrl+Enter to send.
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft("");
                      setPendingIdempotencyId(null);
                      setPhase("ready");
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Discard &amp; Re-record
                  </button>
                  <button
                    type="button"
                    disabled={!draft.trim()}
                    onClick={() => void submitDraft()}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    Send Reply
                  </button>
                </div>
              </div>
            )}

            {phase === "ready" && (
              <div className="flex flex-col gap-3">
                {textMode || !voiceSupported ? (
                  <div className="flex flex-col gap-2.5">
                    <label
                      htmlFor="text-reply-input"
                      className="text-xs font-semibold text-on-surface-variant"
                    >
                      Type your English reply ({draft.length}/
                      {LIMITS.MAX_LEARNER_TEXT_CHARS})
                    </label>
                    <textarea
                      id="text-reply-input"
                      rows={3}
                      maxLength={LIMITS.MAX_LEARNER_TEXT_CHARS}
                      value={draft}
                      aria-invalid={Boolean(errorMessage) || undefined}
                      aria-describedby={errorMessage ? "practice-error" : "text-reply-hint"}
                      placeholder="Write what you would say next..."
                      onChange={(e) => {
                        setDraft(e.target.value);
                        setDraftSource("text");
                      }}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && draft.trim()) {
                          e.preventDefault();
                          void submitDraft();
                        }
                      }}
                      className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest p-3 text-base md:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <p id="text-reply-hint" className="hidden sm:block text-[11px] text-on-surface-variant -mt-1">
                      Press Ctrl+Enter to send.
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      {voiceSupported ? (
                        <button
                          type="button"
                          onClick={() => setTextMode(false)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline min-h-[44px] px-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                          Switch to voice
                        </button>
                      ) : (
                        <span className="text-xs text-on-surface-variant">
                          Voice recording unavailable in this browser
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={!draft.trim()}
                        onClick={() => void submitDraft()}
                        className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        Send Reply
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => void beginRecording()}
                      className="w-16 h-16 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 shadow-md"
                      aria-label="Record Reply"
                    >
                      <Mic className="w-7 h-7" aria-hidden="true" />
                    </button>
                    <p className="text-xs text-on-surface-variant text-center">
                      Tap the microphone when you are ready to speak in English.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTextMode(true)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-on-surface hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Keyboard className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                      Type reply instead
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Transcript Sidebar */}
        <aside className="lg:col-span-5 flex flex-col gap-4">
          <section className="card-studio overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="w-full px-5 py-4 flex items-center justify-between gap-2 text-left border-b border-outline-variant/70"
            >
              <div>
                <h2 className="text-sm font-bold text-on-surface">
                  Conversation transcript
                </h2>
                <p className="text-xs text-on-surface-variant tabular-nums">
                  {turns.length} message{turns.length === 1 ? "" : "s"}
                </p>
              </div>
              {showTranscript ? (
                <ChevronUp className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
              )}
            </button>

            {showTranscript && (
              <div className="p-4 flex flex-col gap-3 max-h-[460px] overflow-y-auto">
                {turns.map((turn, idx) => {
                  const isLearner = turn.speaker === "learner";
                  return (
                    <div
                      key={turn.id}
                      className={`rounded-xl p-3 text-sm ${
                        isLearner
                          ? "bg-primary-container border border-primary/20 ml-4"
                          : "bg-surface-container-low border border-outline-variant/70 mr-4"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold mb-1">
                        <span className={isLearner ? "text-primary" : "text-on-surface-variant"}>
                          {isLearner
                            ? `You (${turn.inputType})`
                            : idx === 0
                              ? `${scenario.characterName} · Opening`
                              : scenario.characterName}
                        </span>
                      </div>
                      <p className="text-on-surface leading-relaxed">{turn.text}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="rounded-xl bg-surface-container-low border border-outline-variant/70 p-4">
            <p className="text-xs font-bold text-on-surface mb-2">
              Your 4 goals for this conversation
            </p>
            <ul className="flex flex-col gap-1.5 text-xs text-on-surface-variant">
              {scenario.objectives.map((o, i) => (
                <li key={o.id} className="flex items-start gap-2">
                  <span className="font-bold text-primary tabular-nums">
                    {i + 1}.
                  </span>
                  <span>{o.label.en}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </main>

      {/* First Voice Capture Privacy Notice Modal */}
      {showVoiceNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="voice-notice-title"
          className="fixed inset-0 z-50 bg-secondary/40 flex items-center justify-center p-4"
        >
          <div ref={dialogRef} className="card-studio max-w-md w-full p-6 flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="voice-notice-title"
                  className="text-base font-bold text-on-surface"
                >
                  Before your first voice recording
                </h2>
                <p className="text-xs text-on-surface-variant leading-relaxed mt-1">
                  Your voice clip is sent to Sarvam AI only to transcribe your reply so you can edit it. FirstShift does not save raw audio. Please avoid saying real names, phone numbers, or IDs.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowVoiceNotice(false);
                  setTextMode(true);
                }}
                className="min-h-[44px] px-4 rounded-xl border border-outline-variant text-xs font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Type Instead
              </button>
              <button
                type="button"
                onClick={() => {
                  acceptVoiceNotice();
                  setShowVoiceNotice(false);
                  setTimeout(() => void beginRecording(), 50);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                I Understand &amp; Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Abandon Confirmation Modal */}
      {confirmAbandon && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="abandon-title"
          className="fixed inset-0 z-50 bg-secondary/40 flex items-center justify-center p-4"
        >
          <div ref={dialogRef} className="card-studio max-w-sm w-full p-6 flex flex-col gap-4">
            <h2 id="abandon-title" className="text-base font-bold text-on-surface">
              Leave this practice attempt?
            </h2>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Leaving now will discard this conversation without saving a score.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAbandon(false)}
                className="min-h-[44px] px-4 rounded-xl border border-outline-variant text-xs font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Stay in Practice
              </button>
              <button
                type="button"
                onClick={() => void abandonSession()}
                className="min-h-[44px] px-4 rounded-xl bg-error text-on-error text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error focus-visible:ring-offset-2"
              >
                Leave Without Score
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
