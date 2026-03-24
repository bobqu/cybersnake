/**
 * auth.js — 用户认证模块
 * 处理登录、注册和会话管理
 */

const Auth = (() => {
  const SESSION_KEY = 'cybersnake_session';

  // 获取当前登录用户
  function getCurrentUser() {
    return sessionStorage.getItem(SESSION_KEY);
  }

  // 设置会话
  function setSession(username) {
    sessionStorage.setItem(SESSION_KEY, username);
  }

  // 清除会话
  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  // 登录
  function login(username, password) {
    if (!username || !password) {
      return { success: false, message: '请填写用户名和密码' };
    }
    const result = DataManager.verifyLogin(username, password);
    if (result.success) {
      setSession(username);
      DataManager.recordLogin(username);
    }
    return result;
  }

  // 注册
  function register(username, password, confirmPassword) {
    if (!username || !password || !confirmPassword) {
      return { success: false, message: '请填写所有字段' };
    }
    if (username.length < 2) {
      return { success: false, message: '用户名至少2个字符' };
    }
    if (password.length < 4) {
      return { success: false, message: '密码至少4个字符' };
    }
    if (password !== confirmPassword) {
      return { success: false, message: '两次密码输入不一致' };
    }
    const result = DataManager.createUser(username, password);
    if (result.success) {
      // 注册成功后自动登录
      setSession(username);
      DataManager.recordLogin(username);
    }
    return result;
  }

  // 游客登录
  function loginAsGuest() {
    setSession('__guest__');
  }

  // 判断是否为游客
  function isGuest() {
    return getCurrentUser() === '__guest__';
  }

  // 登出
  function logout() {
    clearSession();
  }

  return {
    getCurrentUser,
    login,
    register,
    loginAsGuest,
    isGuest,
    logout
  };
})();
