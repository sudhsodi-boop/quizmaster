export type QuestionType =
  | 'MULTIPLE_CHOICE'
  | 'TRUE_FALSE'
  | 'MULTI_SELECT'
  | 'IMAGE_CHOICE'
  | 'TYPE_ANSWER'
  | 'PUZZLE'
  | 'SLIDER'
  | 'POLL'
  | 'BUZZ';

export type ShapeType = 'triangle' | 'diamond' | 'circle' | 'square';
export type CardColor = 'red' | 'blue' | 'yellow' | 'green';

export interface AnswerOption {
  id: string;
  text: string;
  isCorrect: boolean;
  color: CardColor;
  shape: ShapeType;
  imageUrl?: string;
}

export interface SliderConfig {
  min: number;
  max: number;
  step: number;
  correctValue: number;
  tolerance: number;
  unit?: string;
}

export interface Question {
  id: string;
  title: string;
  round?: string;
  type: QuestionType;
  timeLimit: number; // in seconds (e.g. 5, 10, 20, 30, 60, 90, 120)
  points: number;    // e.g. 1000 (standard), 2000 (double), 0 (none)
  imageUrl?: string;
  audioUrl?: string;
  options: AnswerOption[];
  acceptableAnswers?: string[]; // For TYPE_ANSWER
  sliderConfig?: SliderConfig;  // For SLIDER
  explanation?: string;
  hostNotes?: string;
  /** Percentage of the question's points deducted when a buzzer answers wrong (0 | 25 | 50 | 100). */
  buzzPenalty?: number;
  /** When true, MULTI_SELECT awards partial credit instead of all-or-nothing. */
  partialCredit?: boolean;
}

export interface PublicationSettings {
  timerEnabled?: boolean;
  randomizeAnswers?: boolean;
  randomizeQuestions?: boolean;
  attemptLimit?: number;
  showSolutionsWhileOpen?: boolean;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  category: string;
  coverImage: string;
  backgroundMusicUrl?: string;
  /** Optional ordered list of round names used for announcements and grouping. */
  rounds?: string[];
  questions: Question[];
  isPublic: boolean;
  authorId?: string;
  authorName?: string;
  createdAt: string;
  updatedAt: string;
  playCount: number;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'host' | 'player';
  photoURL?: string;
}

export interface CategorySummary {
  name: string;
  count: number;
}
