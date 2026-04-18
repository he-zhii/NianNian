import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { initDb, query, run, getObj } from './db.js';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_telezen_key';

app.use(cors());
app.use(express.json());

// Initialize the database
initDb().then(() => {
  console.log('Database initialized successfully.');
}).catch(err => {
  console.error('Failed to initialize database:', err);
});

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (token == null) return res.status(401).json({ error: 'Unauthorized' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Forbidden' });
    req.user = user;
    next();
  });
};

// Middleware to verify admin
const authenticateAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Login API
app.post('/api/login', async (req, res) => {
  const { id } = req.body;
  
  if (!id) return res.status(400).json({ error: 'ID is required' });

  try {
    const user = await getObj('SELECT * FROM users WHERE id = ?', [id]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Scripts
app.get('/api/scripts', authenticateToken, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const scripts = await query('SELECT * FROM scripts ORDER BY updatedAt DESC');
      res.json(scripts);
    } else {
      const scripts = await query('SELECT * FROM scripts WHERE owner_id = ? ORDER BY updatedAt DESC', [req.user.id]);
      res.json(scripts);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Scripts (Create - Admins can create for anyone, Coaches can create for themselves)
app.post('/api/scripts', authenticateToken, async (req, res) => {
  const { id, title, content, createdAt, updatedAt } = req.body;
  // If user is coach, force owner_id to their own ID, ignoring the payload.
  // If user is admin, allow them to set owner_id, defaults to '000'.
  const owner_id = req.user.role === 'admin' ? (req.body.owner_id || '000') : req.user.id;
  
  try {
    await run(
      'INSERT INTO scripts (id, title, content, owner_id, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)',
      [id, title, content, owner_id, createdAt, updatedAt]
    );
    // return newly inserted back
    const script = await getObj('SELECT * FROM scripts WHERE id = ?', [id]);
    res.status(201).json(script);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT Scripts (Update)
app.put('/api/scripts/:id', authenticateToken, async (req, res) => {
  const scriptId = req.params.id;
  const { title, content, owner_id, updatedAt } = req.body;
  
  try {
    const existing = await getObj('SELECT * FROM scripts WHERE id = ?', [scriptId]);
    if (!existing) return res.status(404).json({ error: 'Script not found' });

    if (req.user.role !== 'admin' && existing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const newOwnerId = (req.user.role === 'admin' && owner_id !== undefined) ? owner_id : existing.owner_id;

    await run(
      'UPDATE scripts SET title = ?, content = ?, owner_id = ?, updatedAt = ? WHERE id = ?',
      [title, content, newOwnerId, updatedAt, scriptId]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Scripts
app.delete('/api/scripts/:id', authenticateToken, async (req, res) => {
  const scriptId = req.params.id;
  try {
    const existing = await getObj('SELECT * FROM scripts WHERE id = ?', [scriptId]);
    if (!existing) return res.status(404).json({ error: 'Script not found' });

    if (req.user.role !== 'admin' && existing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await run('DELETE FROM scripts WHERE id = ?', [scriptId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Preferences
app.get('/api/preferences', authenticateToken, async (req, res) => {
  try {
    const prefs = await getObj('SELECT * FROM preferences WHERE user_id = ?', [req.user.id]);
    if (!prefs) {
      return res.json(null);
    }
    res.json({
        speed: prefs.speed,
        fontSize: prefs.fontSize,
        theme: prefs.theme,
        mode: prefs.mode
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Preferences
app.post('/api/preferences', authenticateToken, async (req, res) => {
  const { speed, fontSize, theme, mode } = req.body;
  try {
    await run(
      'INSERT INTO preferences (user_id, speed, fontSize, theme, mode) VALUES (?, ?, ?, ?, ?) ' +
      'ON CONFLICT(user_id) DO UPDATE SET speed=excluded.speed, fontSize=excluded.fontSize, theme=excluded.theme, mode=excluded.mode',
      [req.user.id, speed, fontSize, theme, mode]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Users (Admin only)
app.get('/api/users', authenticateToken, authenticateAdmin, async (req, res) => {
  try {
    const users = await query('SELECT * FROM users');
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
