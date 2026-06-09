const express = require('express');
const { sql, getPool } = require('./db');

const router = express.Router();

const USERNAME_MAX = 50;
const SCORE_MAX = 999999;
const DEFAULT_TOP = 100;
const MAX_TOP = 100;

function validateUsername(name) {
  if (!name || typeof name !== 'string') {
    return 'Username is required.';
  }
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return 'Username cannot be empty.';
  }
  if (trimmed.length > USERNAME_MAX) {
    return 'Username must be at most 50 characters.';
  }
  if (/[<>"'&]/.test(trimmed)) {
    return 'Username contains invalid characters.';
  }
  return null;
}

function validateScore(value, label) {
  if (value === undefined || value === null || typeof value !== 'number') {
    return label + ' is required and must be a number.';
  }
  if (!Number.isInteger(value)) {
    return label + ' must be a whole number.';
  }
  if (value < 0) {
    return label + ' cannot be negative.';
  }
  if (value > SCORE_MAX) {
    return label + ' must be at most ' + SCORE_MAX + '.';
  }
  return null;
}

router.post('/', async (req, res) => {
  try {
    const { username, currentScore, highScore } = req.body;

    const usernameError = validateUsername(username);
    if (usernameError) {
      return res.status(400).json({ error: usernameError });
    }

    const currentScoreError = validateScore(currentScore, 'currentScore');
    if (currentScoreError) {
      return res.status(400).json({ error: currentScoreError });
    }

    const highScoreError = validateScore(highScore, 'highScore');
    if (highScoreError) {
      return res.status(400).json({ error: highScoreError });
    }

    const pool = await getPool();
    const result = await pool.request()
      .input('username', sql.NVarChar(50), username.trim())
      .input('currentScore', sql.Int, currentScore)
      .input('highScore', sql.Int, highScore)
      .query(
        'INSERT INTO Scores (Username, CurrentScore, HighScore) ' +
        'OUTPUT INSERTED.Id, INSERTED.Username, INSERTED.CurrentScore, ' +
        'INSERTED.HighScore, INSERTED.CreatedAt ' +
        'VALUES (@username, @currentScore, @highScore)'
      );

    res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error('POST /api/scores error:', err.message || err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.get('/', async (req, res) => {
  try {
    let top = parseInt(req.query.top, 10);
    if (!top || top < 1) top = DEFAULT_TOP;
    if (top > MAX_TOP) top = MAX_TOP;

    const pool = await getPool();
    const result = await pool.request()
      .input('top', sql.Int, top)
      .query(
        'SELECT TOP(@top) Id, Username, CurrentScore, HighScore, CreatedAt ' +
        'FROM Scores WITH (NOLOCK) ' +
        'ORDER BY HighScore DESC, CreatedAt ASC'
      );

    res.json(result.recordset);
  } catch (err) {
    console.error('GET /api/scores error:', err.message || err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.get('/:username', async (req, res) => {
  try {
    const { username } = req.params;

    const usernameError = validateUsername(username);
    if (usernameError) {
      return res.status(400).json({ error: usernameError });
    }

    const pool = await getPool();
    const result = await pool.request()
      .input('username', sql.NVarChar(50), username.trim())
      .query(
        'SELECT TOP 1 Id, Username, CurrentScore, HighScore, CreatedAt ' +
        'FROM Scores ' +
        'WHERE Username = @username ' +
        'ORDER BY HighScore DESC, CreatedAt DESC'
      );

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'No scores found for this user.' });
    }

    res.json(result.recordset[0]);
  } catch (err) {
    console.error('GET /api/scores/:username error:', err.message || err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
