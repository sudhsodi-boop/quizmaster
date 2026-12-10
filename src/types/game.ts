import { Quiz, QuestionType } from './quiz';

export type GameStatus =
  | 'LOBBY'
  | 'STARTING'
  | 'QUESTION_INTRO'
  | 'QUESTION_ACTIVE'
  | 'QUESTION_EVALUATION'
  | 'QUESTION_RESULTS'
  | 'QUESTION_REVIEW'
  | 'LEADERBOARD'
  | 'PODIUM'
  | 'SUMMARY'
  | 'ENDED';

export interface Participant {
  id: string;
  nickname: string;
  avatar: string;
  joinedAt: number;
  score: number;
  streak: number;
  rank?: number;
  rankDelta?: number;
  isConnected: boolean;
  lastAnswer?: {
    questionId: string;
    optionIds: string[];
    rawAnswer?: string | number | string[];
    timeElapsed: number;
    pointsAwarded: number;
    isCorrect: boolean;
  };
}

export interface BuzzEntry {
  playerId: string;
  nickname: string;
  avatar: string;
  buzzedAt: number;
  reactionMs: number;
  status: 'WAITING' | 'CORRECT' | 'WRONG';
}

export interface QuestionResults {
  questionIndex: number;
  correctOptionIds: string[];
  answerDistribution: Record<string, number>; // optionId -> count
  totalAnswered: number;
  totalPlayers: number;
  isPoll?: boolean;
  isBuzz?: boolean;
  buzzWinner?: {
    playerId: string;
    nickname: string;
    avatar: string;
    reactionMs: number;
    pointsAwarded: number;
  } | null;
  buzzQueue?: BuzzEntry[];
  textAnswers?: { text: string; isCorrect: boolean; count: number }[];
  sliderValues?: number[];
  averageSliderValue?: number;
  puzzleCorrectCount?: number;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  nickname: string;
  avatar: string;
  score: number;
  streak: number;
  rankDelta: number; // positive = climbed, negative = dropped
  isHighestClimber?: boolean;
  isOnFire?: boolean; // streak >= 3
}

export interface PodiumEntry {
  rank: 1 | 2 | 3;
  playerId: string;
  nickname: string;
  avatar: string;
  totalScore: number;
}

export interface PlayerFeedback {
  isCorrect: boolean;
  isPoll?: boolean;
  pointsAwarded: number;
  totalScore: number;
  currentRank: number;
  totalPlayers: number;
  activeStreak: number;
  rankDelta: number;
  correctOptionIds: string[];
}

export interface SessionReportQuestion {
  index: number;
  title: string;
  type: QuestionType;
  correctCount: number;
  totalAnswered: number;
  accuracyPct: number;
  avgTimeMs: number;
}

export interface SessionReportPlayer {
  rank: number;
  playerId: string;
  nickname: string;
  avatar: string;
  score: number;
  correctCount: number;
  totalAnswered: number;
  accuracyPct: number;
  avgTimeMs: number;
}

export interface SessionReport {
  pin: string;
  quizTitle: string;
  completedAt: string;
  totalPlayers: number;
  totalQuestions: number;
  overallAccuracyPct: number;
  dnfCount: number;
  toughestQuestion: { index: number; title: string; accuracyPct: number } | null;
  needHelpPlayers: SessionReportPlayer[];
  questionBreakdown: SessionReportQuestion[];
  playerStandings: SessionReportPlayer[];
}

export interface ChallengeEntry {
  playerId: string;
  nickname: string;
  avatar: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  accuracyPct: number;
  completedAt: number;
}

export interface ChallengeSession {
  id: string;
  quizId: string;
  quizTitle: string;
  quiz: Quiz;
  createdAt: number;
  expiresAt?: number | null; // epoch timestamp in ms when quiz link expires
  entries: ChallengeEntry[];
  settings?: {
    timerEnabled?: boolean;
    randomizeAnswers?: boolean;
    randomizeQuestions?: boolean;
    attemptLimit?: number;
    showSolutionsWhileOpen?: boolean;
  };
}

export interface GameSession {
  pin: string;
  quizId: string;
  quizTitle: string;
  quiz: Quiz;
  hostId: string;
  status: GameStatus;
  isLocked: boolean;
  maxParticipants?: number; // 0 or undefined = unlimited
  createdAt: number;
  currentQuestionIndex: number;
  participants: Record<string, Participant>;
  questionStartTime?: number;
  currentQuestionDuration?: number;
  questionAnswers?: Record<number, Record<string, {
    optionIds: string[];
    rawAnswer?: string | number | string[];
    timeMs: number;
    pointsAwarded: number;
    isCorrect: boolean;
  }>>;
  leaderboard?: LeaderboardEntry[];
  previousLeaderboard?: LeaderboardEntry[];
  questionResults?: QuestionResults;
  playerFeedback?: Record<string, PlayerFeedback>; // playerId -> feedback
  buzzQueue?: Record<number, BuzzEntry[]>; // questionIndex -> ordered buzzes

  // ------------------------------------------------------------------
  // Live-show presentation state (projector / private host console)
  // ------------------------------------------------------------------
  /** When true the host must explicitly reveal answer options before the clock starts. */
  revealMode?: boolean;
  /** Whether answer options are currently visible on the projector/player screens. */
  optionsVisible?: boolean;
  /** Timestamp the options were revealed; the countdown is measured from here. */
  optionsRevealedAt?: number;
  /** Whether the leaderboard is currently broadcast to the projector. */
  leaderboardVisible?: boolean;
  /** Round name currently announced on the projector. */
  roundAnnouncement?: string | null;
  /** Last round name shown, used to detect round changes. */
  lastRound?: string | null;
  /** Broadcast music state controlled from the host console. */
  musicState?: {
    playing: boolean;
    volume: number;
    trackUrl?: string;
    updatedAt?: number;
  };
  /** Whether the buzz queue is open for new buzzes. */
  buzzOpen?: boolean;
  /** Secret token that lets a host reclaim this session after a refresh. */
  hostToken?: string;
  /** Secret token used by the read-only projector screen. */
  displayToken?: string;
  /** Cumulative scores captured at the end of each round (round name -> playerId -> score). */
  roundScores?: Record<string, Record<string, number>>;
  /** Points earned by each player in the round that just finished. */
  lastRoundSummary?: {
    round: string;
    entries: {
      playerId: string;
      nickname: string;
      avatar: string;
      roundPoints: number;
      totalScore: number;
    }[];
  };
  /** Live connection counts reported by the server. */
  connectionCounts?: { total: number; hosts: number; displays: number; players: number };
  /** Server-side diagnostics for media loading on the projector. */
  imageDiagnostics?: Record<string, { status: 'pending' | 'loaded' | 'error'; ms?: number; at: number }>;
  /** Ephemeral emoji reactions from players (kept short, newest last). */
  reactions?: { id: string; playerId: string; nickname: string; emoji: string; at: number }[];
}

export type GameEvent =
  | { type: 'SESSION_UPDATE'; session: GameSession }
  | { type: 'PLAYER_JOINED'; participant: Participant }
  | { type: 'PLAYER_LEFT'; playerId: string }
  | { type: 'PLAYER_KICKED'; playerId: string }
  | { type: 'GAME_STARTED' }
  | { type: 'GAME_ENDED' }
  | { type: 'QUESTION_STARTED'; questionIndex: number; startTimestamp: number }
  | { type: 'ANSWER_SUBMITTED'; playerId: string; questionIndex: number }
  | { type: 'PLAYER_BUZZED'; entry: BuzzEntry; questionIndex: number }
  | { type: 'BUZZ_JUDGED'; playerId: string; isCorrect: boolean; questionIndex: number }
  | { type: 'BUZZ_RESET'; questionIndex: number }
  | { type: 'QUESTION_ENDED'; questionIndex: number; results: QuestionResults }
  | { type: 'LEADERBOARD_READY'; leaderboard: LeaderboardEntry[] }
  | { type: 'PODIUM_READY'; podium: PodiumEntry[] }
  | { type: 'OPTIONS_REVEALED'; questionIndex: number; revealedAt: number }
  | { type: 'LEADERBOARD_VISIBILITY'; visible: boolean }
  | { type: 'MUSIC_STATE'; playing: boolean; volume: number; trackUrl?: string }
  | { type: 'ROUND_ANNOUNCED'; round: string }
  | { type: 'BUZZ_CLOSED'; questionIndex: number }
  | { type: 'BUZZ_NO_WINNER'; questionIndex: number }
  | { type: 'REACTION'; reaction: { id: string; playerId: string; nickname: string; emoji: string; at: number } }
  | { type: 'HOST_RECLAIMED' };
