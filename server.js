import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

app.use(express.json({ limit: '64mb' }));

// Very small in-memory rate limiter (per IP + bucket key).
const rateBuckets = new Map(); // key -> { count, resetAt }
function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

// Coarse write-rate limit for the whole API (reads are unlimited).
app.use('/api', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  const ip = req.ip || 'unknown';
  if (!rateLimit(`api-write:${ip}`, 300, 60 * 1000)) {
    return res.status(429).json({ error: 'Too many requests. Please slow down.' });
  }
  next();
});

// ------------------------------------------------------------------
// Lightweight JSON file store (survives restarts on a persistent disk;
// on ephemeral hosts it simply acts as a warm cache for the process).
// ------------------------------------------------------------------
const DATA_DIR = process.env.QM_DATA_DIR || path.join(__dirname, 'data');
function ensureDataDir() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {
    // Ignored
  }
}
function readJson(name, fallback) {
  try {
    const raw = fs.readFileSync(path.join(DATA_DIR, name), 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
function writeJson(name, data) {
  try {
    ensureDataDir();
    fs.writeFileSync(path.join(DATA_DIR, name), JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.warn('Failed to persist', name, err?.message || err);
  }
}

// In-memory live sessions, self-paced challenges & WebSocket room subscribers
const sessions = new Map(); // pin -> GameSession
const challenges = new Map(); // challengeId -> ChallengeSession
const rooms = new Map();    // pin -> Set<WebSocket>
const roomMeta = new Map(); // pin -> { host, display, player }

// Restore persisted reports on boot
const reports = new Map();
for (const r of readJson('reports.json', [])) {
  if (r && r.id) reports.set(r.id, r);
}

// Server-side recovery drafts (quiz editor autosave). Each draft carries a
// monotonically increasing version so two tabs cannot silently overwrite
// each other.
const drafts = new Map(); // id -> { id, title, questionCount, savedAt, version, quiz }
for (const d of readJson('drafts.json', [])) {
  if (d && d.id) drafts.set(d.id, d);
}

// ------------------------------------------------------------------
// ACCOUNTS, AUTH SESSIONS & INVITATIONS
// ------------------------------------------------------------------
const accounts = new Map(); // accountId -> account
for (const a of readJson('accounts.json', [])) {
  if (a && a.id) accounts.set(a.id, a);
}
const authSessions = new Map(); // token -> { id, accountId, createdAt, expiresAt, userAgent }
for (const s of readJson('auth_sessions.json', [])) {
  if (s && s.id) authSessions.set(s.id, s);
}
const invitations = new Map(); // invitationId -> invitation
for (const i of readJson('invitations.json', [])) {
  if (i && i.id) invitations.set(i.id, i);
}

const AUTH_COOKIE = 'qm_auth';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function persistAccounts() {
  writeJson('accounts.json', Array.from(accounts.values()));
}
function persistAuthSessions() {
  writeJson('auth_sessions.json', Array.from(authSessions.values()));
}
function persistInvitations() {
  writeJson('invitations.json', Array.from(invitations.values()));
}

function hashPassword(password, salt) {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { salt: useSalt, hash };
}

function verifyPassword(password, salt, hash) {
  try {
    const test = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, 'hex');
    return test.length === expected.length && crypto.timingSafeEqual(test, expected);
  } catch {
    return false;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(pair.slice(idx + 1).trim());
    } catch {
      out[key] = pair.slice(idx + 1).trim();
    }
  }
  return out;
}

function setAuthCookie(res, token, maxAgeMs) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${AUTH_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(maxAgeMs / 1000)}${secure}`
  );
}

function clearAuthCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${AUTH_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

function publicAccount(account) {
  return {
    id: account.id,
    email: account.email,
    displayName: account.displayName,
    role: account.role,
    disabled: !!account.disabled,
    createdAt: account.createdAt,
  };
}

function currentAuth(req) {
  const token = parseCookies(req)[AUTH_COOKIE];
  if (!token) return null;
  const session = authSessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    authSessions.delete(token);
    persistAuthSessions();
    return null;
  }
  const account = accounts.get(session.accountId);
  if (!account || account.disabled) return null;
  return { account, session, token };
}

function requireAdmin(req, res, next) {
  const auth = currentAuth(req);
  if (!auth || auth.account.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  req.auth = auth;
  next();
}

function newId(prefix) {
  return `${prefix}_${crypto.randomBytes(9).toString('hex')}`;
}

// Very small in-memory rate limiter for credential endpoints.
function createSession(account, req, res) {
  const token = crypto.randomBytes(32).toString('hex');
  const session = {
    id: newId('ses'),
    accountId: account.id,
    token,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
  };
  authSessions.set(token, session);
  persistAuthSessions();
  setAuthCookie(res, token, SESSION_TTL_MS);
  return session;
}

function createAccount({ email, password, displayName, role }) {
  const { salt, hash } = hashPassword(password);
  const account = {
    id: newId('acc'),
    email: String(email).trim().toLowerCase(),
    displayName: String(displayName || email).trim(),
    role: role || 'host',
    salt,
    passwordHash: hash,
    createdAt: Date.now(),
    disabled: false,
  };
  accounts.set(account.id, account);
  persistAccounts();
  return account;
}

// First-host bootstrap from environment (only when no accounts exist yet)
if (accounts.size === 0 && process.env.QM_ADMIN_EMAIL && process.env.QM_ADMIN_PASSWORD) {
  try {
    createAccount({
      email: process.env.QM_ADMIN_EMAIL,
      password: process.env.QM_ADMIN_PASSWORD,
      displayName: process.env.QM_ADMIN_NAME || 'Site Admin',
      role: 'admin',
    });
    console.log('Bootstrapped first admin account from QM_ADMIN_EMAIL.');
  } catch (err) {
    console.warn('Failed to bootstrap admin account:', err?.message || err);
  }
}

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

function getConnectionCounts(pin) {
  const meta = roomMeta.get(pin) || { host: 0, display: 0, player: 0 };
  return {
    total: meta.host + meta.display + meta.player,
    hosts: meta.host,
    displays: meta.display,
    players: meta.player,
  };
}

function broadcastConnectionCounts(pin) {
  const counts = getConnectionCounts(pin);
  const session = sessions.get(pin);
  if (session) {
    session.connectionCounts = counts;
  }
  broadcastToRoom(pin, { type: 'CONNECTION_COUNTS', counts }, session);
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

// Export a live game snapshot (host recovery / save a copy)
app.get('/api/sessions/:pin/export', (req, res) => {
  const session = sessions.get(req.params.pin);
  if (!session) return res.status(404).json({ error: 'Session not found.' });
  res.setHeader('Content-Disposition', `attachment; filename="quizmaster-live-${req.params.pin}.json"`);
  res.json({ format: 'quizmaster-live-v1', exportedAt: new Date().toISOString(), session });
});

// Import a live game snapshot
app.post('/api/live/import', (req, res) => {
  const session = req.body?.session || req.body;
  if (!session || !session.pin || !session.quiz) {
    return res.status(400).json({ error: 'Invalid live game snapshot.' });
  }
  sessions.set(session.pin, session);
  broadcastToRoom(session.pin, { type: 'SESSION_UPDATE', session }, session);
  res.json({ ok: true, session });
});

// ------------------------------------------------------------------
// PERSISTENT GAME REPORTS
// ------------------------------------------------------------------
app.get('/api/reports', (req, res) => {
  const hostId = req.query.hostId;
  const all = Array.from(reports.values())
    .filter((r) => !hostId || r.hostId === hostId)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  res.json({ reports: all });
});

app.post('/api/reports', (req, res) => {
  const report = req.body;
  if (!report || !report.pin) {
    return res.status(400).json({ error: 'Invalid report.' });
  }
  const id = report.id || `rep_${report.pin}_${Date.now()}`;
  const stored = { ...report, id, createdAt: report.createdAt || Date.now() };
  reports.set(id, stored);
  writeJson('reports.json', Array.from(reports.values()));
  res.json({ ok: true, report: stored });
});

app.delete('/api/reports/:id', (req, res) => {
  reports.delete(req.params.id);
  writeJson('reports.json', Array.from(reports.values()));
  res.json({ ok: true });
});

// ------------------------------------------------------------------
// SERVER-SIDE RECOVERY DRAFTS (versioned, conflict-aware)
// ------------------------------------------------------------------
function draftSummary(d) {
  return {
    id: d.id,
    title: d.title,
    questionCount: d.questionCount,
    savedAt: d.savedAt,
    version: d.version,
  };
}

app.get('/api/drafts', (req, res) => {
  const all = Array.from(drafts.values())
    .map(draftSummary)
    .sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
  res.json({ drafts: all });
});

app.get('/api/drafts/:id', (req, res) => {
  const draft = drafts.get(req.params.id);
  if (!draft) return res.status(404).json({ error: 'Draft not found.' });
  res.json({ draft });
});

// Create or update a draft. Send `version` (the version you last read) to
// guarantee you are not overwriting a newer edit from another tab.
app.put('/api/drafts/:id', (req, res) => {
  const id = req.params.id;
  const { quiz, version } = req.body || {};
  if (!quiz || !Array.isArray(quiz.questions)) {
    return res.status(400).json({ error: 'Invalid draft payload.' });
  }
  const existing = drafts.get(id);
  if (existing && typeof version === 'number' && version !== existing.version) {
    return res.status(409).json({
      error: 'This draft was changed in another tab.',
      draft: existing,
    });
  }
  const nextVersion = (existing?.version || 0) + 1;
  const stored = {
    id,
    title: quiz.title || 'Untitled Quiz',
    questionCount: quiz.questions.length,
    savedAt: new Date().toISOString(),
    version: nextVersion,
    quiz,
  };
  drafts.set(id, stored);
  writeJson('drafts.json', Array.from(drafts.values()));
  res.json({ ok: true, draft: draftSummary(stored) });
});

app.delete('/api/drafts/:id', (req, res) => {
  drafts.delete(req.params.id);
  writeJson('drafts.json', Array.from(drafts.values()));
  res.json({ ok: true });
});

// ------------------------------------------------------------------
// AUTH ENDPOINTS
// ------------------------------------------------------------------
app.get('/api/auth/status', (req, res) => {
  res.json({ hasAccounts: accounts.size > 0, inviteOnly: accounts.size > 0 });
});

app.get('/api/auth/me', (req, res) => {
  const auth = currentAuth(req);
  if (!auth) return res.status(401).json({ error: 'Not signed in.' });
  res.json({ account: publicAccount(auth.account), expiresAt: auth.session.expiresAt });
});

app.post('/api/auth/bootstrap', (req, res) => {
  if (accounts.size > 0) {
    return res.status(409).json({ error: 'An account already exists. Ask an admin for an invitation.' });
  }
  const { email, password, displayName } = req.body || {};
  if (!email || !password || String(password).length < 8) {
    return res.status(400).json({ error: 'Email and a password of at least 8 characters are required.' });
  }
  const account = createAccount({ email, password, displayName, role: 'admin' });
  createSession(account, req, res);
  res.json({ account: publicAccount(account) });
});

app.post('/api/auth/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!rateLimit(`login:${ip}`, 10, 5 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many sign-in attempts. Try again in a few minutes.' });
  }
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
  const normalized = String(email).trim().toLowerCase();
  const account = Array.from(accounts.values()).find((a) => a.email === normalized);
  if (!account || account.disabled || !verifyPassword(String(password), account.salt, account.passwordHash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }
  createSession(account, req, res);
  res.json({ account: publicAccount(account) });
});

app.post('/api/auth/logout', (req, res) => {
  const token = parseCookies(req)[AUTH_COOKIE];
  if (token) {
    authSessions.delete(token);
    persistAuthSessions();
  }
  clearAuthCookie(res);
  res.json({ ok: true });
});

app.post('/api/auth/register', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!rateLimit(`register:${ip}`, 10, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many registration attempts. Try again later.' });
  }
  const { email, password, displayName, invitationToken } = req.body || {};
  if (!email || !password || String(password).length < 8) {
    return res.status(400).json({ error: 'Email and a password of at least 8 characters are required.' });
  }
  const normalized = String(email).trim().toLowerCase();
  if (Array.from(accounts.values()).some((a) => a.email === normalized)) {
    return res.status(409).json({ error: 'An account with that email already exists.' });
  }

  if (accounts.size === 0) {
    const account = createAccount({ email, password, displayName, role: 'admin' });
    createSession(account, req, res);
    return res.json({ account: publicAccount(account) });
  }

  const invitation = invitationToken
    ? Array.from(invitations.values()).find((i) => i.token === String(invitationToken))
    : null;
  if (!invitation) {
    return res.status(403).json({ error: 'Registration is invite-only. Ask an admin for an invitation link.' });
  }
  if (invitation.usedAt) {
    return res.status(409).json({ error: 'This invitation has already been used.' });
  }
  if (invitation.expiresAt < Date.now()) {
    return res.status(410).json({ error: 'This invitation has expired.' });
  }
  if (invitation.email && invitation.email !== normalized) {
    return res.status(403).json({ error: 'This invitation was issued for a different email address.' });
  }

  const account = createAccount({ email, password, displayName, role: invitation.role || 'host' });
  invitation.usedAt = Date.now();
  invitation.usedBy = account.id;
  persistInvitations();
  createSession(account, req, res);
  res.json({ account: publicAccount(account) });
});

app.post('/api/auth/password', (req, res) => {
  const auth = currentAuth(req);
  if (!auth) return res.status(401).json({ error: 'Not signed in.' });
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: 'Current password and a new password of at least 8 characters are required.' });
  }
  if (!verifyPassword(String(currentPassword), auth.account.salt, auth.account.passwordHash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  const { salt, hash } = hashPassword(String(newPassword));
  auth.account.salt = salt;
  auth.account.passwordHash = hash;
  persistAccounts();
  for (const [token, session] of authSessions.entries()) {
    if (session.accountId === auth.account.id && token !== auth.token) {
      authSessions.delete(token);
    }
  }
  persistAuthSessions();
  res.json({ ok: true });
});

app.get('/api/auth/sessions', (req, res) => {
  const auth = currentAuth(req);
  if (!auth) return res.status(401).json({ error: 'Not signed in.' });
  const list = Array.from(authSessions.values())
    .filter((s) => s.accountId === auth.account.id && s.expiresAt > Date.now())
    .map((s) => ({
      id: s.id,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      userAgent: s.userAgent,
      current: s.id === auth.session.id,
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json({ sessions: list });
});

app.delete('/api/auth/sessions/:id', (req, res) => {
  const auth = currentAuth(req);
  if (!auth) return res.status(401).json({ error: 'Not signed in.' });
  const target = Array.from(authSessions.values()).find(
    (s) => s.id === req.params.id && s.accountId === auth.account.id
  );
  if (!target) return res.status(404).json({ error: 'Session not found.' });
  authSessions.delete(target.token);
  persistAuthSessions();
  if (target.token === auth.token) clearAuthCookie(res);
  res.json({ ok: true });
});

app.post('/api/auth/recovery-code', (req, res) => {
  const auth = currentAuth(req);
  if (!auth) return res.status(401).json({ error: 'Not signed in.' });
  const code = crypto
    .randomBytes(8)
    .toString('hex')
    .toUpperCase()
    .match(/.{1,4}/g)
    .join('-');
  const { salt, hash } = hashPassword(code);
  auth.account.recoverySalt = salt;
  auth.account.recoveryHash = hash;
  persistAccounts();
  res.json({ code });
});

app.post('/api/auth/recover', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!rateLimit(`recover:${ip}`, 8, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many recovery attempts. Try again later.' });
  }
  const { email, recoveryCode, newPassword } = req.body || {};
  if (!email || !recoveryCode || !newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: 'Email, recovery code and a new password of at least 8 characters are required.' });
  }
  const normalized = String(email).trim().toLowerCase();
  const account = Array.from(accounts.values()).find((a) => a.email === normalized);
  if (!account || !account.recoverySalt || !account.recoveryHash) {
    return res.status(401).json({ error: 'Recovery is not available for that account.' });
  }
  if (!verifyPassword(String(recoveryCode).trim().toUpperCase(), account.recoverySalt, account.recoveryHash)) {
    return res.status(401).json({ error: 'Invalid recovery code.' });
  }
  const { salt, hash } = hashPassword(String(newPassword));
  account.salt = salt;
  account.passwordHash = hash;
  account.recoverySalt = undefined;
  account.recoveryHash = undefined;
  persistAccounts();
  for (const [token, session] of authSessions.entries()) {
    if (session.accountId === account.id) authSessions.delete(token);
  }
  persistAuthSessions();
  createSession(account, req, res);
  res.json({ account: publicAccount(account) });
});

// ---- Invitations (admin only) ----
app.get('/api/invitations', requireAdmin, (req, res) => {
  const list = Array.from(invitations.values()).sort((a, b) => b.createdAt - a.createdAt);
  res.json({ invitations: list });
});

app.post('/api/invitations', requireAdmin, (req, res) => {
  const adminId = req.auth.account.id;
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const createdToday = Array.from(invitations.values()).filter(
    (i) => i.createdBy === adminId && i.createdAt > dayAgo
  ).length;
  if (createdToday >= 20) {
    return res.status(429).json({ error: 'Daily invitation limit reached (20 per day).' });
  }
  const { email, role, workspaceName } = req.body || {};
  const invitation = {
    id: newId('inv'),
    token: crypto.randomBytes(24).toString('hex'),
    email: email ? String(email).trim().toLowerCase() : null,
    role: role === 'admin' ? 'admin' : 'host',
    workspaceName: workspaceName ? String(workspaceName).slice(0, 80) : null,
    createdBy: adminId,
    createdAt: Date.now(),
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    usedAt: null,
    usedBy: null,
  };
  invitations.set(invitation.id, invitation);
  persistInvitations();
  res.json({ invitation });
});

app.delete('/api/invitations/:id', requireAdmin, (req, res) => {
  invitations.delete(req.params.id);
  persistInvitations();
  res.json({ ok: true });
});

// ---- Site-admin oversight ----
app.get('/api/admin/accounts', requireAdmin, (req, res) => {
  const list = Array.from(accounts.values())
    .map(publicAccount)
    .sort((a, b) => a.createdAt - b.createdAt);
  res.json({ accounts: list });
});

app.patch('/api/admin/accounts/:id', requireAdmin, (req, res) => {
  const account = accounts.get(req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found.' });
  const { role, disabled } = req.body || {};
  if (role === 'admin' || role === 'host' || role === 'player') account.role = role;
  if (typeof disabled === 'boolean') account.disabled = disabled;
  persistAccounts();
  if (account.disabled) {
    for (const [token, session] of authSessions.entries()) {
      if (session.accountId === account.id) authSessions.delete(token);
    }
    persistAuthSessions();
  }
  res.json({ account: publicAccount(account) });
});

// ------------------------------------------------------------------
// PRIVATE MEDIA WITH SIGNED GRANTS
// ------------------------------------------------------------------
const MEDIA_DIR = path.join(DATA_DIR, 'media');
function ensureMediaDir() {
  try {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  } catch {
    // Ignored
  }
}
const mediaIndex = new Map(); // id -> { id, mime, bytes, createdAt, ownerId }
for (const m of readJson('media.json', [])) {
  if (m && m.id) mediaIndex.set(m.id, m);
}
function persistMedia() {
  writeJson('media.json', Array.from(mediaIndex.values()));
}
const MEDIA_SECRET = (() => {
  const stored = readJson('secret.json', null);
  if (stored && stored.mediaSecret) return stored.mediaSecret;
  const secret = crypto.randomBytes(32).toString('hex');
  writeJson('secret.json', { mediaSecret: secret });
  return secret;
})();
function signMedia(id, expires) {
  return crypto.createHmac('sha256', MEDIA_SECRET).update(`${id}:${expires}`).digest('hex');
}
function mediaUrl(id, ttlMs = 24 * 60 * 60 * 1000) {
  const expires = Date.now() + ttlMs;
  return `/api/media/${id}?expires=${expires}&sig=${signMedia(id, expires)}`;
}

app.post('/api/media', (req, res) => {
  const auth = currentAuth(req);
  if (accounts.size > 0 && !auth) {
    return res.status(401).json({ error: 'Sign in to upload private media.' });
  }
  const { dataUrl } = req.body || {};
  if (typeof dataUrl !== 'string') {
    return res.status(400).json({ error: 'A data URL is required.' });
  }
  const match = /^data:([^;,]+);base64,(.+)$/s.exec(dataUrl);
  if (!match) return res.status(400).json({ error: 'Only base64 data URLs are supported.' });
  const mime = match[1];
  let buffer;
  try {
    buffer = Buffer.from(match[2], 'base64');
  } catch {
    return res.status(400).json({ error: 'Could not decode the media payload.' });
  }
  if (buffer.length > 8 * 1024 * 1024) {
    return res.status(413).json({ error: 'Media must be 8 MB or smaller.' });
  }
  ensureMediaDir();
  const id = newId('med');
  const ext = mime.includes('png') ? 'png' : mime.includes('jpeg') ? 'jpg' : mime.includes('webp') ? 'webp' : mime.includes('mpeg') ? 'mp3' : 'bin';
  try {
    fs.writeFileSync(path.join(MEDIA_DIR, `${id}.${ext}`), buffer);
  } catch (err) {
    return res.status(500).json({ error: 'Could not store media.' });
  }
  const record = {
    id,
    mime,
    bytes: buffer.length,
    ext,
    createdAt: Date.now(),
    ownerId: auth ? auth.account.id : null,
  };
  mediaIndex.set(id, record);
  persistMedia();
  res.json({ id, url: mediaUrl(id), bytes: buffer.length, mime });
});

app.get('/api/media/:id', (req, res) => {
  const record = mediaIndex.get(req.params.id);
  if (!record) return res.status(404).json({ error: 'Media not found.' });
  const expires = Number(req.query.expires);
  const sig = String(req.query.sig || '');
  if (!expires || !sig || expires < Date.now()) {
    return res.status(403).json({ error: 'This media link has expired.' });
  }
  const expected = signMedia(record.id, expires);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).json({ error: 'Invalid media signature.' });
  }
  const file = path.join(MEDIA_DIR, `${record.id}.${record.ext || 'bin'}`);
  if (!fs.existsSync(file)) return res.status(404).json({ error: 'Media file missing.' });
  res.setHeader('Content-Type', record.mime || 'application/octet-stream');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  fs.createReadStream(file).pipe(res);
});

app.delete('/api/media/:id', (req, res) => {
  const auth = currentAuth(req);
  const record = mediaIndex.get(req.params.id);
  if (!record) return res.status(404).json({ error: 'Media not found.' });
  if (accounts.size > 0) {
    if (!auth) return res.status(401).json({ error: 'Sign in required.' });
    if (auth.account.role !== 'admin' && record.ownerId !== auth.account.id) {
      return res.status(403).json({ error: 'You cannot delete this media.' });
    }
  }
  try {
    fs.unlinkSync(path.join(MEDIA_DIR, `${record.id}.${record.ext || 'bin'}`));
  } catch {
    // Ignore missing file
  }
  mediaIndex.delete(record.id);
  persistMedia();
  res.json({ ok: true });
});

// Limits advertised to the client (single source of truth for the UI).
app.get('/api/limits', (req, res) => {
  res.json({
    maxParticipants: 500,
    maxImageLongEdge: 1600,
    maxMediaBytes: 8 * 1024 * 1024,
    maxBundleBytes: 64 * 1024 * 1024,
    maxAudioBytes: 10 * 1024 * 1024,
    imageCacheBytes: 24 * 1024 * 1024,
    imageCacheEntries: 32,
    imageCacheTtlMs: 10 * 60 * 1000,
    apiWritesPerMinute: 300,
    loginAttemptsPer5Minutes: 10,
    invitationsPerDay: 20,
    authSessionHours: 12,
  });
});

// WebSocket connection per PIN room
wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '/', 'http://localhost');
  const pin = url.searchParams.get('pin');
  const role = url.searchParams.get('role') || 'player';
  if (!pin) {
    ws.close();
    return;
  }

  if (!rooms.has(pin)) rooms.set(pin, new Set());
  rooms.get(pin).add(ws);

  const meta = roomMeta.get(pin) || { host: 0, display: 0, player: 0 };
  if (role === 'host') meta.host++;
  else if (role === 'display') meta.display++;
  else meta.player++;
  roomMeta.set(pin, meta);
  broadcastConnectionCounts(pin);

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
    const m = roomMeta.get(pin);
    if (m) {
      if (role === 'host') m.host = Math.max(0, m.host - 1);
      else if (role === 'display') m.display = Math.max(0, m.display - 1);
      else m.player = Math.max(0, m.player - 1);
      roomMeta.set(pin, m);
    }
    broadcastConnectionCounts(pin);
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
