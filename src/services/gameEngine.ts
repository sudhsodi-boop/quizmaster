import { GameSession, Participant, GameStatus, GameEvent, QuestionResults, LeaderboardEntry, PodiumEntry, PlayerFeedback, SessionReport, SessionReportQuestion, SessionReportPlayer, BuzzEntry, ChallengeSession, ChallengeEntry } from '../types/game';
import { Quiz } from '../types/quiz';
import { rtdb, isFirebaseConfigured } from './firebase';
import { ref, set, onValue, update, remove, get } from 'firebase/database';

const SESSIONS_STORAGE_KEY_PREFIX = 'qm_session_';
const ACTIVE_PINS_KEY = 'qm_active_pins';

// In-browser BroadcastChannel for zero-latency multi-tab sync
const gameChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window 
  ? new BroadcastChannel('quizmaster_game_bus') 
  : null;

// Helper: Profanity and nickname sanitizer
export function sanitizeNickname(name: string): { valid: boolean; sanitized: string; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, sanitized: '', error: 'Nickname cannot be empty.' };
  }
  if (trimmed.length > 20) {
    return { valid: false, sanitized: trimmed.substring(0, 20), error: 'Nickname must be 20 characters or less.' };
  }
  const vulgarRegex = /\b(fuck|shit|bitch|asshole|nigger|dick|pussy|cunt)\b/i;
  if (vulgarRegex.test(trimmed)) {
    return { valid: false, sanitized: '', error: 'Please choose an appropriate, friendly nickname.' };
  }
  return { valid: true, sanitized: trimmed };
}

// Helper: Normalize typed answers (Unicode NFKC, trim, collapse whitespace, lowercase)
export function normalizeAnswer(value: unknown): string {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

// Helper: Generate unique 6-digit numeric PIN
export function generateGamePIN(): string {
  let pin = '';
  const existingPins = getActivePINs();
  let attempts = 0;

  do {
    pin = Math.floor(100000 + Math.random() * 900000).toString();
    attempts++;
  } while (existingPins.includes(pin) && attempts < 100);

  return pin;
}

function getActivePINs(): string[] {
  try {
    const data = localStorage.getItem(ACTIVE_PINS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function addActivePIN(pin: string) {
  const pins = getActivePINs();
  if (!pins.includes(pin)) {
    pins.push(pin);
    localStorage.setItem(ACTIVE_PINS_KEY, JSON.stringify(pins));
  }
}

function removeActivePIN(pin: string) {
  const pins = getActivePINs().filter((p) => p !== pin);
  localStorage.setItem(ACTIVE_PINS_KEY, JSON.stringify(pins));
}

export const gameEngine = {
  // Create a new Game Session
  createSession(quiz: Quiz, hostId: string): GameSession {
    const pin = generateGamePIN();
    addActivePIN(pin);

    const session: GameSession = {
      pin,
      quizId: quiz.id,
      quizTitle: quiz.title,
      quiz,
      hostId,
      status: 'LOBBY',
      isLocked: false,
      maxParticipants: 0,
      createdAt: Date.now(),
      currentQuestionIndex: 0,
      participants: {},
      hostToken: 'host_' + Math.random().toString(36).slice(2) + Date.now().toString(36),
      displayToken: 'disp_' + Math.random().toString(36).slice(2) + Date.now().toString(36),
      revealMode: false,
      optionsVisible: true,
      leaderboardVisible: false,
      buzzOpen: true,
    };

    // Remember host ownership so a refresh can reclaim the session
    try {
      localStorage.setItem('qm_host_session', JSON.stringify({ pin, hostToken: session.hostToken }));
    } catch {
      // Ignored
    }

    // Save to local storage
    localStorage.setItem(SESSIONS_STORAGE_KEY_PREFIX + pin, JSON.stringify(session));

    // Sync to Render/Node backend server if available
    if (typeof window !== 'undefined') {
      fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(session),
      }).catch(() => {});
    }

    // Sync to Firebase if configured
    if (isFirebaseConfigured && rtdb) {
      try {
        set(ref(rtdb, `sessions/${pin}`), session);
      } catch (err) {
        console.warn('Firebase RTDB set error:', err);
      }
    }

    // Broadcast creation
    this.broadcast(pin, { type: 'SESSION_UPDATE', session });

    return session;
  },

  // Retrieve current session by PIN (sync localStorage cache)
  getSession(pin: string): GameSession | null {
    try {
      const data = localStorage.getItem(SESSIONS_STORAGE_KEY_PREFIX + pin);
      if (!data) return null;
      return JSON.parse(data) as GameSession;
    } catch {
      return null;
    }
  },

  // Fetch session from backend server (falls back to localStorage)
  async fetchSession(pin: string): Promise<GameSession | null> {
    try {
      const res = await fetch(`/api/sessions/${encodeURIComponent(pin)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.session) {
          localStorage.setItem(SESSIONS_STORAGE_KEY_PREFIX + pin, JSON.stringify(data.session));
          return data.session as GameSession;
        }
      } else if (res.status === 404) {
        // Distinguish between Express API 404 ("Session not found.") vs Vite HTML 404
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          return null;
        }
      }
    } catch {
      // Network/local dev fallback
    }
    return this.getSession(pin);
  },

  // Save session state locally, via backend server, and via Firebase
  saveSession(session: GameSession, event?: GameEvent): void {
    localStorage.setItem(SESSIONS_STORAGE_KEY_PREFIX + session.pin, JSON.stringify(session));

    if (typeof window !== 'undefined') {
      fetch(`/api/sessions/${encodeURIComponent(session.pin)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session, event }),
      }).catch(() => {});
    }

    if (isFirebaseConfigured && rtdb) {
      try {
        set(ref(rtdb, `sessions/${session.pin}`), session);
      } catch (err) {
        console.warn('Firebase RTDB save error:', err);
      }
    }

    this.broadcast(session.pin, { type: 'SESSION_UPDATE', session });
  },

  // Participant joins a session
  joinSession(
    pin: string, 
    nickname: string, 
    avatar: string
  ): { success: boolean; participant?: Participant; error?: string } {
    const session = this.getSession(pin);
    if (!session) {
      return { success: false, error: 'Game PIN not found. Please verify the code on the host screen.' };
    }

    if (session.status !== 'LOBBY') {
      return { success: false, error: 'This game has already started and is not accepting new players.' };
    }

    if (session.isLocked) {
      return { success: false, error: 'This room has been locked by the host.' };
    }

    const maxPlayers = Number(session.maxParticipants) || 0;
    if (maxPlayers > 0 && Object.keys(session.participants || {}).length >= maxPlayers) {
      return { success: false, error: `This game is full (maximum ${maxPlayers} players).` };
    }

    const { valid, sanitized, error } = sanitizeNickname(nickname);
    if (!valid) {
      return { success: false, error: error || 'Invalid nickname.' };
    }

    // Check duplicate nickname in room (case-insensitive)
    const existingNames = Object.values(session.participants).map((p) => p.nickname.toLowerCase());
    if (existingNames.includes(sanitized.toLowerCase())) {
      return { success: false, error: `The nickname "${sanitized}" is already taken in this room. Please choose another.` };
    }

    const playerId = 'player_' + Math.random().toString(36).substring(2, 9);
    const participant: Participant = {
      id: playerId,
      nickname: sanitized,
      avatar: avatar || '🦊',
      joinedAt: Date.now(),
      score: 0,
      streak: 0,
      isConnected: true,
    };

    session.participants[playerId] = participant;
    this.saveSession(session);

    // Save session recovery data for reconnects
    sessionStorage.setItem('qm_player_session', JSON.stringify({ pin, playerId, nickname: sanitized }));

    this.broadcast(pin, { type: 'PLAYER_JOINED', participant });
    return { success: true, participant };
  },

  // Async join that works across devices via Render/Node backend, falling back to localStorage
  async joinSessionAsync(
    pin: string,
    nickname: string,
    avatar: string
  ): Promise<{ success: boolean; participant?: Participant; error?: string }> {
    try {
      const res = await fetch(`/api/sessions/${encodeURIComponent(pin)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname, avatar }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success && data.participant && data.session) {
          localStorage.setItem(SESSIONS_STORAGE_KEY_PREFIX + pin, JSON.stringify(data.session));
          sessionStorage.setItem(
            'qm_player_session',
            JSON.stringify({ pin, playerId: data.participant.id, nickname: data.participant.nickname })
          );
          this.broadcast(pin, { type: 'PLAYER_JOINED', participant: data.participant });
          return { success: true, participant: data.participant };
        }
        return { success: false, error: data.error || 'Failed to join game.' };
      }
    } catch {
      // Fallback to localStorage mode when running Vite dev-only without Node backend
    }
    return this.joinSession(pin, nickname, avatar);
  },

  // Recover player session from sessionStorage if still active (local cache)
  reconnectPlayer(): { pin: string; participant: Participant; session: GameSession } | null {
    try {
      const raw = sessionStorage.getItem('qm_player_session');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { pin: string; playerId: string };
      if (!parsed?.pin || !parsed?.playerId) return null;
      const session = this.getSession(parsed.pin);
      if (!session || session.status === 'ENDED') {
        return null;
      }
      const participant = session.participants[parsed.playerId];
      if (!participant) {
        return null;
      }
      return { pin: parsed.pin, participant, session };
    } catch {
      return null;
    }
  },

  // Async reconnect check against backend server
  async reconnectPlayerAsync(): Promise<{ pin: string; participant: Participant; session: GameSession } | null> {
    try {
      const raw = sessionStorage.getItem('qm_player_session');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { pin: string; playerId: string };
      if (!parsed?.pin || !parsed?.playerId) return null;
      const session = await this.fetchSession(parsed.pin);
      if (!session || session.status === 'ENDED') {
        sessionStorage.removeItem('qm_player_session');
        return null;
      }
      const participant = session.participants[parsed.playerId];
      if (!participant) {
        sessionStorage.removeItem('qm_player_session');
        return null;
      }
      return { pin: parsed.pin, participant, session };
    } catch {
      return null;
    }
  },

  clearPlayerSession(): void {
    try {
      sessionStorage.removeItem('qm_player_session');
    } catch {
      // Ignored
    }
  },

  // Update participant avatar in lobby
  updateParticipantAvatar(pin: string, playerId: string, avatar: string): boolean {
    const session = this.getSession(pin);
    if (!session || !session.participants[playerId]) return false;

    session.participants[playerId].avatar = avatar;
    localStorage.setItem(SESSIONS_STORAGE_KEY_PREFIX + pin, JSON.stringify(session));

    if (typeof window !== 'undefined') {
      fetch(`/api/sessions/${encodeURIComponent(pin)}/avatar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, avatar }),
      }).catch(() => {});
    }

    this.broadcast(pin, { type: 'SESSION_UPDATE', session });
    return true;
  },

  // Host kicks a participant
  kickParticipant(pin: string, playerId: string): boolean {
    const session = this.getSession(pin);
    if (!session || !session.participants[playerId]) return false;

    delete session.participants[playerId];
    this.saveSession(session, { type: 'PLAYER_KICKED', playerId });

    this.broadcast(pin, { type: 'PLAYER_KICKED', playerId });
    return true;
  },

  // Toggle room lock
  toggleRoomLock(pin: string): boolean {
    const session = this.getSession(pin);
    if (!session) return false;

    session.isLocked = !session.isLocked;
    this.saveSession(session);
    return session.isLocked;
  },

  // Set maximum participants (0 = unlimited)
  setMaxParticipants(pin: string, maxParticipants: number): boolean {
    const session = this.getSession(pin);
    if (!session) return false;

    const limit = Math.max(0, Math.floor(Number(maxParticipants) || 0));
    const currentCount = Object.keys(session.participants || {}).length;
    if (limit > 0 && limit < currentCount) return false;

    session.maxParticipants = limit;
    this.saveSession(session);
    return true;
  },

  // Host starts the game
  startGame(pin: string): boolean {
    const session = this.getSession(pin);
    if (!session) return false;

    session.status = 'STARTING';
    this.saveSession(session);

    this.broadcast(pin, { type: 'GAME_STARTED' });
    return true;
  },

  // Host ends the game
  endGame(pin: string): void {
    const session = this.getSession(pin);
    if (session) {
      session.status = 'ENDED';
      this.saveSession(session);
      removeActivePIN(pin);
    }
    this.broadcast(pin, { type: 'GAME_ENDED' });
  },

  // Start a question (called by host)
  startQuestion(pin: string, questionIndex: number): boolean {
    const session = this.getSession(pin);
    if (!session) return false;

    const question = session.quiz.questions[questionIndex];
    if (!question) return false;

    const startTimestamp = Date.now();
    session.status = 'QUESTION_ACTIVE';
    session.currentQuestionIndex = questionIndex;
    session.questionStartTime = session.revealMode ? 0 : startTimestamp;
    session.currentQuestionDuration = question.timeLimit;
    session.questionResults = undefined;
    session.playerFeedback = {};
    session.optionsVisible = !session.revealMode;
    session.optionsRevealedAt = session.revealMode ? undefined : startTimestamp;
    session.leaderboardVisible = false;
    session.buzzOpen = true;

    // Detect a new round and announce it on the projector
    const newRound = question.round || null;
    if (newRound && newRound !== session.lastRound) {
      session.roundAnnouncement = newRound;
      session.lastRound = newRound;
    } else {
      session.roundAnnouncement = null;
    }

    // Initialize answer tracking for this question
    if (!session.questionAnswers) {
      session.questionAnswers = {};
    }
    session.questionAnswers[questionIndex] = {};

    if (!session.buzzQueue) {
      session.buzzQueue = {};
    }
    session.buzzQueue[questionIndex] = [];

    this.saveSession(session, { type: 'QUESTION_STARTED', questionIndex, startTimestamp });
    this.broadcast(pin, { type: 'QUESTION_STARTED', questionIndex, startTimestamp });
    return true;
  },

  // Enable/disable two-step reveal (options hidden until the host reveals them)
  setRevealMode(pin: string, enabled: boolean): void {
    const session = this.getSession(pin);
    if (!session) return;
    session.revealMode = enabled;
    session.optionsVisible = !enabled;
    this.saveSession(session);
  },

  // Host reveals the answer options (two-step reveal mode)
  revealOptions(pin: string): boolean {
    const session = this.getSession(pin);
    if (!session) return false;
    const revealedAt = Date.now();
    session.optionsVisible = true;
    session.optionsRevealedAt = revealedAt;
    session.questionStartTime = revealedAt;
    this.saveSession(session, {
      type: 'OPTIONS_REVEALED',
      questionIndex: session.currentQuestionIndex,
      revealedAt,
    });
    this.broadcast(pin, {
      type: 'OPTIONS_REVEALED',
      questionIndex: session.currentQuestionIndex,
      revealedAt,
    });
    return true;
  },

  // Host broadcasts (or hides) the leaderboard on the projector
  setLeaderboardVisible(pin: string, visible: boolean): void {
    const session = this.getSession(pin);
    if (!session) return;
    session.leaderboardVisible = visible;
    this.saveSession(session);
    this.broadcast(pin, { type: 'LEADERBOARD_VISIBILITY', visible });
  },

  // Host controls projector background music
  setMusicState(pin: string, playing: boolean, volume: number, trackUrl?: string): void {
    const session = this.getSession(pin);
    if (!session) return;
    session.musicState = {
      playing,
      volume: Math.max(0, Math.min(1, volume)),
      trackUrl: trackUrl ?? session.quiz.backgroundMusicUrl,
      updatedAt: Date.now(),
    };
    this.saveSession(session);
    this.broadcast(pin, { type: 'MUSIC_STATE', playing, volume, trackUrl: session.musicState.trackUrl });
  },

  // Host announces a round name on the projector
  announceRound(pin: string, round: string): void {
    const session = this.getSession(pin);
    if (!session) return;
    session.roundAnnouncement = round;
    session.lastRound = round;
    this.saveSession(session);
    this.broadcast(pin, { type: 'ROUND_ANNOUNCED', round });
  },

  // Host closes the buzz queue so no further buzzes are accepted
  stopBuzzing(pin: string, questionIndex: number): void {
    const session = this.getSession(pin);
    if (!session) return;
    session.buzzOpen = false;
    this.saveSession(session);
    this.broadcast(pin, { type: 'BUZZ_CLOSED', questionIndex });
  },

  // Host ends a buzz round with no winner
  revealNoWinner(pin: string, questionIndex: number): void {
    const session = this.getSession(pin);
    if (!session) return;
    session.buzzOpen = false;
    this.saveSession(session);
    this.broadcast(pin, { type: 'BUZZ_NO_WINNER', questionIndex });
  },

  // Player sends an ephemeral emoji reaction (shown on the projector)
  sendReaction(pin: string, playerId: string, emoji: string): void {
    const session = this.getSession(pin);
    if (!session) return;
    const participant = session.participants[playerId];
    if (!participant) return;
    const reaction = {
      id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      playerId,
      nickname: participant.nickname,
      emoji: String(emoji).slice(0, 4),
      at: Date.now(),
    };
    const list = session.reactions || [];
    const cutoff = Date.now() - 15000;
    session.reactions = [...list.filter((r) => r.at > cutoff), reaction].slice(-60);
    this.saveSession(session);
    this.broadcast(pin, { type: 'REACTION', reaction });
  },

  // Export the live game as a portable JSON snapshot
  exportSession(pin: string): string | null {
    const session = this.getSession(pin);
    if (!session) return null;
    return JSON.stringify(
      {
        format: 'quizmaster-live-v1',
        exportedAt: new Date().toISOString(),
        session,
      },
      null,
      2
    );
  },

  // Import a previously exported live game snapshot
  importSession(raw: string): GameSession | null {
    try {
      const parsed = JSON.parse(raw);
      const session: GameSession | undefined = parsed?.session ?? parsed;
      if (!session?.pin || !session?.quiz) return null;
      localStorage.setItem(SESSIONS_STORAGE_KEY_PREFIX + session.pin, JSON.stringify(session));
      addActivePIN(session.pin);
      if (typeof window !== 'undefined') {
        fetch('/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(session),
        }).catch(() => {});
      }
      this.broadcast(session.pin, { type: 'SESSION_UPDATE', session });
      return session;
    } catch {
      return null;
    }
  },

  // Reclaim a host session after a page refresh
  async reclaimHostSession(): Promise<GameSession | null> {
    try {
      const raw = localStorage.getItem('qm_host_session');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { pin: string; hostToken: string };
      if (!parsed?.pin) return null;
      const session = await this.fetchSession(parsed.pin);
      if (!session || session.status === 'ENDED') {
        localStorage.removeItem('qm_host_session');
        return null;
      }
      if (session.hostToken && parsed.hostToken && session.hostToken !== parsed.hostToken) {
        return null;
      }
      return session;
    } catch {
      return null;
    }
  },

  clearHostSession(): void {
    try {
      localStorage.removeItem('qm_host_session');
    } catch {
      // Ignored
    }
  },

  // Player hits the buzzer on a Music/Instrumental BUZZ question
  buzzIn(
    pin: string,
    playerId: string,
    questionIndex: number
  ): { success: boolean; position?: number; entry?: BuzzEntry; error?: string } {
    const session = this.getSession(pin);
    if (!session) return { success: false, error: 'Session not found.' };
    if (session.status !== 'QUESTION_ACTIVE') return { success: false, error: 'Question is not active.' };
    if (session.currentQuestionIndex !== questionIndex) return { success: false, error: 'Question index mismatch.' };

    const participant = session.participants[playerId];
    if (!participant) return { success: false, error: 'Player not found.' };

    if (session.buzzOpen === false) {
      return { success: false, error: 'Buzzing is closed for this round.' };
    }

    if (!session.buzzQueue) session.buzzQueue = {};
    if (!session.buzzQueue[questionIndex]) session.buzzQueue[questionIndex] = [];

    const existingIdx = session.buzzQueue[questionIndex].findIndex((b) => b.playerId === playerId);
    if (existingIdx !== -1) {
      return {
        success: true,
        position: existingIdx + 1,
        entry: session.buzzQueue[questionIndex][existingIdx],
      };
    }

    const now = Date.now();
    const startTime = session.questionStartTime || now;
    const entry: BuzzEntry = {
      playerId,
      nickname: participant.nickname,
      avatar: participant.avatar,
      buzzedAt: now,
      reactionMs: Math.max(0, now - startTime),
      status: 'WAITING',
    };

    session.buzzQueue[questionIndex].push(entry);
    session.buzzQueue[questionIndex].sort((a, b) => a.buzzedAt - b.buzzedAt);

    const position = session.buzzQueue[questionIndex].findIndex((b) => b.playerId === playerId) + 1;
    localStorage.setItem(SESSIONS_STORAGE_KEY_PREFIX + pin, JSON.stringify(session));

    if (typeof window !== 'undefined') {
      fetch(`/api/sessions/${encodeURIComponent(pin)}/buzz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, questionIndex }),
      }).catch(() => {});
    }

    this.broadcast(pin, { type: 'PLAYER_BUZZED', entry, questionIndex });
    return { success: true, position, entry };
  },

  // Host adjudicates a participant's buzzed-in verbal answer
  judgeBuzz(
    pin: string,
    questionIndex: number,
    playerId: string,
    isCorrect: boolean
  ): { success: boolean; pointsAwarded: number } {
    const session = this.getSession(pin);
    if (!session) return { success: false, pointsAwarded: 0 };

    const question = session.quiz.questions[questionIndex];
    const participant = session.participants[playerId];
    if (!question || !participant) return { success: false, pointsAwarded: 0 };

    if (!session.buzzQueue) session.buzzQueue = {};
    const queue = session.buzzQueue[questionIndex] || [];
    const entry = queue.find((b) => b.playerId === playerId);
    if (entry) {
      entry.status = isCorrect ? 'CORRECT' : 'WRONG';
    }

    const pointsAwarded = isCorrect ? (question.points > 0 ? question.points : 1000) : 0;

    if (isCorrect) {
      participant.score += pointsAwarded;
      participant.streak = (participant.streak || 0) + 1;
    } else {
      // Apply the configured buzz penalty for an incorrect verbal answer
      const penaltyPct = Math.max(0, Math.min(100, Number(question.buzzPenalty) || 0));
      if (penaltyPct > 0) {
        const base = question.points > 0 ? question.points : 1000;
        const penalty = Math.round((base * penaltyPct) / 100);
        participant.score = Math.max(0, participant.score - penalty);
      }
      participant.streak = 0;
    }

    const reactionMs = entry ? entry.reactionMs : 0;
    participant.lastAnswer = {
      questionId: question.id,
      optionIds: [],
      rawAnswer: isCorrect ? 'BUZZ_CORRECT' : 'BUZZ_WRONG',
      timeElapsed: reactionMs,
      pointsAwarded,
      isCorrect,
    };
    session.participants[playerId] = participant;

    if (!session.questionAnswers) session.questionAnswers = {};
    if (!session.questionAnswers[questionIndex]) session.questionAnswers[questionIndex] = {};
    session.questionAnswers[questionIndex][playerId] = {
      optionIds: [],
      rawAnswer: isCorrect ? 'BUZZ_CORRECT' : 'BUZZ_WRONG',
      timeMs: reactionMs,
      pointsAwarded,
      isCorrect,
    };

    const allParticipants = Object.values(session.participants);
    const sorted = [...allParticipants].sort((a, b) => b.score - a.score);
    const currentRank = sorted.findIndex((p) => p.id === playerId) + 1;
    const prevRank = participant.rank || currentRank;

    if (!session.playerFeedback) session.playerFeedback = {};
    session.playerFeedback[playerId] = {
      isCorrect,
      pointsAwarded,
      totalScore: participant.score,
      currentRank,
      totalPlayers: allParticipants.length,
      activeStreak: participant.streak,
      rankDelta: prevRank - currentRank,
      correctOptionIds: [],
    };

    this.saveSession(session);
    this.broadcast(pin, { type: 'BUZZ_JUDGED', playerId, isCorrect, questionIndex });
    return { success: true, pointsAwarded };
  },

  // Host resets the buzz queue for the current question (e.g., false start or replay clip)
  resetBuzzQueue(pin: string, questionIndex: number): void {
    const session = this.getSession(pin);
    if (!session) return;
    if (!session.buzzQueue) session.buzzQueue = {};
    session.buzzQueue[questionIndex] = [];
    this.saveSession(session, { type: 'BUZZ_RESET', questionIndex });
    this.broadcast(pin, { type: 'BUZZ_RESET', questionIndex });
  },

  // Submit an answer (called by player)
  submitAnswer(
    pin: string,
    playerId: string,
    questionIndex: number,
    optionIds: string[],
    rawAnswer?: string | number | string[]
  ): { success: boolean; feedback?: PlayerFeedback; error?: string } {
    const session = this.getSession(pin);
    if (!session) return { success: false, error: 'Session not found.' };
    if (session.status !== 'QUESTION_ACTIVE') return { success: false, error: 'Question is not active.' };
    if (session.currentQuestionIndex !== questionIndex) return { success: false, error: 'Question index mismatch.' };

    const participant = session.participants[playerId];
    if (!participant) return { success: false, error: 'Player not found.' };

    // Prevent double submission
    if (session.questionAnswers?.[questionIndex]?.[playerId]) {
      return { success: false, error: 'Already submitted.' };
    }

    const question = session.quiz.questions[questionIndex];
    if (!question) return { success: false, error: 'Question not found.' };

    const now = Date.now();
    const startTime = session.questionStartTime || now;
    const timeLimitMs = question.timeLimit * 1000;
    const tResponse = Math.min(Math.max(now - startTime, 0), timeLimitMs);

    // Determine correctness & points multiplier based on question type
    const correctOptionIds = question.options.filter((o) => o.isCorrect).map((o) => o.id);
    let isCorrect = false;
    let isPoll = false;
    let pointsMultiplier = 1;
    let partialCreditFraction = 0;

    if (question.type === 'POLL') {
      isPoll = true;
      isCorrect = true;
      pointsMultiplier = 0;
    } else if (question.type === 'TYPE_ANSWER') {
      const submittedText = normalizeAnswer(rawAnswer ?? optionIds[0] ?? '');
      const accepted = (question.acceptableAnswers && question.acceptableAnswers.length > 0
        ? question.acceptableAnswers
        : question.options.filter((o) => o.isCorrect).map((o) => o.text)
      )
        .map((a) => normalizeAnswer(a))
        .filter(Boolean);
      isCorrect = submittedText.length > 0 && accepted.includes(submittedText);
    } else if (question.type === 'PUZZLE') {
      const expectedOrder = question.options.map((o) => o.id);
      isCorrect =
        optionIds.length === expectedOrder.length &&
        expectedOrder.every((id, idx) => optionIds[idx] === id);
    } else if (question.type === 'SLIDER') {
      const cfg = question.sliderConfig || { min: 0, max: 100, step: 1, correctValue: 50, tolerance: 5 };
      const val = Number(rawAnswer ?? optionIds[0]);
      if (!Number.isNaN(val)) {
        const diff = Math.abs(val - cfg.correctValue);
        if (diff === 0) {
          isCorrect = true;
          pointsMultiplier = 1;
        } else if (diff <= cfg.tolerance) {
          isCorrect = true;
          // Graduated partial credit within tolerance (50%..95%)
          pointsMultiplier = Math.max(0.5, 1 - (diff / (cfg.tolerance + 1)) * 0.5);
        }
      }
    } else if (question.type === 'MULTI_SELECT') {
      const hits = optionIds.filter((id) => correctOptionIds.includes(id)).length;
      const wrong = optionIds.filter((id) => !correctOptionIds.includes(id)).length;
      isCorrect =
        correctOptionIds.length > 0 &&
        hits === correctOptionIds.length &&
        wrong === 0;
      if (question.partialCredit && correctOptionIds.length > 0) {
        const incorrectOptions = Math.max(1, question.options.length - correctOptionIds.length);
        partialCreditFraction = Math.max(
          0,
          hits / correctOptionIds.length - wrong / incorrectOptions
        );
      }
    } else {
      isCorrect = optionIds.length === 1 && correctOptionIds.includes(optionIds[0]);
    }

    // Scoring formula: points = round((1 - T / (2 * T_lim)) * P_max * credit)
    const credit = isCorrect ? pointsMultiplier : partialCreditFraction;
    let pointsAwarded = 0;
    if (!isPoll && question.points > 0 && credit > 0) {
      pointsAwarded = Math.round((1 - tResponse / (2 * timeLimitMs)) * question.points * credit);
      pointsAwarded = Math.max(pointsAwarded, Math.round(question.points * 0.1 * credit));
    }

    // Update participant score and streak
    if (!isPoll) {
      if (pointsAwarded > 0) {
        participant.score += pointsAwarded;
      }
      if (isCorrect) {
        participant.streak = (participant.streak || 0) + 1;
      } else {
        participant.streak = 0;
      }
    }

    participant.lastAnswer = {
      questionId: question.id,
      optionIds,
      rawAnswer,
      timeElapsed: tResponse,
      pointsAwarded,
      isCorrect,
    };

    // Record answer
    if (!session.questionAnswers) session.questionAnswers = {};
    if (!session.questionAnswers[questionIndex]) session.questionAnswers[questionIndex] = {};
    session.questionAnswers[questionIndex][playerId] = {
      optionIds,
      rawAnswer,
      timeMs: tResponse,
      pointsAwarded,
      isCorrect,
    };

    // Calculate current rank (approximate, will be finalized in endQuestion)
    const allParticipants = Object.values(session.participants);
    const sortedByScore = allParticipants.sort((a, b) => b.score - a.score);
    const currentRank = sortedByScore.findIndex((p) => p.id === playerId) + 1;
    const previousRank = participant.rank || currentRank;
    const rankDelta = previousRank - currentRank;

    const feedback: PlayerFeedback = {
      isCorrect,
      isPoll,
      pointsAwarded,
      totalScore: participant.score,
      currentRank,
      totalPlayers: allParticipants.length,
      activeStreak: participant.streak,
      rankDelta,
      correctOptionIds,
    };

    // Store feedback for this player
    if (!session.playerFeedback) session.playerFeedback = {};
    session.playerFeedback[playerId] = feedback;

    // Update participant in session locally
    session.participants[playerId] = participant;
    localStorage.setItem(SESSIONS_STORAGE_KEY_PREFIX + pin, JSON.stringify(session));

    // Atomic answer sync to Render/Node server
    if (typeof window !== 'undefined') {
      fetch(`/api/sessions/${encodeURIComponent(pin)}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId,
          questionIndex,
          answerRecord: session.questionAnswers[questionIndex][playerId],
          participantUpdate: {
            score: participant.score,
            streak: participant.streak,
            lastAnswer: participant.lastAnswer,
          },
          feedback,
        }),
      }).catch(() => {});
    }

    this.broadcast(pin, { type: 'ANSWER_SUBMITTED', playerId, questionIndex });

    return { success: true, feedback };
  },

  // End current question (called by host after timer or all answered)
  endQuestion(pin: string): QuestionResults | null {
    const session = this.getSession(pin);
    if (!session) return null;

    const questionIndex = session.currentQuestionIndex;
    const question = session.quiz.questions[questionIndex];
    if (!question) return null;

    const correctOptionIds = question.options.filter((o) => o.isCorrect).map((o) => o.id);
    const questionAnswers = session.questionAnswers?.[questionIndex] || {};
    const totalPlayers = Object.keys(session.participants).length;
    const totalAnswered = Object.keys(questionAnswers).length;

    // Compute answer distribution
    const answerDistribution: Record<string, number> = {};
    question.options.forEach((opt) => {
      answerDistribution[opt.id] = 0;
    });
    Object.values(questionAnswers).forEach((ans) => {
      ans.optionIds.forEach((optId) => {
        if (answerDistribution[optId] !== undefined) {
          answerDistribution[optId]++;
        }
      });
    });

    // Type-specific aggregates
    let textAnswers: { text: string; isCorrect: boolean; count: number }[] | undefined;
    if (question.type === 'TYPE_ANSWER') {
      const grouped: Record<string, { text: string; isCorrect: boolean; count: number }> = {};
      Object.values(questionAnswers).forEach((ans) => {
        const txt = String(ans.rawAnswer ?? ans.optionIds[0] ?? '').trim();
        if (!txt) return;
        const key = txt.toLowerCase();
        if (!grouped[key]) {
          grouped[key] = { text: txt, isCorrect: ans.isCorrect, count: 0 };
        }
        grouped[key].count++;
      });
      textAnswers = Object.values(grouped).sort((a, b) => b.count - a.count);
    }

    let sliderValues: number[] | undefined;
    let averageSliderValue: number | undefined;
    if (question.type === 'SLIDER') {
      sliderValues = Object.values(questionAnswers)
        .map((ans) => Number(ans.rawAnswer ?? ans.optionIds[0]))
        .filter((v) => !Number.isNaN(v));
      if (sliderValues.length > 0) {
        averageSliderValue = Math.round(
          (sliderValues.reduce((s, v) => s + v, 0) / sliderValues.length) * 10
        ) / 10;
      }
    }

    let puzzleCorrectCount: number | undefined;
    if (question.type === 'PUZZLE') {
      puzzleCorrectCount = Object.values(questionAnswers).filter((a) => a.isCorrect).length;
    }

    let isBuzz: boolean | undefined;
    let buzzWinner: QuestionResults['buzzWinner'] = undefined;
    let buzzQueue: BuzzEntry[] | undefined;
    if (question.type === 'BUZZ') {
      isBuzz = true;
      buzzQueue = session.buzzQueue?.[questionIndex] || [];
      const winnerEntry = buzzQueue.find((b) => b.status === 'CORRECT');
      if (winnerEntry) {
        const winnerAns = questionAnswers[winnerEntry.playerId];
        buzzWinner = {
          playerId: winnerEntry.playerId,
          nickname: winnerEntry.nickname,
          avatar: winnerEntry.avatar,
          reactionMs: winnerEntry.reactionMs,
          pointsAwarded: winnerAns?.pointsAwarded ?? (question.points > 0 ? question.points : 1000),
        };
      } else {
        buzzWinner = null;
      }

      // Ensure every participant has feedback when BUZZ round concludes
      const allP = Object.values(session.participants);
      const sortedP = [...allP].sort((a, b) => b.score - a.score);
      if (!session.playerFeedback) session.playerFeedback = {};
      allP.forEach((p) => {
        if (!session.playerFeedback![p.id]) {
          const rank = sortedP.findIndex((sp) => sp.id === p.id) + 1;
          const prevRank = p.rank || rank;
          session.playerFeedback![p.id] = {
            isCorrect: false,
            pointsAwarded: 0,
            totalScore: p.score,
            currentRank: rank,
            totalPlayers: allP.length,
            activeStreak: p.streak,
            rankDelta: prevRank - rank,
            correctOptionIds: [],
          };
        }
      });
    }

    const results: QuestionResults = {
      questionIndex,
      correctOptionIds,
      answerDistribution,
      totalAnswered: question.type === 'BUZZ' ? (buzzQueue?.length ?? 0) : totalAnswered,
      totalPlayers,
      isPoll: question.type === 'POLL',
      isBuzz,
      buzzWinner,
      buzzQueue,
      textAnswers,
      sliderValues,
      averageSliderValue,
      puzzleCorrectCount,
    };

    // Update leaderboard
    const leaderboard = this._computeLeaderboard(session);

    // Capture a cumulative round summary when this was the last question of a round
    const currentRound = question.round || null;
    const nextQuestion = session.quiz.questions[questionIndex + 1];
    const nextRound = nextQuestion ? nextQuestion.round || null : null;
    const isRoundEnd = !!currentRound && currentRound !== nextRound;
    if (isRoundEnd) {
      if (!session.roundScores) session.roundScores = {};
      const rounds = session.quiz.rounds || [];
      const roundIdx = rounds.indexOf(currentRound);
      const prevRoundName = roundIdx > 0 ? rounds[roundIdx - 1] : undefined;
      const prevSnapshot = prevRoundName ? session.roundScores[prevRoundName] : undefined;
      const snapshot: Record<string, number> = {};
      const entries = Object.values(session.participants)
        .map((p) => {
          snapshot[p.id] = p.score;
          const prev = prevSnapshot?.[p.id] ?? 0;
          return {
            playerId: p.id,
            nickname: p.nickname,
            avatar: p.avatar,
            roundPoints: Math.max(0, p.score - prev),
            totalScore: p.score,
          };
        })
        .sort((a, b) => b.roundPoints - a.roundPoints || b.totalScore - a.totalScore);
      session.roundScores[currentRound] = snapshot;
      session.lastRoundSummary = { round: currentRound, entries };
    } else {
      session.lastRoundSummary = undefined;
    }

    // Store previous leaderboard for rankDelta
    session.previousLeaderboard = session.leaderboard;
    session.leaderboard = leaderboard;
    session.questionResults = results;
    session.status = 'QUESTION_RESULTS';

    this.saveSession(session);
    this.broadcast(pin, { type: 'QUESTION_ENDED', questionIndex, results });

    return results;
  },

  // Internal: compute leaderboard from current session state
  _computeLeaderboard(session: GameSession): LeaderboardEntry[] {
    const participants = Object.values(session.participants);
    const prevLeaderboard = session.leaderboard || [];

    // Sort by score desc, tie-break by total response time asc
    const sorted = participants.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      // Tie-break: sum of response times (less is better)
      const timeA = this._getTotalResponseTime(session, a.id);
      const timeB = this._getTotalResponseTime(session, b.id);
      return timeA - timeB;
    });

    const prevRankMap: Record<string, number> = {};
    prevLeaderboard.forEach((entry) => {
      prevRankMap[entry.playerId] = entry.rank;
    });

    const newEntries: LeaderboardEntry[] = sorted.map((p, idx) => {
      const newRank = idx + 1;
      const prevRank = prevRankMap[p.id] || newRank;
      const rankDelta = prevRank - newRank; // positive = climbed up

      return {
        rank: newRank,
        playerId: p.id,
        nickname: p.nickname,
        avatar: p.avatar,
        score: p.score,
        streak: p.streak,
        rankDelta,
        isOnFire: p.streak >= 3,
      };
    });

    // Mark highest climber
    let maxClimb = 0;
    let highestClimberId: string | null = null;
    newEntries.forEach((entry) => {
      if (entry.rankDelta > maxClimb) {
        maxClimb = entry.rankDelta;
        highestClimberId = entry.playerId;
      }
    });
    if (highestClimberId && maxClimb > 0) {
      const climberEntry = newEntries.find((e) => e.playerId === highestClimberId);
      if (climberEntry) climberEntry.isHighestClimber = true;
    }

    // Update participant ranks
    newEntries.forEach((entry) => {
      if (session.participants[entry.playerId]) {
        session.participants[entry.playerId].rank = entry.rank;
        session.participants[entry.playerId].rankDelta = entry.rankDelta;
      }
    });

    return newEntries;
  },

  // Internal: get total response time for a player across all questions
  _getTotalResponseTime(session: GameSession, playerId: string): number {
    if (!session.questionAnswers) return 0;
    let total = 0;
    Object.values(session.questionAnswers).forEach((qAnswers) => {
      if (qAnswers[playerId]) {
        total += qAnswers[playerId].timeMs;
      }
    });
    return total;
  },

  // Get leaderboard after question ends
  getLeaderboard(pin: string): LeaderboardEntry[] {
    const session = this.getSession(pin);
    if (!session || !session.leaderboard) return [];
    return session.leaderboard;
  },

  // Host adjusts a participant's score manually on the leaderboard
  adjustPlayerScore(pin: string, playerId: string, delta: number): LeaderboardEntry[] {
    const session = this.getSession(pin);
    if (!session || !session.participants[playerId]) return [];
    session.participants[playerId].score = Math.max(0, (session.participants[playerId].score || 0) + delta);
    const leaderboard = this._computeLeaderboard(session);
    session.leaderboard = leaderboard;
    this.saveSession(session, { type: 'LEADERBOARD_READY', leaderboard });
    this.broadcast(pin, { type: 'LEADERBOARD_READY', leaderboard });
    return leaderboard;
  },

  // Show leaderboard screen
  showLeaderboard(pin: string): void {
    const session = this.getSession(pin);
    if (!session) return;
    const leaderboard = session.leaderboard || this._computeLeaderboard(session);
    session.leaderboard = leaderboard;
    session.status = 'LEADERBOARD';
    this.saveSession(session);
    this.broadcast(pin, { type: 'LEADERBOARD_READY', leaderboard });
  },

  // Advance to next question or end game
  advanceGame(pin: string): { nextQuestionIndex: number } | { gameComplete: true } {
    const session = this.getSession(pin);
    if (!session) return { gameComplete: true };

    const nextIndex = session.currentQuestionIndex + 1;
    if (nextIndex >= session.quiz.questions.length) {
      // Game is complete — show podium
      session.status = 'PODIUM';
      const podium = this.getPodium(pin);
      this.saveSession(session);
      this.broadcast(pin, { type: 'PODIUM_READY', podium });
      return { gameComplete: true };
    }

    // Advance to next question intro
    session.status = 'QUESTION_INTRO';
    session.currentQuestionIndex = nextIndex;
    this.saveSession(session);
    return { nextQuestionIndex: nextIndex };
  },

  // Show post-game summary report
  showSummary(pin: string): void {
    const session = this.getSession(pin);
    if (!session) return;
    session.status = 'SUMMARY';
    this.saveSession(session);
  },

  // Generate post-game analytics report
  getSessionReport(pin: string): SessionReport | null {
    const session = this.getSession(pin);
    if (!session) return null;

    const participants = Object.values(session.participants);
    const questions = session.quiz.questions;
    const totalPlayers = participants.length;
    const totalQuestions = questions.length;

    const questionBreakdown: SessionReportQuestion[] = questions.map((q, idx) => {
      const qAnswers = Object.values(session.questionAnswers?.[idx] || {});
      const totalAnswered = qAnswers.length;
      const correctCount = q.type === 'POLL'
        ? totalAnswered
        : qAnswers.filter((a) => a.isCorrect).length;
      const accuracyPct = totalPlayers > 0
        ? Math.round((correctCount / totalPlayers) * 100)
        : 0;
      const avgTimeMs = totalAnswered > 0
        ? Math.round(qAnswers.reduce((sum, a) => sum + a.timeMs, 0) / totalAnswered)
        : 0;

      return {
        index: idx,
        title: q.title,
        type: q.type,
        correctCount,
        totalAnswered,
        accuracyPct,
        avgTimeMs,
      };
    });

    const gradedQuestions = questionBreakdown.filter((q) => q.type !== 'POLL');
    const overallAccuracyPct = gradedQuestions.length > 0
      ? Math.round(gradedQuestions.reduce((s, q) => s + q.accuracyPct, 0) / gradedQuestions.length)
      : 100;

    let toughestQuestion: SessionReport['toughestQuestion'] = null;
    if (gradedQuestions.length > 0) {
      const sortedByHardest = [...gradedQuestions].sort((a, b) => a.accuracyPct - b.accuracyPct);
      const hardest = sortedByHardest[0];
      toughestQuestion = {
        index: hardest.index,
        title: hardest.title,
        accuracyPct: hardest.accuracyPct,
      };
    }

    const leaderboard = session.leaderboard || this._computeLeaderboard(session);
    const playerStandings: SessionReportPlayer[] = leaderboard.map((entry) => {
      let correctCount = 0;
      let totalAnswered = 0;
      let totalTimeMs = 0;
      let gradedAnswered = 0;

      questions.forEach((q, idx) => {
        const ans = session.questionAnswers?.[idx]?.[entry.playerId];
        if (ans) {
          totalAnswered++;
          totalTimeMs += ans.timeMs;
          if (q.type !== 'POLL') {
            gradedAnswered++;
            if (ans.isCorrect) correctCount++;
          }
        }
      });

      const gradedTotal = questions.filter((q) => q.type !== 'POLL').length;
      const accuracyPct = gradedTotal > 0 ? Math.round((correctCount / gradedTotal) * 100) : 100;
      const avgTimeMs = totalAnswered > 0 ? Math.round(totalTimeMs / totalAnswered) : 0;

      return {
        rank: entry.rank,
        playerId: entry.playerId,
        nickname: entry.nickname,
        avatar: entry.avatar,
        score: entry.score,
        correctCount,
        totalAnswered,
        accuracyPct,
        avgTimeMs,
      };
    });

    const needHelpPlayers = playerStandings.filter((p) => p.accuracyPct < 50);
    const dnfCount = playerStandings.filter((p) => p.totalAnswered < Math.ceil(totalQuestions / 2)).length;

    return {
      pin: session.pin,
      quizTitle: session.quizTitle,
      completedAt: new Date().toISOString(),
      totalPlayers,
      totalQuestions,
      overallAccuracyPct,
      dnfCount,
      toughestQuestion,
      needHelpPlayers,
      questionBreakdown,
      playerStandings,
    };
  },

  // ------------------------------------------------------------------
  // SELF-PACED / OFFLINE CHALLENGE METHODS
  // ------------------------------------------------------------------
  createChallenge(quiz: Quiz, expiresAt?: number | null, settings?: ChallengeSession['settings']): ChallengeSession {
    const id = 'ch' + Math.floor(100000 + Math.random() * 900000).toString();
    const challenge: ChallengeSession = {
      id,
      quizId: quiz.id,
      quizTitle: quiz.title,
      quiz,
      createdAt: Date.now(),
      expiresAt: expiresAt || null,
      entries: [],
      settings,
    };
    localStorage.setItem('qm_challenge_' + id, JSON.stringify(challenge));

    if (typeof window !== 'undefined') {
      fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(challenge),
      }).catch(() => {});
    }

    return challenge;
  },

  async fetchChallenge(id: string): Promise<ChallengeSession | null> {
    try {
      const res = await fetch(`/api/challenges/${encodeURIComponent(id)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.challenge) {
          localStorage.setItem('qm_challenge_' + id, JSON.stringify(data.challenge));
          return data.challenge as ChallengeSession;
        }
      }
    } catch {
      // Fallback to localStorage
    }
    try {
      const raw = localStorage.getItem('qm_challenge_' + id);
      return raw ? (JSON.parse(raw) as ChallengeSession) : null;
    } catch {
      return null;
    }
  },

  async submitChallengeEntry(id: string, entry: ChallengeEntry): Promise<ChallengeSession | null> {
    try {
      const res = await fetch(`/api/challenges/${encodeURIComponent(id)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.challenge) {
          localStorage.setItem('qm_challenge_' + id, JSON.stringify(data.challenge));
          return data.challenge as ChallengeSession;
        }
      }
    } catch {
      // Fallback to localStorage
    }

    try {
      const raw = localStorage.getItem('qm_challenge_' + id);
      if (!raw) return null;
      const ch = JSON.parse(raw) as ChallengeSession;
      const idx = ch.entries.findIndex((e) => e.playerId === entry.playerId);
      if (idx >= 0) ch.entries[idx] = entry;
      else ch.entries.push(entry);
      ch.entries.sort((a, b) => b.score - a.score || a.completedAt - b.completedAt);
      localStorage.setItem('qm_challenge_' + id, JSON.stringify(ch));
      return ch;
    } catch {
      return null;
    }
  },

  // Get podium (top 3)
  getPodium(pin: string): PodiumEntry[] {
    const session = this.getSession(pin);
    if (!session) return [];

    const leaderboard = session.leaderboard || this._computeLeaderboard(session);
    return leaderboard
      .slice(0, 3)
      .map((entry) => ({
        rank: entry.rank as 1 | 2 | 3,
        playerId: entry.playerId,
        nickname: entry.nickname,
        avatar: entry.avatar,
        totalScore: entry.score,
      }));
  },

  // Broadcast event across tabs/windows
  broadcast(pin: string, event: GameEvent) {
    if (gameChannel) {
      gameChannel.postMessage({ pin, event });
    }
    // Also trigger window event for same-tab/window listeners
    window.dispatchEvent(new CustomEvent('quizmaster_event_' + pin, { detail: event }));
  },

  // Subscribe to real-time events for a specific game PIN
  subscribe(pin: string, callback: (event: GameEvent, session: GameSession | null) => void, role: 'host' | 'player' | 'display' = 'player'): () => void {
    const handleCustomEvent = (e: Event) => {
      const customEvent = e as CustomEvent<GameEvent>;
      const currentSession = this.getSession(pin);
      callback(customEvent.detail, currentSession);
    };

    const handleChannelMessage = (msg: MessageEvent) => {
      if (msg.data && msg.data.pin === pin) {
        const currentSession = this.getSession(pin);
        callback(msg.data.event, currentSession);
      }
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === SESSIONS_STORAGE_KEY_PREFIX + pin && e.newValue) {
        try {
          const session = JSON.parse(e.newValue) as GameSession;
          callback({ type: 'SESSION_UPDATE', session }, session);
        } catch {
          // Ignored
        }
      }
    };

    window.addEventListener('quizmaster_event_' + pin, handleCustomEvent);
    if (gameChannel) {
      gameChannel.addEventListener('message', handleChannelMessage);
    }
    window.addEventListener('storage', handleStorageEvent);

    // WebSocket connection for cross-device live updates (Render / Node server)
    let ws: WebSocket | null = null;
    let wsClosed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connectWs = () => {
      if (wsClosed || typeof window === 'undefined' || !('WebSocket' in window)) return;
      fetch('/api/health')
        .then((res) => {
          if (wsClosed || !res.ok || !(res.headers.get('content-type') || '').includes('application/json')) {
            return;
          }
          const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
          const wsUrl = `${proto}//${window.location.host}/ws?pin=${encodeURIComponent(pin)}&role=${role}`;
          ws = new WebSocket(wsUrl);
          ws.onmessage = (msg) => {
            try {
              const payload = JSON.parse(msg.data) as { pin?: string; event?: GameEvent; session?: GameSession };
              if (payload?.session && payload.pin === pin) {
                localStorage.setItem(SESSIONS_STORAGE_KEY_PREFIX + pin, JSON.stringify(payload.session));
                callback(payload.event || { type: 'SESSION_UPDATE', session: payload.session }, payload.session);
              }
            } catch {
              // Ignored
            }
          };
          ws.onclose = () => {
            if (!wsClosed) {
              reconnectTimer = setTimeout(connectWs, 3000);
            }
          };
          ws.onerror = () => {
            // Silently handled
          };
        })
        .catch(() => {
          // Local Vite dev mode without Node backend
        });
    };
    connectWs();

    // Firebase Realtime Database listener (if configured)
    let fbUnsubscribe: (() => void) | null = null;
    if (isFirebaseConfigured && rtdb) {
      const sessionRef = ref(rtdb, `sessions/${pin}`);
      fbUnsubscribe = onValue(sessionRef, (snapshot) => {
        if (snapshot.exists()) {
          const session = snapshot.val() as GameSession;
          callback({ type: 'SESSION_UPDATE', session }, session);
        }
      });
    }

    return () => {
      wsClosed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        ws.close();
      }
      window.removeEventListener('quizmaster_event_' + pin, handleCustomEvent);
      if (gameChannel) {
        gameChannel.removeEventListener('message', handleChannelMessage);
      }
      window.removeEventListener('storage', handleStorageEvent);
      if (fbUnsubscribe) {
        fbUnsubscribe();
      }
    };
  },
};
