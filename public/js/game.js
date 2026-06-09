(function () {
  'use strict';

  const gameArea = document.getElementById('gameArea');
  const overlay = document.getElementById('gameOverlay');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlaySub = document.getElementById('overlaySub');
  const finalScoreEl = document.getElementById('finalScore');
  const finalScoreVal = document.getElementById('finalScoreVal');
  const startBtn = document.getElementById('gameStartBtn');
  const restartBtn = document.getElementById('gameRestartBtn');
  const scoreEl = document.getElementById('score');
  const highScoreEl = document.getElementById('highScore');
  const livesEl = document.getElementById('lives');
  const usernameInput = document.getElementById('usernameInput');
  const usernameField = document.getElementById('usernameField');
  const submitStatus = document.getElementById('submitStatus');
  const leaderboardBody = document.getElementById('leaderboardBody');
  const leaderboardEl = document.getElementById('leaderboard');

  const LS_KEY = 'quicktap_highscore';
  const LS_USER_KEY = 'quicktap_username';
  const INITIAL_TARGET_LIFETIME = 1800;
  const MIN_TARGET_LIFETIME = 500;
  const INITIAL_SIZE = 64;
  const MIN_SIZE = 30;
  const MAX_LIVES = 3;

  let score = 0;
  let highScore = 0;
  let lives = MAX_LIVES;
  let isPlaying = false;
  let targetTimer = null;
  let spawnTimer = null;
  let currentTarget = null;

  function loadHighScore() {
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved !== null) {
        highScore = parseInt(saved, 10) || 0;
      }
    } catch (_) { /* localStorage unavailable */ }
    highScoreEl.textContent = highScore;
  }

  function saveHighScore() {
    try {
      localStorage.setItem(LS_KEY, String(highScore));
    } catch (_) { /* localStorage unavailable */ }
  }

  function loadUsername() {
    try {
      const saved = localStorage.getItem(LS_USER_KEY);
      if (saved) {
        usernameInput.value = saved;
      }
    } catch (_) { /* localStorage unavailable */ }
  }

  function saveUsername(name) {
    try {
      localStorage.setItem(LS_USER_KEY, name);
    } catch (_) { /* localStorage unavailable */ }
  }

  function showStatus(msg, type) {
    submitStatus.textContent = msg;
    submitStatus.className = 'game-overlay__status game-overlay__status--' + type;
    submitStatus.style.display = 'block';
  }

  function hideStatus() {
    submitStatus.style.display = 'none';
  }

  async function submitScore() {
    const username = usernameInput.value.trim();
    if (!username) return;

    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, currentScore: score, highScore: score }),
      });
      if (res.ok) {
        showStatus('Score saved!', 'success');
        loadLeaderboard();
      } else {
        const data = await res.json();
        showStatus(data.error || 'Failed to save score.', 'error');
      }
    } catch (_) {
      showStatus('Could not reach server.', 'error');
    }
  }

  async function loadLeaderboard() {
    leaderboardBody.innerHTML = '<p class="leaderboard__loading">Loading...</p>';
    try {
      const res = await fetch('/api/scores?top=10');
      if (!res.ok) {
        leaderboardBody.innerHTML = '<p class="leaderboard__empty">Could not load scores.</p>';
        return;
      }
      const scores = await res.json();
      renderLeaderboard(scores);
    } catch (_) {
      leaderboardBody.innerHTML = '<p class="leaderboard__empty">Could not load scores.</p>';
    }
  }

  function renderLeaderboard(scores) {
    if (!scores || scores.length === 0) {
      leaderboardBody.innerHTML = '<p class="leaderboard__empty">No scores yet.</p>';
      return;
    }

    const currentUser = usernameInput.value.trim();
    let html = '<table class="leaderboard__table"><thead><tr><th></th><th>Player</th><th>Score</th><th>Date</th></tr></thead><tbody>';
    scores.forEach(function (s, i) {
      const highlight = s.Username === currentUser ? ' class="leaderboard__highlight"' : '';
      const date = new Date(s.CreatedAt).toLocaleDateString();
      html += '<tr' + highlight + '><td class="leaderboard__rank">#' + (i + 1) + '</td><td>' + escapeHtml(s.Username) + '</td><td>' + s.HighScore + '</td><td>' + date + '</td></tr>';
    });
    html += '</tbody></table>';
    leaderboardBody.innerHTML = html;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function updateUI() {
    scoreEl.textContent = score;
    highScoreEl.textContent = highScore;
    renderLives();
  }

  function renderLives() {
    livesEl.innerHTML = '';
    for (let i = 0; i < MAX_LIVES; i++) {
      const span = document.createElement('span');
      span.className = 'heart' + (i >= lives ? ' heart--lost' : '');
      span.textContent = '\u2665';
      livesEl.appendChild(span);
    }
  }

  function getTargetLifetime() {
    return Math.max(MIN_TARGET_LIFETIME, INITIAL_TARGET_LIFETIME - score * 40);
  }

  function getTargetSize() {
    return Math.max(MIN_SIZE, INITIAL_SIZE - score * 2);
  }

  function getSpawnDelay() {
    const delay = 1000 - score * 25;
    return Math.max(350, delay);
  }

  function randomBetween(min, max) {
    return Math.random() * (max - min) + min;
  }

  function getRandomColor() {
    const colors = [
      '#2563eb', '#dc2626', '#d97706', '#059669',
      '#7c3aed', '#db2777', '#0891b2', '#ca8a04',
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  function spawnTarget() {
    if (!isPlaying) return;

    const size = getTargetSize();
    const padding = 8;
    const maxX = gameArea.clientWidth - size - padding * 2;
    const maxY = gameArea.clientHeight - size - padding * 2;

    if (maxX <= 0 || maxY <= 0) return;

    const x = randomBetween(padding, maxX);
    const y = randomBetween(padding + 40, maxY);

    const target = document.createElement('div');
    target.className = 'target';
    target.style.width = size + 'px';
    target.style.height = size + 'px';
    target.style.background = getRandomColor();
    target.style.left = x + 'px';
    target.style.top = y + 'px';
    target.style.boxShadow = '0 4px 14px rgba(0,0,0,0.2)';

    target.addEventListener('click', function onClick(e) {
      e.stopPropagation();
      if (!isPlaying) return;
      hitTarget(target);
    });

    gameArea.appendChild(target);
    currentTarget = target;

    const lifetime = getTargetLifetime();
    targetTimer = setTimeout(function () {
      if (target.parentNode && isPlaying) {
        missTarget(target);
      }
    }, lifetime);
  }

  function hitTarget(target) {
    clearTimeout(targetTimer);
    targetTimer = null;
    target.classList.add('target--popping');
    const remove = function () { target.remove(); };
    target.addEventListener('animationend', remove, { once: true });
    setTimeout(remove, 200);
    score += 1;
    if (score > highScore) {
      highScore = score;
      saveHighScore();
    }
    updateUI();
    currentTarget = null;
    scheduleNext();
  }

  function missTarget(target) {
    target.remove();
    currentTarget = null;
    lives -= 1;
    updateUI();
    if (lives <= 0) {
      gameOver();
    } else {
      scheduleNext();
    }
  }

  function scheduleNext() {
    clearTimeout(spawnTimer);
    spawnTimer = setTimeout(spawnTarget, getSpawnDelay());
  }

  function showOverlay(title, sub, showFinal, showStart, showRestart, showField) {
    overlayTitle.textContent = title;
    overlaySub.textContent = sub;
    finalScoreEl.style.display = showFinal ? 'block' : 'none';
    startBtn.style.display = showStart ? 'inline-block' : 'none';
    restartBtn.style.display = showRestart ? 'inline-block' : 'none';
    usernameField.style.display = showField ? 'block' : 'none';
    hideStatus();
    overlay.classList.remove('game-overlay--hidden');
  }

  function gameOver() {
    isPlaying = false;
    clearTimeout(targetTimer);
    clearTimeout(spawnTimer);
    targetTimer = null;
    spawnTimer = null;
    if (currentTarget) {
      currentTarget.remove();
      currentTarget = null;
    }
    if (score > highScore) {
      highScore = score;
      saveHighScore();
    }
    updateUI();
    finalScoreVal.textContent = score;
    showOverlay('Game Over', 'Nice try! Tap \u201cPlay Again\u201d to go again.', true, false, true, false);
    submitScore();
  }

  function startGame() {
    score = 0;
    lives = MAX_LIVES;
    isPlaying = true;
    clearTimeout(targetTimer);
    clearTimeout(spawnTimer);
    if (currentTarget) {
      currentTarget.remove();
      currentTarget = null;
    }
    updateUI();
    overlay.classList.add('game-overlay--hidden');
    spawnTarget();
  }

  function init() {
    loadHighScore();
    loadUsername();
    renderLives();
    showOverlay('QuickTap', 'Click the targets as fast as you can!', false, true, false, true);
    loadLeaderboard();

    startBtn.addEventListener('click', function () {
      const name = usernameInput.value.trim();
      if (!name) {
        showStatus('Please enter a username.', 'error');
        return;
      }
      saveUsername(name);
      startGame();
    });

    restartBtn.addEventListener('click', startGame);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
