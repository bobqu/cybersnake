/**
 * app.js — 应用入口
 * 页面视图切换、事件绑定、UI 更新
 */

(function () {
  'use strict';

  // ---- DOM 元素缓存 ----
  const $ = (id) => document.getElementById(id);

  const authView = $('auth-view');
  const gameView = $('game-view');
  const gameoverOverlay = $('gameover-overlay');

  // 登录/注册
  const loginForm = $('login-form');
  const registerForm = $('register-form');
  const showRegisterLink = $('show-register');
  const showLoginLink = $('show-login');

  // 游戏控制
  const startBtn = $('start-btn');
  const pauseBtn = $('pause-btn');
  const restartBtn = $('restart-btn');
  const backBtn = $('back-btn');
  const logoutBtn = $('logout-btn');
  const guestBtn = $('guest-btn');

  // 显示元素
  const currentScoreEl = $('current-score');
  const statusOverlay = $('game-status-overlay');
  const statusText = $('status-text');

  // 统计
  const statHighScore = $('stat-high-score');
  const statTotalGames = $('stat-total-games');
  const statLastLogin = $('stat-last-login');
  const statLoginCount = $('stat-login-count');
  const historyList = $('history-list');

  // 游戏结束
  const gameoverScoreEl = $('gameover-score');
  const gameoverBestEl = $('gameover-best');

  // 用户信息
  const userAvatar = $('user-avatar');
  const userDisplayName = $('user-display-name');

  // Toast
  const toastEl = $('toast');

  // ---- Toast 提示 ----
  let toastTimer = null;
  function showToast(message, type = 'success') {
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.className = `toast toast--${type} show`;
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2500);
  }

  // ---- 视图切换 ----
  function showAuthView() {
    authView.style.display = 'block';
    gameView.style.display = 'none';
    gameoverOverlay.classList.remove('active');
  }

  function showGameView() {
    authView.style.display = 'none';
    gameView.style.display = 'block';
    gameoverOverlay.classList.remove('active');
  }

  function showGameover() {
    gameoverOverlay.classList.add('active');
  }

  function hideGameover() {
    gameoverOverlay.classList.remove('active');
  }

  // ---- 更新用户信息面板 ----
  function refreshUserPanel() {
    const user = Auth.getCurrentUser();
    if (!user) return;

    const isGuest = Auth.isGuest();

    // 头像与用户名
    if (isGuest) {
      userAvatar.textContent = '👤';
      userDisplayName.textContent = '游客';
      logoutBtn.textContent = '去登录';
    } else {
      userAvatar.textContent = user.charAt(0).toUpperCase();
      userDisplayName.textContent = user;
      logoutBtn.textContent = '退出';
    }

    // 统计数据
    if (isGuest) {
      statHighScore.textContent = '--';
      statTotalGames.textContent = '--';
      statLastLogin.textContent = '--';
      statLoginCount.textContent = '--';
      historyList.innerHTML = '<li class="empty-history">登录后可记录数据</li>';
    } else {
      statHighScore.textContent = DataManager.getHighScore(user);
      statTotalGames.textContent = DataManager.getTotalGames(user);
      statLastLogin.textContent = DataManager.getLastLoginDisplay(user);
      statLoginCount.textContent = DataManager.getLoginHistory(user).length;

      // 历史战绩
      const records = DataManager.getTopRecords(user, 5);
      if (records.length === 0) {
        historyList.innerHTML = '<li class="empty-history">暂无记录</li>';
      } else {
        historyList.innerHTML = records.map((r, i) =>
          `<li class="history-item">
            <span class="rank">#${i + 1}</span>
            <span class="h-score">${r.score} 分</span>
            <span class="h-date">${DataManager.formatRecordDate(r.date)}</span>
          </li>`
        ).join('');
      }
    }
  }

  // ---- 登录/注册表单切换 ----
  showRegisterLink.addEventListener('click', (e) => {
    e.preventDefault();
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
  });

  showLoginLink.addEventListener('click', (e) => {
    e.preventDefault();
    registerForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
  });

  // ---- 登录处理 ----
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = $('login-username').value.trim();
    const password = $('login-password').value;
    const result = Auth.login(username, password);
    if (result.success) {
      showToast('登录成功！欢迎回来', 'success');
      loginForm.reset();
      _enterGame();
    } else {
      showToast(result.message, 'error');
    }
  });

  // ---- 注册处理 ----
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = $('reg-username').value.trim();
    const password = $('reg-password').value;
    const confirm = $('reg-password-confirm').value;
    const result = Auth.register(username, password, confirm);
    if (result.success) {
      showToast('注册成功！已自动登录', 'success');
      registerForm.reset();
      _enterGame();
    } else {
      showToast(result.message, 'error');
    }
  });

  // ---- 登出 ----
  logoutBtn.addEventListener('click', () => {
    Auth.logout();
    showToast(Auth.isGuest() ? '已退出游客模式' : '已退出登录', 'success');
    showAuthView();
  });

  // ---- 游客模式 ----
  guestBtn.addEventListener('click', () => {
    Auth.loginAsGuest();
    showToast('🎮 游客模式 — 数据不会保存', 'success');
    _enterGame();
  });

  // ---- 进入游戏界面 ----
  function _enterGame() {
    showGameView();
    refreshUserPanel();
    SnakeGame.init($('game-canvas'), {
      onScoreUpdate: (score) => {
        currentScoreEl.textContent = score;
      },
      onGameOver: (finalScore) => {
        const user = Auth.getCurrentUser();
        const isGuest = Auth.isGuest();

        // 触发画面颤抖效果
        const canvasWrapper = document.querySelector('.canvas-wrapper');
        canvasWrapper.classList.add('shake');

        // 颤抖结束后弹出结算
        setTimeout(() => {
          canvasWrapper.classList.remove('shake');

          // 游客模式不保存数据
          if (!isGuest) {
            const isNewRecord = DataManager.saveGameRecord(user, finalScore);
            gameoverScoreEl.textContent = finalScore;
            if (isNewRecord) {
              gameoverBestEl.innerHTML = `🎉 <span class="new-record">新纪录！</span>`;
            } else {
              gameoverBestEl.textContent = `历史最高: ${DataManager.getHighScore(user)} 分`;
            }
          } else {
            gameoverScoreEl.textContent = finalScore;
            gameoverBestEl.textContent = '游客模式 — 注册账号可保存记录';
          }

          showGameover();
          refreshUserPanel();

          // 重置按钮状态
          startBtn.textContent = '开始游戏';
          pauseBtn.disabled = true;
          pauseBtn.textContent = '暂停';
          statusOverlay.style.display = 'flex';
          statusText.textContent = '按「开始游戏」再来一局';
        }, 600);
      }
    });
    statusOverlay.style.display = 'flex';
    statusText.textContent = '按「开始游戏」启动';
  }

  // ---- 开始游戏 ----
  startBtn.addEventListener('click', () => {
    SnakeGame.start();
    currentScoreEl.textContent = '0';
    startBtn.textContent = '重新开始';
    pauseBtn.disabled = false;
    pauseBtn.textContent = '暂停';
    statusOverlay.style.display = 'none';
  });

  // ---- 暂停 ----
  pauseBtn.addEventListener('click', () => {
    const paused = SnakeGame.togglePause();
    pauseBtn.textContent = paused ? '继续' : '暂停';
  });

  // ---- 游戏结束弹窗按钮 ----
  restartBtn.addEventListener('click', () => {
    hideGameover();
    SnakeGame.start();
    currentScoreEl.textContent = '0';
    startBtn.textContent = '重新开始';
    pauseBtn.disabled = false;
    pauseBtn.textContent = '暂停';
    statusOverlay.style.display = 'none';
  });

  backBtn.addEventListener('click', () => {
    hideGameover();
  });

  // ---- 键盘事件 ----
  document.addEventListener('keydown', (e) => {
    const state = SnakeGame.getState();
    if (!state.isRunning) return;

    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        e.preventDefault();
        SnakeGame.setDirection(SnakeGame.DIR.UP);
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        e.preventDefault();
        SnakeGame.setDirection(SnakeGame.DIR.DOWN);
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        e.preventDefault();
        SnakeGame.setDirection(SnakeGame.DIR.LEFT);
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        e.preventDefault();
        SnakeGame.setDirection(SnakeGame.DIR.RIGHT);
        break;
      case ' ':
        e.preventDefault();
        const paused = SnakeGame.togglePause();
        pauseBtn.textContent = paused ? '继续' : '暂停';
        break;
    }
  });

  // ---- 初始化：检查是否已登录 ----
  function _init() {
    const currentUser = Auth.getCurrentUser();
    if (currentUser) {
      _enterGame();
    } else {
      showAuthView();
    }
  }

  _init();
})();
