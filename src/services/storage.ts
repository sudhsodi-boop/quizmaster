import { Quiz, User } from '../types/quiz';
import { SEED_QUIZZES } from '../data/seedQuizzes';

const QUIZZES_STORAGE_KEY = 'quizmaster_quizzes_v1';
const USER_STORAGE_KEY = 'quizmaster_active_user_v1';

export const storageService = {
  // --- Quizzes ---
  getQuizzes(): Quiz[] {
    try {
      const data = localStorage.getItem(QUIZZES_STORAGE_KEY);
      if (!data) {
        // Initialize with rich seed quizzes
        localStorage.setItem(QUIZZES_STORAGE_KEY, JSON.stringify(SEED_QUIZZES));
        return SEED_QUIZZES;
      }
      return JSON.parse(data) as Quiz[];
    } catch (err) {
      console.error('Failed to load quizzes from storage:', err);
      return SEED_QUIZZES;
    }
  },

  getQuizById(id: string): Quiz | null {
    const quizzes = this.getQuizzes();
    return quizzes.find((q) => q.id === id) || null;
  },

  saveQuiz(quiz: Quiz): Quiz {
    const quizzes = this.getQuizzes();
    const existingIndex = quizzes.findIndex((q) => q.id === quiz.id);

    const now = new Date().toISOString();
    const updatedQuiz: Quiz = {
      ...quiz,
      updatedAt: now,
      createdAt: quiz.createdAt || now,
    };

    if (existingIndex >= 0) {
      quizzes[existingIndex] = updatedQuiz;
    } else {
      quizzes.unshift(updatedQuiz);
    }

    localStorage.setItem(QUIZZES_STORAGE_KEY, JSON.stringify(quizzes));
    return updatedQuiz;
  },

  deleteQuiz(id: string): boolean {
    const quizzes = this.getQuizzes();
    const filtered = quizzes.filter((q) => q.id !== id);
    localStorage.setItem(QUIZZES_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  },

  duplicateQuiz(id: string): Quiz | null {
    const quiz = this.getQuizById(id);
    if (!quiz) return null;

    const clonedQuiz: Quiz = {
      ...quiz,
      id: 'quiz-' + Math.random().toString(36).substring(2, 9),
      title: `${quiz.title} (Copy)`,
      playCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      questions: quiz.questions.map((q) => ({
        ...q,
        id: 'q-' + Math.random().toString(36).substring(2, 9),
        options: q.options.map((opt) => ({
          ...opt,
          id: 'opt-' + Math.random().toString(36).substring(2, 9),
        })),
      })),
    };

    return this.saveQuiz(clonedQuiz);
  },

  resetToSeedQuizzes(): Quiz[] {
    localStorage.setItem(QUIZZES_STORAGE_KEY, JSON.stringify(SEED_QUIZZES));
    return SEED_QUIZZES;
  },

  /** Replace the entire quiz library (used by backup restore). */
  replaceAllQuizzes(quizzes: Quiz[]): void {
    localStorage.setItem(QUIZZES_STORAGE_KEY, JSON.stringify(quizzes));
  },

  // --- Auth / User Session ---
  getCurrentUser(): User | null {
    try {
      const data = localStorage.getItem(USER_STORAGE_KEY);
      if (!data) return null;
      return JSON.parse(data) as User;
    } catch {
      return null;
    }
  },

  setCurrentUser(user: User | null): void {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  },
};
