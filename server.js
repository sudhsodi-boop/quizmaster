import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

app.use(express.json({ limit: '5mb' }));

// In-memory live sessions, self-paced challenges & WebSocket room subscribers
const sessions = new Map(); // pin -> GameSession
const challenges = new Map(); // challengeId -> ChallengeSession
const rooms = new Map();    // pin -> Set<WebSocket>

function broadcastToRoom(pin, event, session) {
  const clients = rooms.get(pin);
  if (!clients) return;
  const payload = JSON.stringify({ pin, event, session });
  for (const ws of clients) {
    if (ws.readyState === 1) {
      ws.send(payload);
    }
  }
}

function sanitizeNickname(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return { valid: false, sanitized: '', error: 'Nickname cannot be empty.' };
  if (trimmed.length > 20) {
    return { valid: false, sanitized: trimmed.slice(0, 20), error: 'Nickname must be 20 characters or less.' };
  }
  const vulgarRegex = /\b(fuck|shit|bitch|asshole|nigger|dick|pussy|cunt)\b/i;
  if (vulgarRegex.test(trimmed)) {
    return { valid: false, sanitized: '', error: 'Please choose an appropriate, friendly nickname.' };
  }
  return { valid: true, sanitized: trimmed };
}

// Health check endpoint for Render
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, activeSessions: sessions.size });
});

// Create or overwrite full session state (Host action)
app.post('/api/sessions', (req, res) => {
  const session = req.body;
  if (!session || !session.pin) {
    return res.status(400).json({ error: 'Invalid session payload.' });
  }
  sessions.set(session.pin, session);
  broadcastToRoom(session.pin, { type: 'SESSION_UPDATE', session }, session);
  res.json({ ok: true, session });
});

// Lookup active session by 6-digit PIN
app.get('/api/sessions/:pin', (req, res) => {
  const session = sessions.get(req.params.pin);
  if (!session) {
    return res.status(404).json({ error: 'Session not found.' });
  }
  res.json({ session });
});

// Host state sync (preserves concurrent player joins/answers/buzzes on server if needed)
app.put('/api/sessions/:pin', (req, res) => {
  const pin = req.params.pin;
  const incoming = req.body?.session;
  const event = req.body?.event;
  if (!incoming || !incoming.pin) {
    return res.status(400).json({ error: 'Invalid session payload.' });
  }

  const existing = sessions.get(pin);
  if (existing) {
    // Merge participants only when in LOBBY so remote joins are never clobbered by stale host state
    if (incoming.status === 'LOBBY' && event?.type !== 'PLAYER_KICKED') {
      incoming.participants = {
        ...existing.participants,
        ...incoming.participants,
      };
    }
    // Preserve buzzes/answers during active question unless host explicitly reset buzzQueue
    if (incoming.status === 'QUESTION_ACTIVE' && event?.type !== 'BUZZ_RESET' && event?.type !== 'QUESTION_STARTED') {
      const qIdx = incoming.currentQuestionIndex;
      if (existing.buzzQueue?.[qIdx]?.length && incoming.buzzQueue) {
        const mergedMap = new Map();
        for (const b of existing.buzzQueue[qIdx]) mergedMap.set(b.playerId, b);
        for (const b of (incoming.buzzQueue[qIdx] || [])) mergedMap.set(b.playerId, b);
        incoming.buzzQueue[qIdx] = Array.from(mergedMap.values()).sort((a, b) => a.buzzedAt - b.buzzedAt);
      }
      if (existing.questionAnswers?.[qIdx] && incoming.questionAnswers) {
        incoming.questionAnswers[qIdx] = {
          ...existing.questionAnswers[qIdx],
          ...incoming.questionAnswers[qIdx],
        };
      }
    }
  }

  sessions.set(pin, incoming);
  broadcastToRoom(pin, event || { type: 'SESSION_UPDATE', session: incoming }, incoming);
  res.json({ ok: true, session: incoming });
});

// Atomic participant join
app.post('/api/sessions/:pin/join', (req, res) => {
  const pin = req.params.pin;
  const session = sessions.get(pin);
  if (!session) {
    return res.status(404).json({ success: false, error: 'Game PIN not found. Please verify the code on the host screen.' });
  }
  if (session.status !== 'LOBBY') {
    return res.status(400).json({ success: false, error: 'This game has already started and is not accepting new players.' });
  }
  if (session.isLocked) {
    return res.status(403).json({ success: false, error: 'This room has been locked by the host.' });
  }

  const maxPlayers = Number(session.maxParticipants) || 0;
  if (maxPlayers > 0 && Object.keys(session.participants || {}).length >= maxPlayers) {
    return res.status(403).json({
      success: false,
      error: `This game is full (maximum ${maxPlayers} players).`,
    });
  }

  const { nickname, avatar } = req.body || {};
  const { valid, sanitized, error } = sanitizeNickname(nickname);
  if (!valid) {
    return res.status(400).json({ success: false, error });
  }

  const existingNames = Object.values(session.participants || {}).map((p) => p.nickname.toLowerCase());
  if (existingNames.includes(sanitized.toLowerCase())) {
    return res.status(409).json({
      success: false,
      error: `The nickname "${sanitized}" is already taken in this room. Please choose another.`,
    });
  }

  const playerId = 'player_' + Math.random().toString(36).substring(2, 9);
  const participant = {
    id: playerId,
    nickname: sanitized,
    avatar: avatar || 'mouse:flower-crown:#06B6D4:#EF4444:#1D4ED8',
    joinedAt: Date.now(),
    score: 0,
    streak: 0,
    isConnected: true,
  };

  if (!session.participants) session.participants = {};
  session.participants[playerId] = participant;

  broadcastToRoom(pin, { type: 'PLAYER_JOINED', participant }, session);
  res.json({ success: true, participant, session });
});

// Atomic participant avatar update
app.post('/api/sessions/:pin/avatar', (req, res) => {
  const session = sessions.get(req.params.pin);
  if (!session) return res.status(404).json({ ok: false });
  const { playerId, avatar } = req.body || {};
  if (!session.participants?.[playerId]) return res.status(404).json({ ok: false });
  session.participants[playerId].avatar = avatar;
  broadcastToRoom(req.params.pin, { type: 'SESSION_UPDATE', session }, session);
  res.json({ ok: true, session });
});

// Atomic participant answer submission sync
app.post('/api/sessions/:pin/answer', (req, res) => {
  const pin = req.params.pin;
  const session = sessions.get(pin);
  if (!session) return res.status(404).json({ ok: false });
  const { playerId, questionIndex, answerRecord, participantUpdate, feedback } = req.body || {};
  if (!session.questionAnswers) session.questionAnswers = {};
  if (!session.questionAnswers[questionIndex]) session.questionAnswers[questionIndex] = {};
  if (!session.questionAnswers[questionIndex][playerId] && answerRecord) {
    session.questionAnswers[questionIndex][playerId] = answerRecord;
  }
  if (participantUpdate && session.participants?.[playerId]) {
    session.participants[playerId] = {
      ...session.participants[playerId],
      ...participantUpdate,
    };
  }
  if (feedback) {
    if (!session.playerFeedback) session.playerFeedback = {};
    session.playerFeedback[playerId] = feedback;
  }
  broadcastToRoom(pin, { type: 'ANSWER_SUBMITTED', playerId, questionIndex }, session);
  res.json({ ok: true, session });
});

// Atomic Music Buzz submission using authoritative server clock for fair ordering!
app.post('/api/sessions/:pin/buzz', (req, res) => {
  const pin = req.params.pin;
  const session = sessions.get(pin);
  if (!session) return res.status(404).json({ success: false, error: 'Session not found.' });
  const { playerId, questionIndex } = req.body || {};
  const participant = session.participants?.[playerId];
  if (!participant) return res.status(404).json({ success: false, error: 'Player not found.' });

  if (!session.buzzQueue) session.buzzQueue = {};
  if (!session.buzzQueue[questionIndex]) session.buzzQueue[questionIndex] = [];

  const existingIdx = session.buzzQueue[questionIndex].findIndex((b) => b.playerId === playerId);
  if (existingIdx !== -1) {
    return res.json({
      success: true,
      position: existingIdx + 1,
      entry: session.buzzQueue[questionIndex][existingIdx],
      session,
    });
  }

  const now = Date.now();
  const startTime = session.questionStartTime || now;
  const entry = {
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

  broadcastToRoom(pin, { type: 'PLAYER_BUZZED', entry, questionIndex }, session);
  res.json({ success: true, position, entry, session });
});

// ------------------------------------------------------------------
// SELF-PACED / OFFLINE CHALLENGE ENDPOINTS
// ------------------------------------------------------------------
app.post('/api/challenges', (req, res) => {
  const challenge = req.body;
  if (!challenge || !challenge.id || !challenge.quiz) {
    return res.status(400).json({ error: 'Invalid challenge payload.' });
  }
  if (!Array.isArray(challenge.entries)) challenge.entries = [];
  challenges.set(challenge.id, challenge);
  res.json({ ok: true, challenge });
});

app.get('/api/challenges/:id', (req, res) => {
  const challenge = challenges.get(req.params.id);
  if (!challenge) {
    return res.status(404).json({ error: 'Offline challenge not found.' });
  }
  res.json({ challenge });
});

app.post('/api/challenges/:id/submit', (req, res) => {
  const challenge = challenges.get(req.params.id);
  if (!challenge) {
    return res.status(404).json({ error: 'Offline challenge not found.' });
  }
  if (challenge.expiresAt && Date.now() > challenge.expiresAt) {
    return res.status(410).json({ error: 'This challenge has expired and is no longer accepting submissions.' });
  }
  const entry = req.body;
  if (!entry || !entry.playerId) {
    return res.status(400).json({ error: 'Invalid entry.' });
  }
  const idx = challenge.entries.findIndex((e) => e.playerId === entry.playerId);
  if (idx >= 0) {
    challenge.entries[idx] = entry;
  } else {
    challenge.entries.push(entry);
  }
  challenge.entries.sort((a, b) => b.score - a.score || a.completedAt - b.completedAt);
  res.json({ ok: true, challenge });
});

// WebSocket connection per PIN room
wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '/', 'http://localhost');
  const pin = url.searchParams.get('pin');
  if (!pin) {
    ws.close();
    return;
  }

  if (!rooms.has(pin)) rooms.set(pin, new Set());
  rooms.get(pin).add(ws);

  // Send immediate snapshot on connect
  const current = sessions.get(pin);
  if (current) {
    ws.send(JSON.stringify({ pin, event: { type: 'SESSION_UPDATE', session: current }, session: current }));
  }

  ws.on('close', () => {
    const clients = rooms.get(pin);
    if (clients) {
      clients.delete(ws);
      if (clients.size === 0) rooms.delete(pin);
    }
  });
});

// Periodic cleanup of sessions older than 6 hours
setInterval(() => {
  const cutoff = Date.now() - 6 * 60 * 60 * 1000;
  for (const [pin, s] of sessions.entries()) {
    if ((s.createdAt || 0) < cutoff) {
      sessions.delete(pin);
    }
  }
}, 30 * 60 * 1000);

// Serve built Vite SPA in production
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));
app.use((_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`QuizMaster server running on port ${PORT}`);
});
