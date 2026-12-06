import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Quiz, CategorySummary } from '../types/quiz';
import { storageService } from '../services/storage';

interface QuizContextType {
  quizzes: Quiz[];
  filteredQuizzes: Quiz[];
  categories: CategorySummary[];
  activeCategory: string;
  setActiveCategory: (category: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  createQuiz: (quizData?: Partial<Quiz>) => Quiz;
  updateQuiz: (id: string, updates: Partial<Quiz>) => Quiz | null;
  deleteQuiz: (id: string) => boolean;
  duplicateQuiz: (id: string) => Quiz | null;
  getQuiz: (id: string) => Quiz | null;
  resetToDefault: () => void;
}

const QuizContext = createContext<QuizContextType | undefined>(undefined);

export const QuizProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const loaded = storageService.getQuizzes();
    setQuizzes(loaded);
  }, []);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    quizzes.forEach((q) => {
      const cat = q.category || 'General';
      map.set(cat, (map.get(cat) || 0) + 1);
    });

    const result: CategorySummary[] = [
      { name: 'All', count: quizzes.length },
    ];
    map.forEach((count, name) => {
      result.push({ name, count });
    });
    return result;
  }, [quizzes]);

  const filteredQuizzes = useMemo(() => {
    return quizzes.filter((q) => {
      const matchesCategory =
        activeCategory === 'All' || q.category.toLowerCase() === activeCategory.toLowerCase();
      const matchesSearch =
        !searchQuery.trim() ||
        q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [quizzes, activeCategory, searchQuery]);

  const createQuiz = (quizData?: Partial<Quiz>): Quiz => {
    const newQuiz: Quiz = {
      id: 'quiz-' + Math.random().toString(36).substring(2, 9),
      title: quizData?.title || 'Untitled Quiz',
      description: quizData?.description || 'A fun new interactive quiz!',
      category: quizData?.category || 'General',
      coverImage: quizData?.coverImage || 'https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=1200&q=80',
      backgroundMusicUrl: quizData?.backgroundMusicUrl,
      isPublic: quizData?.isPublic ?? true,
      playCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      questions: quizData?.questions || [
        {
          id: 'q-' + Math.random().toString(36).substring(2, 9),
          title: 'What is the answer to this question?',
          type: 'MULTIPLE_CHOICE',
          timeLimit: 20,
          points: 1000,
          options: [
            { id: 'opt-1', text: 'Option A (Correct)', isCorrect: true, color: 'red', shape: 'triangle' },
            { id: 'opt-2', text: 'Option B', isCorrect: false, color: 'blue', shape: 'diamond' },
            { id: 'opt-3', text: 'Option C', isCorrect: false, color: 'yellow', shape: 'circle' },
            { id: 'opt-4', text: 'Option D', isCorrect: false, color: 'green', shape: 'square' },
          ],
        },
      ],
    };

    const saved = storageService.saveQuiz(newQuiz);
    setQuizzes(storageService.getQuizzes());
    return saved;
  };

  const updateQuiz = (id: string, updates: Partial<Quiz>): Quiz | null => {
    const existing = quizzes.find((q) => q.id === id);
    if (!existing) return null;

    const merged: Quiz = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const saved = storageService.saveQuiz(merged);
    setQuizzes(storageService.getQuizzes());
    return saved;
  };

  const deleteQuiz = (id: string): boolean => {
    const success = storageService.deleteQuiz(id);
    if (success) {
      setQuizzes(storageService.getQuizzes());
    }
    return success;
  };

  const duplicateQuiz = (id: string): Quiz | null => {
    const duplicated = storageService.duplicateQuiz(id);
    if (duplicated) {
      setQuizzes(storageService.getQuizzes());
    }
    return duplicated;
  };

  const getQuiz = (id: string): Quiz | null => {
    return quizzes.find((q) => q.id === id) || storageService.getQuizById(id);
  };

  const resetToDefault = () => {
    const seeds = storageService.resetToSeedQuizzes();
    setQuizzes(seeds);
    setActiveCategory('All');
    setSearchQuery('');
  };

  return (
    <QuizContext.Provider
      value={{
        quizzes,
        filteredQuizzes,
        categories,
        activeCategory,
        setActiveCategory,
        searchQuery,
        setSearchQuery,
        createQuiz,
        updateQuiz,
        deleteQuiz,
        duplicateQuiz,
        getQuiz,
        resetToDefault,
      }}
    >
      {children}
    </QuizContext.Provider>
  );
};

export const useQuiz = () => {
  const context = useContext(QuizContext);
  if (!context) {
    throw new Error('useQuiz must be used within a QuizProvider');
  }
  return context;
};
