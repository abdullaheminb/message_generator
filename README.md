### Message Generator (Login App)

Minimal Node.js + Express app that authenticates against Firestore via Firebase Admin. Users can log in only if `username`/`password` match and `level === 0`.

## Prerequisites
- Node.js 18+
- A Firebase service account JSON at `secrets/firebase-key.json`
- Firestore collection `users` with fields: `username` (string), `password` (string), `level` (number)

## Setup
```bash
npm install
npm start
```

App runs at `http://localhost:3000`.

## Notes
- `secrets/` is excluded from version control.
- Passwords are plain text for demo purposes. For production, use hashing.

