# QuizMaster ⚡

An original, high-performance, real-time live interactive quiz platform built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS**, designed for synchronized classroom, corporate, and gaming experiences.

---

## 🚀 Quick Start (Windows CMD)

To run the application locally on Windows:

```cmd
cd C:\Users\drabp\QuizMaster
npm install
npm run dev
```

The application will start on: **`http://localhost:3000`**

---

## 🔥 Firebase Configuration (Optional)

QuizMaster operates out-of-the-box in **Zero-Config Local Mode** with automatic local state persistence, cross-tab real-time event broadcasting, and rich seed quizzes. 

To connect your own live Firebase project:

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Enable **Authentication** (Email/Password provider).
3. Enable **Cloud Firestore** and **Realtime Database**.
4. Register a Web App in Project Settings.
5. Copy `.env.example` to `.env`:
   ```cmd
   copy .env.example .env
   ```
6. Paste your credentials into `.env`:
   ```env
   VITE_FIREBASE_API_KEY=AIzaSy...
   VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-app-id
   VITE_FIREBASE_STORAGE_BUCKET=your-app.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
   VITE_FIREBASE_APP_ID=1:1234567890:web:...
   VITE_FIREBASE_DATABASE_URL=https://your-app-default-rtdb.firebaseio.com
   ```

---

## 🎮 Phase 2 Live Quiz Flow (How to Test)

1. Open **[http://localhost:3000](http://localhost:3000)** in your primary browser window.
2. On any quiz card on the Admin Dashboard, click the green **Host** button.
3. The **Host Screen** appears with a bold **6-digit Game PIN** and a dynamic **QR Code**.
4. Open a second browser window, tab, or incognito window at **`http://localhost:3000`** and click **Join PIN** (or open `http://localhost:3000/?pin=YOUR_PIN`).
5. Enter a nickname, select an avatar, and click **Enter Game**.
6. **Watch Real-Time Synchronization in Action**:
   - The participant's name card and avatar appear instantly on the Host screen's live masonry grid.
   - The participant counter increments in real time.
   - The Host can click the kick icon on any player card to remove them in real time.
   - The Host can toggle the **Room Lock** switch to prevent new players from joining.
   - Clicking **Start Game** broadcasts an immediate synchronized start signal to all connected participant devices!
