const path = require('path');
const express = require('express');
const session = require('express-session');
const admin = require('firebase-admin');

// Initialize Firebase Admin using the service account key in secrets/firebase-key.json
const serviceAccountPath = path.join(__dirname, 'secrets', 'firebase-key.json');
admin.initializeApp({
  credential: admin.credential.cert(require(serviceAccountPath))
});

const db = admin.firestore();

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Basic in-memory session for demo purposes
app.use(
  session({
    secret: 'replace-this-with-a-secure-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 } // 1 hour
  })
);

// Serve static assets from public
app.use(express.static(path.join(__dirname, 'public')));

// Middleware to protect routes
function requireAuth(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  return res.redirect('/');
}

app.get('/', (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect('/dashboard');
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).send('Username and password are required.');
    }

    const usersRef = db.collection('users');
    const snapshot = await usersRef.where('username', '==', username).limit(1).get();
    if (snapshot.empty) {
      return res.status(401).send('Invalid username or password.');
    }

    const userDoc = snapshot.docs[0];
    const userData = userDoc.data();

    if (userData.password !== password) {
      return res.status(401).send('Invalid username or password.');
    }

    if (userData.level !== 0) {
      return res.status(403).send('Access denied. Your level does not permit login.');
    }

    req.session.user = {
      id: userDoc.id,
      username: userData.username,
      level: userData.level
    };

    return res.redirect('/dashboard');
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).send('Internal server error');
  }
});

app.get('/dashboard', requireAuth, (req, res) => {
  const username = req.session.user.username;
  const funnyWelcome = `Welcome, ${username}! You have successfully infiltrated level 0. Please refrain from feeding the AI after midnight.`;

  res.send(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Dashboard</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif; padding: 2rem; }
          .card { max-width: 560px; margin: 0 auto; background: #fff; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,.08); padding: 2rem; }
          .title { font-size: 1.6rem; margin: 0 0 1rem; }
          .msg { font-size: 1rem; color: #444; }
          .actions { margin-top: 1.5rem; }
          a.btn { display: inline-block; padding: .6rem 1rem; background: #0ea5e9; color: #fff; text-decoration: none; border-radius: 8px; }
          a.btn:hover { background: #0284c7; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1 class="title">🎉 Login successful</h1>
          <p class="msg">${funnyWelcome}</p>
          <div class="actions">
            <a class="btn" href="/logout">Logout</a>
          </div>
        </div>
      </body>
    </html>
  `);
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});


