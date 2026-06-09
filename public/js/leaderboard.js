(function () {
  'use strict';

  const REFRESH_INTERVAL = 5 * 60 * 1000;

  const lbBody = document.getElementById('lbBody');
  const lbLoading = document.getElementById('lbLoading');
  const lbError = document.getElementById('lbError');
  const lbTimestamp = document.getElementById('lbTimestamp');
  const lbRefresh = document.getElementById('lbRefresh');
  const lbRetry = document.getElementById('lbRetry');

  let refreshTimer = null;

  function showLoading() {
    lbBody.innerHTML = '';
    lbBody.className = 'lb-body';
    lbLoading.classList.add('lb-loading--visible');
    lbError.classList.remove('lb-error--visible');
  }

  function hideLoading() {
    lbLoading.classList.remove('lb-loading--visible');
  }

  function showError() {
    lbBody.innerHTML = '';
    lbBody.className = 'lb-body';
    lbError.classList.add('lb-error--visible');
    lbLoading.classList.remove('lb-loading--visible');
  }

  function updateTimestamp() {
    lbTimestamp.textContent = 'Last updated: ' + new Date().toLocaleTimeString();
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function formatDate(dateStr) {
    var d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function renderLeaderboard(scores) {
    hideLoading();
    lbError.classList.remove('lb-error--visible');

    if (!scores || scores.length === 0) {
      lbBody.className = 'lb-body lb-body--empty';
      lbBody.innerHTML = '<p>No scores yet. Play the game to be the first!</p>';
      return;
    }

    lbBody.className = 'lb-body';
    var html = '<table class="lb-table"><thead><tr>' +
      '<th>Rank</th><th>Score</th><th>Player</th><th>Date</th>' +
      '</tr></thead><tbody>';

    for (var i = 0; i < scores.length; i++) {
      var s = scores[i];
      var rank = i + 1;
      var rankClass = 'lb-rank';
      if (rank === 1) rankClass += ' lb-rank--gold';
      else if (rank === 2) rankClass += ' lb-rank--silver';
      else if (rank === 3) rankClass += ' lb-rank--bronze';

      html += '<tr>' +
        '<td class="' + rankClass + '">#' + rank + '</td>' +
        '<td class="lb-score">' + s.HighScore + '</td>' +
        '<td>' + escapeHtml(s.Username) + '</td>' +
        '<td class="lb-date">' + formatDate(s.CreatedAt) + '</td>' +
        '</tr>';
    }

    html += '</tbody></table>';
    lbBody.innerHTML = html;
    updateTimestamp();
  }

  function loadLeaderboard() {
    showLoading();
    lbRefresh.disabled = true;

    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/scores?top=100', true);
    xhr.timeout = 10000;

    xhr.onload = function () {
      lbRefresh.disabled = false;
      if (xhr.status === 200) {
        try {
          var scores = JSON.parse(xhr.responseText);
          renderLeaderboard(scores);
        } catch (_) {
          showError();
        }
      } else {
        showError();
      }
    };

    xhr.onerror = function () {
      lbRefresh.disabled = false;
      showError();
    };

    xhr.ontimeout = function () {
      lbRefresh.disabled = false;
      showError();
    };

    xhr.send();
  }

  function scheduleRefresh() {
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = setInterval(loadLeaderboard, REFRESH_INTERVAL);
  }

  function init() {
    loadLeaderboard();
    scheduleRefresh();

    lbRefresh.addEventListener('click', function () {
      loadLeaderboard();
      scheduleRefresh();
    });

    lbRetry.addEventListener('click', function () {
      loadLeaderboard();
      scheduleRefresh();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
