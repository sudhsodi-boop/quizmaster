import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { QuizProvider, useQuiz } from './context/QuizContext';
import { Navbar } from './components/common/Navbar';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { QuizEditor } from './components/quiz-editor/QuizEditor';
import { QuizPreviewModal } from './components/quiz-preview/QuizPreviewModal';
import { JoinScreen } from './components/player/JoinScreen';
import { PlayerLobby } from './components/player/PlayerLobby';
import { HostLobby } from './components/host/HostLobby';
import { LoginModal } from './components/auth/LoginModal';
import { AccountModal } from './components/auth/AccountModal';
import { Toaster } from './components/common/Toaster';
import { Quiz } from './types/quiz';
import { GameSession, Participant, QuestionResults, LeaderboardEntry, PodiumEntry, PlayerFeedback, SessionReport } from './types/game';
import { gameEngine } from './services/gameEngine';
import { QuestionIntroScreen } from './components/game/QuestionIntroScreen';
import { HostQuestionScreen } from './components/game/HostQuestionScreen';
import { PlayerQuestionScreen } from './components/game/PlayerQuestionScreen';
import { PlayerFeedbackScreen } from './components/game/PlayerFeedbackScreen';
import { QuestionResultsScreen } from './components/game/QuestionResultsScreen';
import { LeaderboardScreen } from './components/game/LeaderboardScreen';
import { PodiumScreen } from './components/game/PodiumScreen';
import { PostGameReportScreen } from './components/game/PostGameReportScreen';
import { saveReport } from './services/reportStore';
import { SelfPacedQuizScreen } from './components/game/SelfPacedQuizScreen';
import { FullBodyKahootCharacter } from './components/common/FullBodyKahootCharacter';
import { ChallengeSession } from './types/game';
import { ProjectorScreen } from './components/display/ProjectorScreen';
import { HostConsole } from './components/host/HostConsole';

type AppView =
  | 'dashboard'
  | 'editor'
  | 'join'
  | 'self-paced'
  | 'player-lobby'
  | 'host-lobby'
  | 'host-intro'
  | 'host-question'
  | 'host-results'
  | 'host-leaderboard'
  | 'host-podium'
  | 'host-summary'
  | 'player-intro'
  | 'player-question'
  | 'player-feedback'
  | 'player-waiting'
  | 'player-podium';

const AppContent: React.FC = () => {
  const { user } = useAuth();
  const { createQuiz, updateQuiz } = useQuiz();

  // If URL has ?pin=XXXXXX or path is /join, open 'join'; otherwise default to Main Dashboard
  const [currentView, setCurrentView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('pin') || window.location.pathname.includes('join')) {
        return 'join';
      }
    }
    return 'dashboard';
  });

  // Active quiz / session state
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [previewingQuiz, setPreviewingQuiz] = useState<Quiz | null>(null);
  const [activeHostSession, setActiveHostSession] = useState<GameSession | null>(null);
  const [activePlayerState, setActivePlayerState] = useState<{ pin: string; participant: Participant } | null>(null);

  // Live round state
  const [lastResults, setLastResults] = useState<QuestionResults | null>(null);
  const [currentLeaderboard, setCurrentLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [podiumData, setPodiumData] = useState<PodiumEntry[]>([]);
  const [playerFeedback, setPlayerFeedback] = useState<PlayerFeedback | null>(null);
  const [postGameReport, setPostGameReport] = useState<SessionReport | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<ChallengeSession | null>(null);

  // Check for ?challenge=XXXXXX offline quiz link on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const chId = new URLSearchParams(window.location.search).get('challenge');
      if (chId) {
        gameEngine.fetchChallenge(chId).then((ch) => {
          if (ch) {
            setActiveChallenge(ch);
            setCurrentView('self-paced');
          }
        });
      }
    }
  }, []);

  // Modals
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isHostConsoleOpen, setIsHostConsoleOpen] = useState(false);

  // Reclaim a host session after a refresh (never hijack an active player tab
  // or an explicit join/display deep link)
  useEffect(() => {
    if (sessionStorage.getItem('qm_player_session')) return;

    // An explicit join / challenge / display link always wins over host reclaim.
    // Without this, a host clicking their own shared join link (same browser)
    // would be bounced straight back to the host screen.
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (
        params.get('pin') ||
        params.get('challenge') ||
        params.get('display') ||
        window.location.pathname.includes('join')
      ) {
        return;
      }
    }

    gameEngine.reclaimHostSession().then((session) => {
      if (!session) return;
      setActiveHostSession(session);
      switch (session.status) {
        case 'LOBBY':
        case 'STARTING':
          setCurrentView('host-lobby');
          break;
        case 'QUESTION_INTRO':
          setCurrentView('host-intro');
          break;
        case 'QUESTION_ACTIVE':
          setCurrentView('host-question');
          break;
        case 'QUESTION_RESULTS':
          if (session.questionResults) setLastResults(session.questionResults);
          setCurrentView('host-results');
          break;
        case 'LEADERBOARD':
          setCurrentLeaderboard(session.leaderboard || []);
          setCurrentView('host-leaderboard');
          break;
        case 'PODIUM':
          setPodiumData(gameEngine.getPodium(session.pin));
          setCurrentLeaderboard(gameEngine.getLeaderboard(session.pin));
          setCurrentView('host-podium');
          break;
        default:
          break;
      }
    });
  }, []);

  // Automatic Reconnection Recovery for Participants
  useEffect(() => {
    gameEngine.reconnectPlayerAsync().then((recovered) => {
      if (recovered) {
        setActivePlayerState({ pin: recovered.pin, participant: recovered.participant });
        const status = recovered.session.status;
        if (status === 'LOBBY' || status === 'STARTING') {
          setCurrentView('player-lobby');
        } else if (status === 'QUESTION_INTRO') {
          setCurrentView('player-intro');
        } else if (status === 'QUESTION_ACTIVE') {
          setCurrentView('player-question');
        } else if (status === 'QUESTION_RESULTS' || status === 'LEADERBOARD') {
          setCurrentView('player-waiting');
        } else if (status === 'PODIUM') {
          setPodiumData(gameEngine.getPodium(recovered.pin));
          setCurrentLeaderboard(gameEngine.getLeaderboard(recovered.pin));
          setCurrentView('player-podium');
        }
      }
    });
  }, []);

  // Synchronize Host Session with game engine events
  useEffect(() => {
    if (!activeHostSession) return;
    const unsub = gameEngine.subscribe(
      activeHostSession.pin,
      (event, updatedSession) => {
        if (updatedSession) {
          setActiveHostSession(updatedSession);
        }
      },
      'host'
    );
    return () => unsub();
  }, [activeHostSession?.pin]);

  // Synchronize Participant Session & State Transitions
  useEffect(() => {
    if (!activePlayerState) return;
    const pin = activePlayerState.pin;
    const playerId = activePlayerState.participant.id;

    const unsub = gameEngine.subscribe(pin, (event, updatedSession) => {
      if (!updatedSession) return;

      // Keep participant reference updated with points & streak
      if (updatedSession.participants[playerId]) {
        setActivePlayerState((prev) =>
          prev ? { ...prev, participant: updatedSession.participants[playerId] } : null
        );
      }

      // Handle transitions driven by host
      switch (updatedSession.status) {
        case 'QUESTION_INTRO':
          setCurrentView('player-intro');
          break;
        case 'QUESTION_ACTIVE':
          setCurrentView('player-question');
          break;
        case 'QUESTION_RESULTS':
          setCurrentView((prevView) => {
            if (prevView === 'player-question') {
              const fb = updatedSession.playerFeedback?.[playerId];
              if (fb) {
                setPlayerFeedback(fb);
                return 'player-feedback';
              }
              return 'player-waiting';
            }
            return prevView;
          });
          break;
        case 'LEADERBOARD':
          setCurrentView('player-waiting');
          break;
        case 'PODIUM':
          setPodiumData(gameEngine.getPodium(pin));
          setCurrentLeaderboard(gameEngine.getLeaderboard(pin));
          setCurrentView('player-podium');
          break;
        case 'ENDED':
          setActivePlayerState(null);
          setCurrentView('join');
          break;
      }
    });

    return () => unsub();
  }, [activePlayerState?.pin, activePlayerState?.participant.id]);

  // Handle Edit Quiz
  const handleEditQuiz = (quiz: Quiz) => {
    setEditingQuiz(quiz);
    setCurrentView('editor');
  };

  // Handle Create New Quiz
  const handleCreateNewQuiz = () => {
    const newQuiz = createQuiz({
      title: 'New Quiz Experience',
      description: 'An interactive quiz created with QuizMaster',
      category: 'General',
    });
    setEditingQuiz(newQuiz);
    setCurrentView('editor');
  };

  // Handle Save Quiz from Editor
  const handleSaveQuiz = (saved: Quiz) => {
    updateQuiz(saved.id, saved);
  };

  // Handle Preview Quiz
  const handlePreviewQuiz = (quiz: Quiz) => {
    setPreviewingQuiz(quiz);
  };

  // Handle Host Game Trigger
  const handleHostQuiz = (quiz: Quiz) => {
    const session = gameEngine.createSession(quiz, user?.id || 'host-admin');
    setActiveHostSession(session);
    setCurrentView('host-lobby');
  };

  // Handle Participant Join Success
  const handleJoinSuccess = (pin: string, participant: Participant) => {
    setActivePlayerState({ pin, participant });
    setCurrentView('player-lobby');
  };

  // Handle Participant Leave Game
  const handleLeaveGame = () => {
    gameEngine.clearPlayerSession();
    setActivePlayerState(null);
    setCurrentView('join');
  };

  // Host starts the game from Lobby
  const handleHostStartGame = () => {
    if (!activeHostSession) return;
    const latest = gameEngine.getSession(activeHostSession.pin) || activeHostSession;
    latest.status = 'QUESTION_INTRO';
    latest.currentQuestionIndex = 0;
    setActiveHostSession(latest);
    gameEngine.saveSession(latest);
    gameEngine.broadcast(latest.pin, { type: 'SESSION_UPDATE', session: latest });
    setCurrentView('host-intro');
  };

  // Host intro finished (3s countdown done) -> Launch active question
  const handleHostIntroComplete = () => {
    if (!activeHostSession) return;
    gameEngine.startQuestion(activeHostSession.pin, activeHostSession.currentQuestionIndex);
    const updated = gameEngine.getSession(activeHostSession.pin);
    if (updated) setActiveHostSession(updated);
    setCurrentView('host-question');
  };

  // Host Question ends (timer up or all answered)
  const handleHostQuestionEnd = (results: QuestionResults) => {
    setLastResults(results);
    const updated = activeHostSession ? gameEngine.getSession(activeHostSession.pin) : null;
    if (updated) setActiveHostSession(updated);
    setCurrentView('host-results');
  };

  // Host clicks "Next" on Results screen -> Go to Leaderboard
  const handleHostResultsNext = () => {
    if (!activeHostSession) return;
    gameEngine.showLeaderboard(activeHostSession.pin);
    const lb = gameEngine.getLeaderboard(activeHostSession.pin);
    setCurrentLeaderboard(lb);
    setCurrentView('host-leaderboard');
  };

  // Host clicks "Next Question" or "Podium" on Leaderboard
  const handleHostLeaderboardNext = () => {
    if (!activeHostSession) return;
    const res = gameEngine.advanceGame(activeHostSession.pin);
    const updated = gameEngine.getSession(activeHostSession.pin);
    if (updated) setActiveHostSession(updated);

    if ('gameComplete' in res && res.gameComplete) {
      setPodiumData(gameEngine.getPodium(activeHostSession.pin));
      setCurrentLeaderboard(gameEngine.getLeaderboard(activeHostSession.pin));
      setCurrentView('host-podium');
    } else {
      setCurrentView('host-intro');
    }
  };

  // Host finishes podium -> Return to Dashboard
  const handleHostFinishGame = () => {
    if (activeHostSession) {
      // Increment play count
      updateQuiz(activeHostSession.quizId, {
        playCount: (activeHostSession.quiz.playCount || 0) + 1,
      });
      gameEngine.endGame(activeHostSession.pin);
      gameEngine.clearHostSession();
    }
    setActiveHostSession(null);
    setIsHostConsoleOpen(false);
    setCurrentView('dashboard');
  };

  // Host aborts a running game from any stage and returns to the dashboard.
  const handleEndGame = () => {
    if (activeHostSession) {
      gameEngine.endGame(activeHostSession.pin);
      gameEngine.clearHostSession();
    }
    setActiveHostSession(null);
    setIsHostConsoleOpen(false);
    setLastResults(null);
    setCurrentLeaderboard([]);
    setPodiumData([]);
    setCurrentView('dashboard');
  };

  const handleHostViewReport = () => {
    if (!activeHostSession) return;
    const report = gameEngine.getSessionReport(activeHostSession.pin);
    if (report) {
      setPostGameReport(report);
      setCurrentView('host-summary');
      void saveReport(report);
    }
  };

  // Participant submitted an answer
  const handlePlayerAnswerSubmitted = (feedback: PlayerFeedback) => {
    setPlayerFeedback(feedback);
    setCurrentView('player-feedback');
  };

  // Fullscreen game views where host/player don't need the admin navigation bar
  const isGameActiveFullscreen = [
    'editor',
    'join',
    'player-lobby',
    'host-lobby',
    'host-intro',
    'host-question',
    'host-results',
    'host-leaderboard',
    'host-podium',
    'host-summary',
    'self-paced',
    'player-intro',
    'player-question',
    'player-feedback',
    'player-waiting',
    'player-podium',
  ].includes(currentView);

  return (
    <div className="min-h-screen flex flex-col bg-[#46178F] text-white">
      {/* Show admin navbar only on Dashboard or Editor preview */}
      {!isGameActiveFullscreen && (
        <Navbar
          currentView={currentView === 'player-lobby' ? 'join' : (currentView as 'dashboard' | 'editor' | 'join')}
          onNavigate={(view) => {
            if (view === 'preview') return;
            setCurrentView(view);
          }}
          onOpenLogin={() => setIsLoginModalOpen(true)}
          onOpenAccount={() => setIsAccountModalOpen(true)}
          onCreateNewQuiz={handleCreateNewQuiz}
        />
      )}

      {/* Main View Router */}
      <main className="flex-1">
        {currentView === 'dashboard' && (
          <AdminDashboard
            onEditQuiz={handleEditQuiz}
            onPreviewQuiz={handlePreviewQuiz}
            onCreateNewQuiz={handleCreateNewQuiz}
            onHostQuiz={handleHostQuiz}
          />
        )}

        {currentView === 'editor' && editingQuiz && (
          <QuizEditor
            quiz={editingQuiz}
            onSave={handleSaveQuiz}
            onSaveAsCopy={(copySource) => {
              const copied = createQuiz({
                ...copySource,
                title: `${copySource.title} (Copy)`,
              });
              setEditingQuiz(copied);
            }}
            onCancel={() => {
              setEditingQuiz(null);
              setCurrentView('dashboard');
            }}
            onPreview={handlePreviewQuiz}
          />
        )}

        {/* DEFAULT & DEDICATED PLAYER JOIN SCREEN */}
        {currentView === 'self-paced' && activeChallenge && (
          <SelfPacedQuizScreen
            challenge={activeChallenge}
            onExit={() => {
              setActiveChallenge(null);
              window.history.replaceState({}, '', '/');
              setCurrentView('dashboard');
            }}
          />
        )}

        {currentView === 'join' && (
          <JoinScreen
            onJoinSuccess={handleJoinSuccess}
            onGoToDashboard={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'player-lobby' && activePlayerState && (
          <PlayerLobby
            pin={activePlayerState.pin}
            participant={activePlayerState.participant}
            onLeaveGame={handleLeaveGame}
            onGameStarted={() => {
              setCurrentView('player-intro');
            }}
          />
        )}

        {currentView === 'host-lobby' && activeHostSession && (
          <HostLobby
            session={activeHostSession}
            onStartGame={handleHostStartGame}
            onOpenConsole={() => setIsHostConsoleOpen(true)}
            onCancelGame={handleEndGame}
          />
        )}

        {/* HOST GAMEPLAY VIEWS */}
        {currentView === 'host-intro' && activeHostSession && (
          <QuestionIntroScreen
            questionIndex={activeHostSession.currentQuestionIndex}
            totalQuestions={activeHostSession.quiz.questions.length}
            questionTitle={activeHostSession.quiz.questions[activeHostSession.currentQuestionIndex]?.title || ''}
            isHost={true}
            avatarKeys={Object.values(activeHostSession.participants || {}).map((p) => p.avatar)}
            roundAnnouncement={activeHostSession.roundAnnouncement}
            onIntroComplete={handleHostIntroComplete}
          />
        )}

        {currentView === 'host-question' && activeHostSession && (
          <HostQuestionScreen
            session={activeHostSession}
            onQuestionEnd={handleHostQuestionEnd}
            onOpenConsole={() => setIsHostConsoleOpen(true)}
            onEndGame={handleEndGame}
          />
        )}

        {currentView === 'host-results' && activeHostSession && lastResults && (
          <QuestionResultsScreen
            session={activeHostSession}
            results={lastResults}
            question={activeHostSession.quiz.questions[lastResults.questionIndex]}
            onNext={handleHostResultsNext}
            onSkipLeaderboard={handleHostLeaderboardNext}
            onOpenConsole={() => setIsHostConsoleOpen(true)}
            onEndGame={handleEndGame}
          />
        )}

        {currentView === 'host-leaderboard' && activeHostSession && (
          <LeaderboardScreen
            leaderboard={currentLeaderboard.length > 0 ? currentLeaderboard : gameEngine.getLeaderboard(activeHostSession.pin)}
            onNext={handleHostLeaderboardNext}
            isLastQuestion={activeHostSession.currentQuestionIndex >= activeHostSession.quiz.questions.length - 1}
            onOpenConsole={() => setIsHostConsoleOpen(true)}
            sessionPin={activeHostSession.pin}
            leaderboardVisible={activeHostSession.leaderboardVisible !== false}
            roundSummary={activeHostSession.lastRoundSummary}
            onEndGame={handleEndGame}
            onToggleLeaderboard={() =>
              gameEngine.setLeaderboardVisible(activeHostSession.pin, !(activeHostSession.leaderboardVisible !== false))
            }
            onAdjustScore={(playerId, delta) => {
              const updatedLb = gameEngine.adjustPlayerScore(activeHostSession.pin, playerId, delta);
              setCurrentLeaderboard(updatedLb);
            }}
          />
        )}

        {currentView === 'host-podium' && activeHostSession && (
          <PodiumScreen
            podium={podiumData.length > 0 ? podiumData : gameEngine.getPodium(activeHostSession.pin)}
            allPlayers={currentLeaderboard.length > 0 ? currentLeaderboard : gameEngine.getLeaderboard(activeHostSession.pin)}
            onFinish={handleHostFinishGame}
            onViewReport={handleHostViewReport}
          />
        )}

        {currentView === 'host-summary' && postGameReport && (
          <PostGameReportScreen
            report={postGameReport}
            onReturnToDashboard={handleHostFinishGame}
          />
        )}

        {/* PLAYER GAMEPLAY VIEWS */}
        {currentView === 'player-intro' && activePlayerState && (
          <QuestionIntroScreen
            questionIndex={gameEngine.getSession(activePlayerState.pin)?.currentQuestionIndex || 0}
            totalQuestions={gameEngine.getSession(activePlayerState.pin)?.quiz.questions.length || 1}
            questionTitle=""
            isHost={false}
            avatarKeys={[activePlayerState.participant.avatar]}
            roundAnnouncement={gameEngine.getSession(activePlayerState.pin)?.roundAnnouncement}
            onIntroComplete={() => {
              setCurrentView('player-question');
            }}
          />
        )}

        {currentView === 'player-question' && activePlayerState && (
          <PlayerQuestionScreen
            session={gameEngine.getSession(activePlayerState.pin) || activeHostSession!}
            participant={activePlayerState.participant}
            onAnswerSubmitted={handlePlayerAnswerSubmitted}
          />
        )}

        {currentView === 'player-feedback' && activePlayerState && playerFeedback && (
          <PlayerFeedbackScreen
            feedback={playerFeedback}
            question={
              (gameEngine.getSession(activePlayerState.pin) || activeHostSession)?.quiz.questions[
                (gameEngine.getSession(activePlayerState.pin) || activeHostSession)?.currentQuestionIndex || 0
              ]!
            }
            onContinue={() => {
              setCurrentView('player-waiting');
            }}
          />
        )}

        {currentView === 'player-waiting' && activePlayerState && (
          <div className="fixed inset-0 bg-[#46178F] text-white flex flex-col items-center justify-center p-6 text-center select-none font-sans overflow-hidden">
            <div className="mb-3">
              <FullBodyKahootCharacter
                avatarKey={activePlayerState.participant.avatar}
                size="lg"
                animate={true}
                pose="cheer"
              />
            </div>
            <h2 className="text-3xl font-black mb-2">You're on the scoreboard!</h2>
            <p className="text-purple-200 text-sm max-w-xs font-bold">
              Check the host screen to see how you did!
            </p>
            <div className="mt-6 px-5 py-2 bg-black/25 rounded-2xl border border-white/20 text-sm font-black text-white font-mono">
              Score: {activePlayerState.participant.score.toLocaleString()} pts
            </div>
          </div>
        )}

        {currentView === 'player-podium' && activePlayerState && (
          <PodiumScreen
            podium={podiumData.length > 0 ? podiumData : gameEngine.getPodium(activePlayerState.pin)}
            allPlayers={currentLeaderboard.length > 0 ? currentLeaderboard : gameEngine.getLeaderboard(activePlayerState.pin)}
            onFinish={handleLeaveGame}
          />
        )}
      </main>

      {/* Interactive Quiz Preview Modal */}
      {previewingQuiz && (
        <QuizPreviewModal
          quiz={previewingQuiz}
          isOpen={!!previewingQuiz}
          onClose={() => setPreviewingQuiz(null)}
        />
      )}

      {/* Auth / Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />

      <AccountModal isOpen={isAccountModalOpen} onClose={() => setIsAccountModalOpen(false)} />

      {/* Private host console */}
      {isHostConsoleOpen && activeHostSession && (
        <HostConsole session={activeHostSession} onClose={() => setIsHostConsoleOpen(false)} onEndGame={handleEndGame} />
      )}
    </div>
  );
};

export const App: React.FC = () => {
  const displayPin = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('display')
    : null;
  if (displayPin) {
    return <ProjectorScreen pin={displayPin} />;
  }
  return (
    <AuthProvider>
      <QuizProvider>
        <AppContent />
        <Toaster />
      </QuizProvider>
    </AuthProvider>
  );
};

export default App;
