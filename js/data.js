/**
 * data.js — 游戏数据管理模块
 * 使用 LocalStorage 存储用户数据和游戏记录
 */

const DataManager = (() => {
  const STORAGE_KEY = 'cybersnake_data';

  // 获取所有数据
  function _loadAll() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = { users: {} };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    try {
      return JSON.parse(raw);
    } catch {
      const initial = { users: {} };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
  }

  // 保存所有数据
  function _saveAll(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  // 获取用户数据
  function getUser(username) {
    const data = _loadAll();
    return data.users[username] || null;
  }

  // 创建新用户
  function createUser(username, password) {
    const data = _loadAll();
    if (data.users[username]) {
      return { success: false, message: '用户名已存在' };
    }
    data.users[username] = {
      password: btoa(password), // Base64 编码（仅演示用途）
      loginHistory: [],
      gameRecords: [],
      highScore: 0
    };
    _saveAll(data);
    return { success: true, message: '注册成功' };
  }

  // 验证登录
  function verifyLogin(username, password) {
    const user = getUser(username);
    if (!user) {
      return { success: false, message: '用户不存在' };
    }
    if (user.password !== btoa(password)) {
      return { success: false, message: '密码错误' };
    }
    return { success: true, message: '登录成功' };
  }

  // 记录登录时间
  function recordLogin(username) {
    const data = _loadAll();
    const user = data.users[username];
    if (!user) return;
    const now = new Date().toISOString();
    user.loginHistory.push(now);
    _saveAll(data);
  }

  // 获取登录历史
  function getLoginHistory(username) {
    const user = getUser(username);
    return user ? user.loginHistory : [];
  }

  // 获取上次登录时间的友好显示
  function getLastLoginDisplay(username) {
    const history = getLoginHistory(username);
    if (history.length <= 1) return '首次登录';
    // 返回倒数第二条（上一次登录，当前登录是最新的）
    const lastTime = new Date(history[history.length - 2]);
    return _formatDate(lastTime);
  }

  // 保存游戏记录
  function saveGameRecord(username, score) {
    const data = _loadAll();
    const user = data.users[username];
    if (!user) return false;

    const record = {
      score: score,
      date: new Date().toISOString()
    };
    user.gameRecords.push(record);

    // 更新最高分
    const isNewRecord = score > user.highScore;
    if (isNewRecord) {
      user.highScore = score;
    }
    _saveAll(data);
    return isNewRecord;
  }

  // 获取最高分
  function getHighScore(username) {
    const user = getUser(username);
    return user ? user.highScore : 0;
  }

  // 获取总游戏局数
  function getTotalGames(username) {
    const user = getUser(username);
    return user ? user.gameRecords.length : 0;
  }

  // 获取最近 N 条游戏记录（按分数降序）
  function getTopRecords(username, limit = 5) {
    const user = getUser(username);
    if (!user || user.gameRecords.length === 0) return [];
    return [...user.gameRecords]
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  // 格式化日期
  function _formatDate(date) {
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${m}/${d} ${h}:${min}`;
  }

  // 格式化日期（用于历史记录）
  function formatRecordDate(isoString) {
    return _formatDate(new Date(isoString));
  }

  return {
    getUser,
    createUser,
    verifyLogin,
    recordLogin,
    getLoginHistory,
    getLastLoginDisplay,
    saveGameRecord,
    getHighScore,
    getTotalGames,
    getTopRecords,
    formatRecordDate
  };
})();
