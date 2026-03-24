/**
 * game.js — 贪吃蛇核心游戏逻辑
 * Canvas 渲染、蛇的移动、碰撞检测、计分系统
 */

const SnakeGame = (() => {
  // ---- 游戏配置 ----
  const GRID_SIZE = 30;        // 网格大小（30x30 格子）
  const CELL_SIZE = 22;        // 每格像素
  const CANVAS_SIZE = GRID_SIZE * CELL_SIZE; // 660px
  const BASE_SPEED = 150;      // 初始速度（ms/帧）
  const SPEED_INCREMENT = 5;   // 每次加速减少的ms
  const SPEED_THRESHOLD = 5;   // 每吃 N 个食物加速一次
  const MIN_SPEED = 60;        // 最快速度
  const SCORE_PER_FOOD = 10;   // 每个食物的分数

  // ---- 方向常量 ----
  const DIR = {
    UP:    { x: 0,  y: -1 },
    DOWN:  { x: 0,  y: 1  },
    LEFT:  { x: -1, y: 0  },
    RIGHT: { x: 1,  y: 0  }
  };

  // ---- 游戏状态 ----
  let canvas, ctx;
  let snake = [];
  let food = null;
  let direction = DIR.RIGHT;
  let nextDirection = DIR.RIGHT;
  let score = 0;
  let foodEaten = 0;
  let speed = BASE_SPEED;
  let gameLoop = null;
  let isRunning = false;
  let isPaused = false;

  // ---- 回调 ----
  let onScoreUpdate = null;
  let onGameOver = null;

  // 初始化
  function init(canvasElement, callbacks = {}) {
    canvas = canvasElement;
    ctx = canvas.getContext('2d');
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;
    onScoreUpdate = callbacks.onScoreUpdate || null;
    onGameOver = callbacks.onGameOver || null;
    _drawIdleScreen();
  }

  // 开始游戏
  function start() {
    _reset();
    isRunning = true;
    isPaused = false;
    gameLoop = setInterval(_tick, speed);
  }

  // 暂停/继续
  function togglePause() {
    if (!isRunning) return false;
    if (isPaused) {
      isPaused = false;
      gameLoop = setInterval(_tick, speed);
      return false; // 返回是否处于暂停状态
    } else {
      isPaused = true;
      clearInterval(gameLoop);
      _drawPauseOverlay();
      return true;
    }
  }

  // 获取当前状态
  function getState() {
    return { isRunning, isPaused, score };
  }

  // 设置方向
  function setDirection(dir) {
    // 防止180度反向
    if (dir.x + direction.x === 0 && dir.y + direction.y === 0) return;
    nextDirection = dir;
  }

  // ---- 私有方法 ----

  // 重置游戏状态
  function _reset() {
    clearInterval(gameLoop);
    // 蛇初始位置（中间偏左）
    const startX = Math.floor(GRID_SIZE / 2) - 2;
    const startY = Math.floor(GRID_SIZE / 2);
    snake = [
      { x: startX + 2, y: startY },
      { x: startX + 1, y: startY },
      { x: startX,     y: startY }
    ];
    direction = DIR.RIGHT;
    nextDirection = DIR.RIGHT;
    score = 0;
    foodEaten = 0;
    speed = BASE_SPEED;
    _spawnFood();
    if (onScoreUpdate) onScoreUpdate(score);
  }

  // 游戏主循环
  function _tick() {
    direction = nextDirection;
    const head = {
      x: snake[0].x + direction.x,
      y: snake[0].y + direction.y
    };

    // 碰撞检测：撞墙
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
      _endGame();
      return;
    }

    // 碰撞检测：撞自身
    for (let i = 0; i < snake.length; i++) {
      if (snake[i].x === head.x && snake[i].y === head.y) {
        _endGame();
        return;
      }
    }

    snake.unshift(head);

    // 吃到食物
    if (head.x === food.x && head.y === food.y) {
      score += SCORE_PER_FOOD;
      foodEaten++;
      if (onScoreUpdate) onScoreUpdate(score);
      _spawnFood();

      // 加速
      if (foodEaten % SPEED_THRESHOLD === 0 && speed > MIN_SPEED) {
        speed = Math.max(MIN_SPEED, speed - SPEED_INCREMENT);
        clearInterval(gameLoop);
        gameLoop = setInterval(_tick, speed);
      }
    } else {
      snake.pop();
    }

    _draw(Date.now());
  }

  // 生成食物
  function _spawnFood() {
    let pos;
    do {
      pos = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
    } while (snake.some(seg => seg.x === pos.x && seg.y === pos.y));
    food = pos;
  }

  // 游戏结束
  function _endGame() {
    clearInterval(gameLoop);
    isRunning = false;
    isPaused = false;
    if (onGameOver) onGameOver(score);
  }

  // ---- 渲染方法 ----

  // 主绘制
  function _draw(timestamp) {
    // 清除画布
    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // 绘制网格线（极淡）
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.04)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      const pos = i * CELL_SIZE;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(CANVAS_SIZE, pos);
      ctx.stroke();
    }

    // 绘制食物（带发光效果）
    _drawFood(timestamp);

    // 绘制蛇
    _drawSnake(timestamp);
  }

  // 绘制蛇
  function _drawSnake(timestamp) {
    const len = snake.length;
    for (let i = 0; i < len; i++) {
      const seg = snake[i];
      const ratio = i / len; // 0=头部, 1=尾部
      const x = seg.x * CELL_SIZE;
      const y = seg.y * CELL_SIZE;
      const pad = 1; // 间距

      if (i === 0) {
        // 绘制卡通蛇头
        _drawCartoonHead(x, y, CELL_SIZE, direction, timestamp);
      } else {
        // 绘制蛇身
        const r = Math.round(6 + ratio * 211);
        const g = Math.round(182 - ratio * 112);
        const b = Math.round(212 + ratio * 27);

        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        
        const size = CELL_SIZE - pad * 2;
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        _roundRect(x + pad, y + pad, size, size, 4);
        ctx.fill();
        
        // 简单的身体纹理（圆点）
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
          ctx.beginPath();
          ctx.arc(x + CELL_SIZE / 2, y + CELL_SIZE / 2, size / 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // 绘制卡通蛇头
  function _drawCartoonHead(x, y, size, dir, timestamp) {
    const px = x + size / 2;
    const py = y + size / 2;
    
    ctx.save();
    ctx.translate(px, py);

    // 根据方向旋转
    let angle = 0;
    if (dir === DIR.UP) angle = -Math.PI / 2;
    if (dir === DIR.DOWN) angle = Math.PI / 2;
    if (dir === DIR.LEFT) angle = Math.PI;
    if (dir === DIR.RIGHT) angle = 0;
    ctx.rotate(angle);

    // 绘制蛇头主体 (一个圆角蛋形)
    ctx.shadowColor = 'rgba(6, 182, 212, 0.4)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#06b6d4';
    
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.45, size * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 绘制眼睛
    const isBlinking = (timestamp % 3000) < 150; // 每3秒眨眼一次
    const eyeX = size * 0.15;
    const eyeY = size * 0.15;
    
    ctx.fillStyle = 'white';
    if (isBlinking) {
      // 眨眼状态：绘制成线条
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'white';
      ctx.beginPath();
      ctx.moveTo(eyeX - 3, -eyeY);
      ctx.lineTo(eyeX + 3, -eyeY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(eyeX - 3, eyeY);
      ctx.lineTo(eyeX + 3, eyeY);
      ctx.stroke();
    } else {
      // 睁眼状态
      ctx.beginPath();
      ctx.arc(eyeX, -eyeY, size * 0.12, 0, Math.PI * 2); // 右眼（相对于方向）
      ctx.arc(eyeX, eyeY, size * 0.12, 0, Math.PI * 2);  // 左眼
      ctx.fill();
      
      // 瞳孔
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(eyeX + 1, -eyeY, size * 0.06, 0, Math.PI * 2);
      ctx.arc(eyeX + 1, eyeY, size * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }

    // 腮红
    ctx.fillStyle = 'rgba(236, 72, 153, 0.4)';
    ctx.beginPath();
    ctx.arc(0, -eyeY * 1.8, 3, 0, Math.PI * 2);
    ctx.arc(0, eyeY * 1.8, 3, 0, Math.PI * 2);
    ctx.fill();

    // 吐舌头 (偶尔吐一下)
    if ((timestamp % 2000) < 400) {
      ctx.beginPath();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.moveTo(size * 0.4, 0);
      ctx.lineTo(size * 0.6, 0);
      ctx.stroke();
      
      // 舌叉
      ctx.beginPath();
      ctx.moveTo(size * 0.6, 0);
      ctx.lineTo(size * 0.65, -3);
      ctx.moveTo(size * 0.6, 0);
      ctx.lineTo(size * 0.65, 3);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 绘制食物 (苹果)
  function _drawFood(timestamp) {
    const px = food.x * CELL_SIZE + CELL_SIZE / 2;
    const py = food.y * CELL_SIZE + CELL_SIZE / 2;
    const r = CELL_SIZE / 2 - 2;

    // 微动画：漂浮感
    const floatOffset = Math.sin(timestamp / 200) * 2;
    const finalPy = py + floatOffset;

    ctx.save();
    ctx.translate(px, finalPy);

    // 绘制苹果主体
    ctx.shadowColor = 'rgba(239, 68, 68, 0.5)';
    ctx.shadowBlur = 15;

    // 左半边
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-2, 0, r, Math.PI * 0.5, Math.PI * 1.5);
    ctx.fill();
    
    // 右半边
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(2, 0, r, Math.PI * 1.5, Math.PI * 0.5);
    ctx.fill();

    // 顶部凹陷
    ctx.fillStyle = '#0a0f1e'; // 网格背景色一致
    ctx.beginPath();
    ctx.arc(0, -r, 4, 0, Math.PI * 2);
    ctx.fill();

    // 绘制果柄
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r + 2);
    ctx.quadraticCurveTo(2, -r - 5, 5, -r - 8);
    ctx.stroke();

    // 绘制叶子
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(3, -r - 4, 5, 2, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    // 高光
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.ellipse(-4, -4, 3, 1.5, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 绘制圆角矩形辅助函数
  function _roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // 空闲画面
  function _drawIdleScreen() {
    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // 绘制装饰性网格
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.04)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      const pos = i * CELL_SIZE;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(CANVAS_SIZE, pos);
      ctx.stroke();
    }

    // 中央装饰蛇形图案
    const centerX = CANVAS_SIZE / 2;
    const centerY = CANVAS_SIZE / 2;

    // 绘制一个静态装饰蛇
    const demoSnake = [
      { x: 9, y: 10 }, { x: 10, y: 10 }, { x: 11, y: 10 },
      { x: 12, y: 10 }, { x: 12, y: 11 }, { x: 12, y: 12 }
    ];

    demoSnake.forEach((seg, i) => {
      const sx = seg.x * CELL_SIZE;
      const sy = seg.y * CELL_SIZE;
      const opacity = 0.2 + (1 - i / demoSnake.length) * 0.3;
      
      if (i === 0) {
        ctx.globalAlpha = opacity;
        _drawCartoonHead(sx, sy, CELL_SIZE, DIR.LEFT, 0);
        ctx.globalAlpha = 1.0;
      } else {
        ctx.fillStyle = `rgba(6, 182, 212, ${opacity})`;
        _roundRect(sx + 2, sy + 2, CELL_SIZE - 4, CELL_SIZE - 4, 4);
        ctx.fill();
      }
    });
  }

  // 暂停画面覆盖
  function _drawPauseOverlay() {
    ctx.fillStyle = 'rgba(10, 15, 30, 0.7)';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    ctx.font = '600 24px Outfit';
    ctx.fillStyle = 'rgba(34, 211, 238, 0.8)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⏸ 已暂停', CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 10);

    ctx.font = '400 14px Outfit';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.fillText('按空格键继续', CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 20);
  }

  // 公开接口
  return {
    init,
    start,
    togglePause,
    getState,
    setDirection,
    DIR
  };
})();
