# QuizMaster: Clean-Room Technical Architecture Specification
## Reverse-Engineered Functional Blueprint of Kahoot-Style Interactive Quiz Platforms

---

### Executive Summary & Methodology

This document establishes a comprehensive, clean-room technical architecture for an independent, general-purpose live interactive quiz platform (**QuizMaster**). 

The specification is derived using the **Reverse Engineer Anything (REA)** methodology—a non-destructive, evidence-based reverse-engineering framework. The investigation focuses exclusively on publicly observable functionality, black-box behaviors, protocol shapes, timing dynamics, and user experience paradigms observed across modern live audience quiz systems (such as Kahoot!, Quizizz, and Mentimeter). No private source code, internal proprietary APIs, or protected backend systems were accessed.

The resulting architectural blueprint enables an engineering team to construct a scalable, resilient, server-authoritative, multi-tenant interactive quiz engine from scratch using standard open-source technologies.

---

## 1. Quiz Creation Workflow

The quiz creation subsystem manages the authoring, content structure, media integration, and validation of quiz datasets prior to gameplay.

```mermaid
flowchart LR
    subgraph Authoring["Authoring Environment"]
        Meta["Quiz Metadata Editor\n(Title, Tags, Cover, Privacy)"]
        QB["Question List Builder\n(Drag & Drop Ordering)"]
        QC["Question Configurator\n(Type, Timer, Points, Media)"]
        AC["Answer Authoring\n(Choices, Keys, LaTeX, Explanations)"]
    end

    subgraph Validation["Validation & Storage"]
        Val["Schema & Rule Validator\n(Min 2 choices, 1 correct, char limits)"]
        DB[(PostgreSQL Store\nJSONB Question Bank)]
    end

    Meta --> QB --> QC --> AC --> Val --> DB
```

### 1.1 Metadata and Organization
* **Core Metadata**: Unique UUID, Title (max 120 chars), Description (max 500 chars), Language (ISO 639-1), Visibility status (`PUBLIC`, `PRIVATE`, `ORGANIZATION`), and Category / Tags.
* **Cover Asset**: Primary preview image URL with cropping coordinates and focal-point metadata for multi-device aspect ratios (16:9 desktop, 1:1 mobile cards).

### 1.2 Question Builder Operations
* **List Management**: Reordering questions via drag-and-drop, duplicating existing questions, deleting, and batch importing from question banks.
* **Timing Configuration**: Granular per-question time limits with predefined stepped presets:
  * Fast reflex: `5s`, `10s`
  * Standard: `20s` (default), `30s`
  * Complex problem-solving: `60s`, `90s`, `120s`, `240s`
* **Scoring Weight**: Point multiplier toggles:
  * `STANDARD` (1,000 base points)
  * `DOUBLE` (2,000 base points)
  * `NO_POINTS` (0 base points — used for warm-up, icebreakers, or survey questions)

### 1.3 Media Integration
* **Images**: Direct upload (PNG, JPEG, WebP, GIF) or stock image search (Unsplash API). Support for optional "Reveal Effect" (gradual unmasking of image tiles as the question timer ticks down).
* **Video**: YouTube and Vimeo embed parsing with specific start/end timestamps (`startMs`, `endMs`) for concise video prompts.
* **Audio**: Audio prompt integration (MP3/AAC clips) with waveform preview for listening comprehension quizzes.

### 1.4 Answer Authoring & Mathematical Formula Support
* **Text Limits**: Question title up to 120 characters; Answer choices up to 75 characters (to prevent visual truncation on 4-inch mobile displays).
* **Rich Text & Math**: Markdown syntax and LaTeX mathematical equation rendering (using KaTeX syntax, e.g., `$E = mc^2$`).
* **Correctness Tagging**: Boolean flag per answer choice (`isCorrect: true/false`). Supports single-correct and multi-correct selection rules.
* **Explanations**: Optional post-question explanatory text displayed after the answer reveal to deepen understanding.

### 1.5 Bulk Import / Export Schema
Supports interchange via standard CSV, Excel, or JSON formats:

```json
{
  "$schema": "https://quizmaster.io/schemas/quiz.v1.json",
  "id": "quiz_9f8b2c41-8931-4c55-b467-33a5b3948e21",
  "title": "General Science & Astronomy",
  "visibility": "PUBLIC",
  "questions": [
    {
      "id": "q_01",
      "type": "MULTIPLE_CHOICE",
      "prompt": "What is the primary gas found in the atmosphere of Venus?",
      "timeLimitSeconds": 20,
      "pointMultiplier": 1,
      "media": {
        "type": "IMAGE",
        "url": "https://assets.quizmaster.io/media/venus.webp"
      },
      "options": [
        { "id": "opt_a", "text": "Oxygen", "isCorrect": false },
        { "id": "opt_b", "text": "Carbon Dioxide", "isCorrect": true },
        { "id": "opt_c", "text": "Nitrogen", "isCorrect": false },
        { "id": "opt_d", "text": "Methane", "isCorrect": false }
      ],
      "explanation": "Venus has a thick, toxic atmosphere made up of more than 96% carbon dioxide."
    }
  ]
}
```

---

## 2. Question and Answer Formats

A robust platform must support varied interaction patterns to suit different pedagogical and gamified formats:

| Format Type | User Interaction Pattern | Validation & Evaluation Logic | Display Layout |
| :--- | :--- | :--- | :--- |
| **Classic Multiple Choice (Single Select)** | Player clicks one of 2 to 4 options represented by colored geometric cards. | Correct if selected option `isCorrect === true`. Only one selection permitted; locked immediately on tap. | 4 quadrants (Red Triangle, Blue Diamond, Yellow Circle, Green Square). |
| **Multiple Choice (Multi-Select)** | Player selects 1 to 4 options and presses a dedicated "Submit" button. | Partial or full scoring: Full score only if all correct options selected and no incorrect ones chosen. | 4 quadrants with selection checkmarks and bottom "Submit" button. |
| **True / False** | Binary choice selection. | Single-choice evaluation. Fast reflex question. | 2 horizontal split cards: Blue Diamond (True) / Red Triangle (False). |
| **Type Answer (Short Text)** | Player types answer into a text input field and presses Enter/Submit. | Case-insensitive matching, whitespace trimming, regex normalization, and tolerance for list of pre-configured acceptable synonyms. | Single text box with virtual or physical keyboard trigger. |
| **Puzzle / Sequence Ordering** | Player drags 4 cards into the correct top-to-bottom or left-to-right order and submits. | Sequence matching: Array of option IDs must match authoritative ordered sequence `[0, 1, 2, 3]`. | 4 vertical draggable cards with grip handles. |
| **Slider / Range** | Player slides a numeric slider thumb along a track to specify a value. | Exact or margin-of-error ($\pm \epsilon$) evaluation: Full points for exact match, graduated points within acceptable tolerance interval. | Linear slider with numeric readout and target bounds. |
| **Poll / Survey** | Player selects an option or submits text; no right or wrong answers. | No points calculated ($M=0$). Responses aggregated into real-time bar charts or word clouds. | Full-width options or free-text cloud. |

---

## 3. Host and Participant Interfaces (Split-Horizon UX)

The user experience is divided between the **Host (Display / Presentation Screen)** and the **Participant (Player Controller)**:

```mermaid
flowchart TD
    subgraph HostScreen["Host Display (Big Screen / Projector / Stream)"]
        H1["Header: Question Title + Media Embed"]
        H2["Center Left: Circular Countdown Timer + Audio Sync"]
        H3["Center Right: Live Answers Counter (e.g. 18 / 24 answered)"]
        H4["Bottom: 4 Color Cards with Text & Shapes"]
    end

    subgraph ParticipantScreen["Participant Controller (Mobile / Laptop)"]
        P1["Header: Question Index + Mini Status Indicator"]
        P2["Center/Bottom: 4 Oversized Touch Buttons (Shapes + Colors)"]
        P3["Feedback State: Immediate Fullscreen Green/Red Status + Score"]
    end

    HostScreen -.->|"Visual context on wall / projector"| ParticipantScreen
```

### 3.1 Host / Presentation Display ("Big Screen")
* **Optics & Typography**: Designed for viewing distances of 10 to 50 feet (1080p and 4K displays). Large bold typography (minimum 32pt for options, 48pt for question prompts), high-contrast palettes, and distinct geometric identifiers for accessibility.
* **Accessible Visual Tokens**:
  * Option 1: **Red Triangle** ($\blacktriangle$)
  * Option 2: **Blue Diamond** ($\blacklozenge$)
  * Option 3: **Yellow Circle** ($\CIRCLE$)
  * Option 4: **Green Square** ($\blacksquare$)
* **Dynamic Audio Engine**:
  * Web Audio API synthesized or streamed low-latency sound cues.
  * *Lobby state*: Cheerful, looping background synth/funk track.
  * *Question active*: Tension-building rhythm with tempo pitch-shifted up during the final 5 seconds.
  * *Time up*: Abrupt dramatic sting.
  * *Podium*: Brass trumpet fanfare and confetti sound synthesis.
* **Question Progress HUD**:
  * Circular SVG countdown progress ring with color transitioning from Cyan $\rightarrow$ Amber $\rightarrow$ Crimson.
  * Real-time answer counter displaying the tally of responses received versus total connected players.

### 3.2 Participant Controller ("Mobile First Client")
* **Zero-Install Web App**: Runs in any modern mobile browser without requiring native app installation.
* **Minimalist UI**: During question countdown, the default mode displays only the 4 colored geometric buttons without question text, focusing the user's attention on the shared display (with a host toggle to enable "Show Questions & Answers on Player Devices" for remote learning / Zoom setups).
* **Haptic and Visual Feedback**: Touch feedback on mobile (`navigator.vibrate(50)` on compatible Android devices), instantaneous button depress animation, and input disabling to prevent double submissions.
* **Result Screen HUD**:
  * Full-screen background flash: Emerald Green (`#22C55E`) for correct, Crimson Red (`#EF4444`) for incorrect.
  * Points earned animation: e.g., `+942 pts`.
  * Answer streak display: Animated flame icon with streak count.
  * Contextual standing: "You are in 4th place — 112 points behind 3rd place!"

---

## 4. Game PIN Joining Process

The join workflow facilitates rapid onboarding for up to thousands of simultaneous players with minimal friction.

```mermaid
sequenceDiagram
    autonumber
    actor Player
    participant Client as Participant Browser
    participant Gateway as API Gateway / Router
    participant RoomMgr as Room State Manager
    participant Host as Host Display

    Host->>RoomMgr: Create Game Session (Quiz ID)
    RoomMgr-->>Host: Game PIN: 482 910 + QR Code
    Player->>Client: Open /join?pin=482910
    Client->>Gateway: POST /api/v1/rooms/join (PIN, Nickname)
    Gateway->>RoomMgr: Validate PIN & Nickname
    RoomMgr-->>Gateway: Session OK (playerId, sessionToken)
    Gateway-->>Client: 200 OK + Auth Token
    Client->>Gateway: WS Connect (token, roomId)
    Gateway->>RoomMgr: Register Active WebSocket
    RoomMgr->>Host: WS Event: PLAYER_JOINED (nickname, avatar)
    Host->>Host: Animate Player Name into Lobby Grid
```

### 4.1 PIN Generation and Entropy
* **PIN Format**: 6-digit numeric string formatted as `XXX XXX` for human readability.
* **Entropy & Collision Prevention**: 
  * Active PIN pool maintained in Redis set (`active_pins`).
  * Cryptographically secure pseudo-random number generator (CSPRNG) samples random integers in the range `[100000, 999999]`.
  * Collision check with automatic retry. Upon game termination, PINs are released back into the pool after a 15-minute cool-down period.

### 4.2 Onboarding Stages
1. **PIN Resolution**: Client enters PIN or scans host QR code. Server confirms the game exists and is currently in the `LOBBY` state.
2. **Nickname Sanitization**:
   * Character length: 1 to 20 characters.
   * Multi-language profanity filter using an offline trie-based blocklist.
   * Duplicate resolution: If "Sarah" is taken, client is prompted to pick another name, or automatically given "Sarah (2)" depending on room policy.
3. **Avatar Generation**: Deterministic or selectable SVG avatar (e.g., procedural animal icons or DiceBear avatars).
4. **Session Recovery Token**: The server issues a cryptographically signed HMAC token stored in the player’s `sessionStorage`. If the player accidentally refreshes or switches Wi-Fi networks, the client reconnects automatically without losing score or streak.
5. **Host Lobby Moderation**: Host display renders all player names in an animated masonry grid. Host can hover and click any player's name to kick them, adding their IP/token to the room ban list.

---

## 5. Live Question Synchronization & State Machine

Live synchronization is powered by an authoritative server state machine communicating via persistent WebSockets.

```mermaid
stateDiagram-v2
    [*] --> LOBBY: Host Creates Game
    LOBBY --> STARTING: Host clicks "Start"
    STARTING --> QUESTION_INTRO: 5s Countdown
    QUESTION_INTRO --> QUESTION_ACTIVE: Question & Choices Dispatched
    QUESTION_ACTIVE --> QUESTION_EVALUATION: Timer Expires OR 100% Answered
    QUESTION_EVALUATION --> QUESTION_RESULTS: Reveal Distribution Chart
    QUESTION_RESULTS --> LEADERBOARD: Host clicks "Next"
    LEADERBOARD --> QUESTION_INTRO: Next Question Available
    LEADERBOARD --> PODIUM: Final Question Completed
    PODIUM --> SUMMARY: View Full Analytics Report
    SUMMARY --> [*]
```

### 5.1 Authoritative Phase Transitions

| State | Typical Duration | Server Action | Client (Host / Player) Action |
| :--- | :--- | :--- | :--- |
| `LOBBY` | Indefinite | Listens for player joins; broadcasts join events. | Host displays PIN, QR, and player grid. Player sees waiting screen. |
| `STARTING` | 3 - 5 sec | Broadcasts game start; primes room state. | Both show animated countdown banner ("Get Ready!"). |
| `QUESTION_INTRO` | 3 - 5 sec | Dispatches question prompt text & media URL. | Host reads prompt. Player sees "Question X of Y". |
| `QUESTION_ACTIVE` | 5 - 240 sec | Starts server monotonic countdown. Collects answer payloads. | Host runs visible timer. Player sees clickable shape buttons. |
| `QUESTION_EVALUATION`| 1 sec | Closes submission window; calculates scores and ranks. | Player inputs locked; "Time's Up!" displayed. |
| `QUESTION_RESULTS` | Manual / 10s | Broadcasts answer distribution histogram and correct key. | Host shows bar chart. Player gets individual correct/incorrect card. |
| `LEADERBOARD` | Manual / 15s | Computes Top 5 players and rank deltas. | Host animates rank climbing. Player sees personal standing. |
| `PODIUM` | 30 - 60 sec | Calculates 1st, 2nd, 3rd places and runners-up. | Orchestrated podium fanfare and confetti. |

### 5.2 Anti-Cheat Security Boundary (Information Hiding)
* **Zero Client-Side Answer Leakage**: During `QUESTION_INTRO` and `QUESTION_ACTIVE`, the server payload sent to participants **never** contains the `isCorrect` attribute, option explanations, or internal scoring weights.
* **Payload Dispatched to Player**:
  ```json
  {
    "event": "QUESTION_ACTIVE",
    "questionIndex": 2,
    "timeLimitMs": 20000,
    "startTimestamp": 1730941200150,
    "options": [
      { "id": "opt_a", "color": "RED", "shape": "TRIANGLE" },
      { "id": "opt_b", "color": "BLUE", "shape": "DIAMOND" },
      { "id": "opt_c", "color": "YELLOW", "shape": "CIRCLE" },
      { "id": "opt_d", "color": "GREEN", "shape": "SQUARE" }
    ]
  }
  ```
  The correct answer is revealed to players only after the server state transitions to `QUESTION_RESULTS`.

---

## 6. Timer and Scoring Behavior

QuizMaster implements a mathematically rigorous, server-authoritative scoring engine with network latency compensation.

```mermaid
flowchart TD
    Start["Server Starts Question (T_start)"] --> PlayerTap["Player Clicks Choice at T_client"]
    PlayerTap --> NetTransmit["Network Flight (Latency RTT/2)"]
    NetTransmit --> ServerRecv["Server Receives Payload at T_recv"]
    ServerRecv --> LatencyComp["Compute True Elapsed Time:\nT_response = T_recv - T_start - (RTT / 2)"]
    LatencyComp --> CorrectCheck{"Is Answer Correct?"}
    CorrectCheck -- No --> ZeroScore["Score = 0\nReset Streak to 0"]
    CorrectCheck -- Yes --> FormulaCalc["Apply Decay Formula:\nScore = round((1 - T_response / (2 * T_limit)) * P_max * M)"]
    FormulaCalc --> StreakCheck{"Streak >= 2?"}
    StreakCheck -- Yes --> BonusAdd["Add Streak Bonus (Optional Mode)\nIncrement Streak Count"]
    StreakCheck -- No --> FinalTally["Store Score & Timestamp"]
    BonusAdd --> FinalTally
```

### 6.1 Server-Authoritative Monotonic Clock & Latency Compensation
1. The server records the question start timestamp using a high-precision monotonic clock (`process.hrtime.bigint()` in Node.js or `time.Now()` in Go).
2. During the WebSocket handshake and periodic ping/pong frames, the server computes each client's running round-trip time ($\text{RTT}$).
3. When the answer payload arrives at server time $T_{\text{received}}$, the compensated response time $T_{\text{response}}$ is calculated:
   $$T_{\text{response}} = \max\left(0, \min\left(T_{\text{limit}}, T_{\text{received}} - T_{\text{start}} - \frac{\text{RTT}}{2}\right)\right)$$
4. Any answer arriving after $T_{\text{start}} + T_{\text{limit}} + \Delta_{\text{grace}}$ (where $\Delta_{\text{grace}} \approx 250\text{ms}$ network jitter window) is rejected with a `TIME_EXPIRED` status.

### 6.2 The Classic Scoring Formula
For questions configured with standard points ($P_{\text{max}} = 1,000$ points) and standard multiplier ($M = 1$):

$$\text{Points} = \begin{cases} 
0 & \text{if answer is incorrect} \\
\text{round}\left( \left( 1 - \frac{T_{\text{response}}}{2 \times T_{\text{limit}}} \right) \times P_{\text{max}} \times M \right) & \text{if answer is correct}
\end{cases}$$

#### Key Mathematical Properties of the Formula:
* **Immediate Reflex ($T_{\text{response}} \approx 0$)**: 
  $$\text{Points} = \left(1 - \frac{0}{2 \cdot T_{\text{limit}}}\right) \times 1000 = \mathbf{1,000 \text{ points}}$$
* **Midpoint Response ($T_{\text{response}} = 0.5 \times T_{\text{limit}}$)**:
  $$\text{Points} = \left(1 - \frac{0.5 \cdot T_{\text{limit}}}{2 \cdot T_{\text{limit}}}\right) \times 1000 = (1 - 0.25) \times 1000 = \mathbf{750 \text{ points}}$$
* **Last-Second Answer ($T_{\text{response}} = T_{\text{limit}}$)**:
  $$\text{Points} = \left(1 - \frac{T_{\text{limit}}}{2 \cdot T_{\text{limit}}}\right) \times 1000 = (1 - 0.5) \times 1000 = \mathbf{500 \text{ points}}$$
* **Core Insight**: A participant who answers correctly in the very last millisecond before time expires is guaranteed **at least 50% of the maximum points**. Correctness is heavily prioritized over pure clicking speed.

### 6.3 Game Mode Variations
* **Speed-Decay Mode (Default)**: Formula above applied directly.
* **Accuracy-Only Mode**: Ignores response time entirely. Every correct answer earns a flat $1,000$ points (or 1 point). Ideal for formal testing or high-stakes classrooms.
* **Streak Bonus Mechanics**:
  * Consecutive correct answers increment the player's active streak ($k$).
  * *Modern Standard Rule*: Streak is purely visual (flame counter) to prevent runaway score divergence.
  * *Arcade Bonus Rule (Optional Toggle)*:
    $$\text{Bonus} = \min\left(500, (k - 1) \times 100\right) \quad \text{for } k \ge 2$$
    (Streak 2: +100 pts, Streak 3: +200 pts, Streak 4: +300 pts, Streak 5+: +500 pts max). An incorrect answer immediately resets $k = 0$.

---

## 7. Leaderboard Calculations

Leaderboard computation occurs at the close of every question round, processing real-time rank updates, tie-breaking, and climbing metrics.

```mermaid
flowchart LR
    Scores["Player Round Deltas\n(Correctness, Time, Score)"] --> RedisZSet["Redis Sorted Set\nKey: room:{id}:leaderboard\nMember: playerId\nScore: CumulativeScore"]
    RedisZSet --> TieBreaker["Tie-Breaker Logic:\n1. Total Score (Desc)\n2. Total Time Elapsed (Asc)\n3. Join Order"]
    TieBreaker --> DiffEngine["Rank Difference Engine:\nDelta = PreviousRank - CurrentRank"]
    DiffEngine --> HostBroadcast["Host: Top 5 Animation"]
    DiffEngine --> PlayerBroadcast["Player: Personal Standing Card"]
```

### 7.1 In-Memory Ranking Data Structure
* **Redis Sorted Set (`ZSET`)**: Provides $O(\log N)$ updates and $O(\log N + M)$ range retrieval for leaderboard queries.
  * Score value encoded as fixed-point composite number or maintained with a companion cumulative time hash:
    $$\text{CompoundScore} = \text{Points} + \left(1 - \frac{\text{TotalResponseTimeSeconds}}{100,000}\right)$$
    This natively handles tie-breaking: when two players have the exact same point total, the player who answered faster in aggregate retains the higher rank.

### 7.2 Rank Delta & Climbing Dynamics
* For every player $i$, track $R_{t-1}(i)$ (rank after previous question) and $R_t(i)$ (rank after current question).
* **Climbing Velocity**:
  $$\Delta_{\text{rank}}(i) = R_{t-1}(i) - R_t(i)$$
  * $\Delta_{\text{rank}} > 0$: Climbed up the leaderboard (e.g., $+3$ places).
  * $\Delta_{\text{rank}} < 0$: Dropped down.
  * $\Delta_{\text{rank}} = 0$: Maintained position.
* **Badging**:
  * **Highest Climber**: The player with the largest positive $\Delta_{\text{rank}}$ is awarded a special animated badge on the host screen.
  * **On Fire**: The player with the longest unbroken streak of correct answers.

### 7.3 Visual Presentation Stratification
* **Host Screen**: Displays the Top 5 players with smooth animated vertical reordering (using FLIP animation principles). Shows player name, total score, and rank change indicator.
* **Participant Screen**:
  * Top 5 player: "You are in 3rd place! 🔥"
  * Player ranked 6th or lower: Personalized micro-leaderboard showing:
    * Their current rank (e.g., `#14 of 42`)
    * Points to reach the next rank (e.g., `85 points behind Alex`)
    * Current answer streak.

---

## 8. Final Results, Analytics & Reporting

Upon question completion, the platform transitions from live gameplay to post-game celebratory presentation and actionable analytics.

```mermaid
flowchart TD
    EndGame["Final Question Concluded"] --> PodiumSeq["Podium Reveal Sequence\n(3rd Place -> 2nd Place -> 1st Place)"]
    PodiumSeq --> SummaryAgg["Session Analytics Aggregation"]
    
    subgraph Analytics["Post-Game Insights Engine"]
        AccRate["Overall Accuracy %"]
        ToughQ["Toughest Question Finder\n(Lowest correct %, longest avg time)"]
        NeedHelp["Need Help Watchlist\n(Accuracy < 50%)"]
        Dropout["Dropout / Disconnect Rate"]
    end
    
    SummaryAgg --> Analytics
    Analytics --> Export["Data Exporters:\n- XLSX Spreadsheet\n- CSV Data Dump\n- Printable PDF Report"]
```

### 8.1 The Podium Reveal Sequence
The final podium animation is carefully timed to build suspense:
1. **Third Place ($3^{\text{rd}}$)**: Bronze pedestal rises with player nickname, avatar, and total score. Short celebratory chime.
2. **Second Place ($2^{\text{nd}}$)**: Silver pedestal rises to intermediate height.
3. **First Place ($1^{\text{st}}$ Champion)**: Gold pedestal rises to top height accompanied by full brass fanfare, burst of SVG/canvas particle confetti, and champion accolade.
4. **Honorable Mentions**: Runners-up (4th and 5th places) listed below the podium.

### 8.2 Educational & Business Analytics Engine
* **Overall Accuracy Rate**:
  $$\text{Group Accuracy} = \frac{\sum \text{All Correct Answers}}{\sum \text{All Submitted Answers}} \times 100\%$$
* **Toughest Question Detector**: Identifies the question with the lowest accuracy percentage. Evaluates the "distractor distribution" (which incorrect answer choice fooled the most participants).
* **"Need Help" Watchlist**: Highlights participants who achieved less than 50% accuracy for targeted follow-up.
* **"Did Not Finish" (DNF) Analysis**: Flags participants who disconnected or stopped submitting answers mid-game.

### 8.3 Data Export Specification
Exports a multi-sheet spreadsheet (`.xlsx`) or JSON dump:
* **Sheet 1: Overview**: Quiz title, host name, date, total players, average score, group accuracy %.
* **Sheet 2: Final Scores**: Rank, Nickname, Total Score, Correct Answers count, Incorrect Answers count, Average Response Time (ms).
* **Sheet 3: Question Summary**: Question #, Prompt, Correct Answer, % Correct, Choice A count, Choice B count, Choice C count, Choice D count.
* **Sheet 4: Raw Response Matrix**: Granular log of every player's selection on every question, with exact millisecond latency timestamps for forensic audit.

---

## 9. Independent Technical Architecture Blueprint

This section provides the implementation architecture for constructing the **QuizMaster** platform cleanly from scratch.

### 9.1 High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients["Client Tier"]
        HostBrowser["Host Web Client\n(Next.js / React / Tailwind)"]
        PlayerMobile["Participant Mobile Client\n(Vite / React / Canvas)"]
    end

    subgraph Edge["Ingress & Edge Tier"]
        LB["Cloud Load Balancer\n(TLS Termination, HTTP/2, WSS)"]
        StaticCDN["Edge CDN\n(Static Assets, Media)"]
    end

    subgraph Services["Application Services"]
        APIService["REST API Service\n(Fastify / Go Fiber)\nAuth, Quizzes, Reports"]
        WSService["Real-Time Game Gateway\n(Node.js ws / Go Gorilla)\nState Machine, Timers, WS Hub"]
    end

    subgraph StateTier["Data & Cache Tier"]
        RedisCluster[("Redis Cluster\n- Room States\n- Session Tokens\n- Leaderboard ZSets\n- Pub/Sub Channel")]
        PostgresDB[("PostgreSQL Database\n- Users & Auth\n- Quiz & Question Banks\n- Historical Game Reports")]
        S3Bucket[("Object Storage (S3 / GCS)\n- Uploaded Media Assets\n- Exported Reports")]
    end

    HostBrowser & PlayerMobile --> Edge
    Edge --> LB & StaticCDN
    LB --> APIService & WSService
    APIService --> PostgresDB & S3Bucket & RedisCluster
    WSService <--> RedisCluster
    WSService --> PostgresDB
```

### 9.2 Recommended Modern Technology Stack

| Layer | Recommended Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend Framework** | **React / Next.js (TypeScript) + Tailwind CSS** | Component reusability, server-side rendering for marketing/authoring, static client bundling for the fast mobile controller. |
| **Animation & Audio** | **Framer Motion + Canvas-Confetti + Web Audio API** | Fluid 60fps animations for leaderboards, podium, and zero-latency sound synthesis. |
| **Real-time Engine** | **Node.js (Fastify + `ws`) OR Go (`gorilla/websocket`)** | Minimal memory overhead per connection; supports 50,000+ concurrent open WebSockets per node. |
| **In-Memory Store** | **Redis (v7.2+)** | Atomic operations, Pub/Sub for multi-server room broadcasting, Sorted Sets for $O(\log N)$ real-time leaderboard ranking. |
| **Persistent Storage** | **PostgreSQL (v16+) with JSONB** | ACID compliance for billing/users; flexible JSONB schema for diverse question types. |
| **ORM / Query Builder** | **Prisma OR Drizzle ORM** | Type-safe database queries synchronized with TypeScript schemas. |
| **Deployment / Infra** | **Docker + Kubernetes / AWS ECS / Fly.io** | Horizontal scaling of stateless WebSocket worker pods behind sticky load balancers. |

---

### 9.3 Database Schema (PostgreSQL DDL)

```sql
-- Users & Hosts
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quizzes
CREATE TABLE quizzes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    cover_image_url TEXT,
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Questions (Stored with JSONB for flexible options schema)
CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
    sequence_order INT NOT NULL,
    question_type VARCHAR(50) NOT NULL DEFAULT 'MULTIPLE_CHOICE',
    prompt TEXT NOT NULL,
    time_limit_seconds INT NOT NULL DEFAULT 20,
    point_multiplier INT NOT NULL DEFAULT 1,
    media_config JSONB,
    options JSONB NOT NULL,
    explanation TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Game Sessions (Instances of a live game)
CREATE TABLE game_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID REFERENCES quizzes(id),
    host_id UUID REFERENCES users(id),
    pin_code VARCHAR(10) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'LOBBY',
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    analytics_summary JSONB
);

-- Granular Player Answers for Post-Game Analysis
CREATE TABLE player_game_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES game_sessions(id) ON DELETE CASCADE,
    player_id VARCHAR(100) NOT NULL,
    nickname VARCHAR(50) NOT NULL,
    question_id UUID REFERENCES questions(id),
    selected_option_id VARCHAR(100),
    is_correct BOOLEAN NOT NULL,
    response_time_ms INT NOT NULL,
    points_awarded INT NOT NULL,
    streak_at_submission INT NOT NULL,
    submitted_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_game_sessions_pin ON game_sessions(pin_code) WHERE status = 'LOBBY';
CREATE INDEX idx_player_responses_session ON player_game_responses(session_id);
```

---

### 9.4 Real-Time WebSocket Protocol Specification

All WebSocket frames are serialized as JSON messages containing a standard envelope:

```typescript
interface WSMessage<T = any> {
  event: string;
  roomId: string;
  timestamp: number;
  payload: T;
}
```

#### Core Protocol Events

```mermaid
sequenceDiagram
    participant H as Host Client
    participant S as Server State Machine
    participant P as Player Client

    Note over H,P: Question Start Transition
    S->>H: QUESTION_INTRO (questionIndex, prompt, media, duration=5s)
    S->>P: QUESTION_INTRO (questionIndex, duration=5s)
    
    Note over H,P: Active Answering Period
    S->>H: QUESTION_ACTIVE (duration=20s, fullOptions)
    S->>P: QUESTION_ACTIVE (duration=20s, sanitizedOptions)
    
    P->>S: SUBMIT_ANSWER (questionIndex, selectedOptionId, clientTime)
    S-->>P: ACK_SUBMISSION (status="RECORDED")
    S->>H: LIVE_ANSWER_COUNT_UPDATE (answered=14, total=20)
    
    Note over H,P: Round Completion
    S->>H: QUESTION_RESULTS (histogram, correctOptionId)
    S->>P: PLAYER_FEEDBACK (isCorrect, pointsEarned, currentRank, streak)
    
    Note over H,P: Scoreboard
    H->>S: REQUEST_LEADERBOARD
    S->>H: LEADERBOARD_UPDATE (top5Players)
    S->>P: PERSONAL_STANDING (rank, pointsToNextRank)
```

#### Message Schemas

1. **`SUBMIT_ANSWER` (Player $\rightarrow$ Server)**:
   ```json
   {
     "event": "SUBMIT_ANSWER",
     "roomId": "room_482910",
     "timestamp": 1730941205320,
     "payload": {
       "questionId": "q_01",
       "selectedOptionId": "opt_b"
     }
   }
   ```

2. **`PLAYER_FEEDBACK` (Server $\rightarrow$ Player)**:
   ```json
   {
     "event": "PLAYER_FEEDBACK",
     "roomId": "room_482910",
     "timestamp": 1730941220100,
     "payload": {
       "isCorrect": true,
       "pointsAwarded": 924,
       "totalScore": 2840,
       "currentRank": 3,
       "activeStreak": 3,
       "rankDelta": 1,
       "explanation": "Venus has a thick atmosphere of 96% carbon dioxide."
     }
   }
   ```

3. **`LEADERBOARD_UPDATE` (Server $\rightarrow$ Host)**:
   ```json
   {
     "event": "LEADERBOARD_UPDATE",
     "roomId": "room_482910",
     "timestamp": 1730941225000,
     "payload": {
       "leaderboard": [
         { "rank": 1, "nickname": "AstroGeek", "score": 3810, "streak": 4, "rankDelta": 0 },
         { "rank": 2, "nickname": "CosmoGirl", "score": 3490, "streak": 2, "rankDelta": 1 },
         { "rank": 3, "nickname": "NovaStar", "score": 2840, "streak": 3, "rankDelta": 1 },
         { "rank": 4, "nickname": "StarGazer", "score": 2750, "streak": 0, "rankDelta": -2 },
         { "rank": 5, "nickname": "Apollo11", "score": 2100, "streak": 1, "rankDelta": 3 }
       ],
       "highestClimber": { "nickname": "Apollo11", "rankDelta": 3 }
     }
   }
   ```

---

### 9.5 Scalability, Resilience, and Anti-Cheat Protections

1. **Horizontal Scaling with Redis Pub/Sub**:
   * Multiple stateless WebSocket gateway instances run behind a layer 4/7 load balancer with sticky sessions.
   * Redis Pub/Sub channels (keyed by `room:{roomId}:events`) broadcast host state changes across all node instances, allowing players on different physical servers to participate in the same game seamlessly.
2. **Denial of Service & Flood Protection**:
   * Rate-limiting on join endpoints (maximum 5 join attempts per minute per IP).
   * WebSocket message rate limiter (maximum 2 submissions per second per socket). Duplicate answer frames within the same question round are dropped.
3. **Connection Recovery**:
   * Client local storage caches `{ roomId, playerId, sessionToken }`.
   * On socket drop, client reconnects with `RECONNECT` event. Server validates token, matches session state in Redis, and replies with full current state snapshot (remaining timer, active question, answer status).
4. **Anti-Cheat Measures**:
   * No answer keys or evaluation logic in player bundles.
   * Server-side monotonic clock prevents client timestamp spoofing.
   * Profanity filtering and script-tag escaping sanitize all user-submitted text against XSS injection.

---

### Conclusion

This architecture specification outlines a complete, server-authoritative, clean-room design for an interactive multiplayer quiz system. By following the decoupled data models, state-machine transitions, and compensated scoring formulas detailed here, developers can construct an independent, scalable, and fully equivalent platform without relying on proprietary systems.
