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
  | { type: 'PODIUM_READY'; podium: PodiumEntry[] };
