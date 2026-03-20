/**
 * 游戏状态管理器
 * 管理游戏生命周期和状态转换
 */

const EventEmitter = require('events');
const { calculateCrashMultiplier, generateHashChain, GAME_CONFIG } = require('./algorithm');

// 游戏状态枚举
const GameState = {
  WAITING: 'WAITING',      // 等待下注
  STARTING: 'STARTING',    // 准备开始
  IN_PROGRESS: 'IN_PROGRESS', // 游戏中
  CRASHED: 'CRASHED',      // 已崩溃
};

class GameManager extends EventEmitter {
  constructor() {
    super();
    
    // 游戏状态
    this.state = GameState.WAITING;
    this.currentMultiplier = 1.00;
    this.crashPoint = 0;
    this.currentGameHash = null;
    this.nextGameHash = null;
    
    // 哈希链
    this.hashChain = [];
    this.hashChainIndex = 0;
    
    // 玩家下注记录
    this.currentBets = new Map(); // gameId -> { userId, betAmount, cashOutMultiplier }
    this.gameHistory = [];
    
    // 定时器
    this.gameTimer = null;
    this.updateTimer = null;
    
    // 游戏计数
    this.gameId = 0;
    
    // 初始化
    this.initialize();
  }

  /**
   * 初始化游戏
   */
  initialize() {
    console.log('🎮 初始化游戏管理器...');
    
    // 生成哈希链
    this.hashChain = generateHashChain(GAME_CONFIG.HASH_CHAIN_LENGTH);
    this.hashChainIndex = 0;
    
    console.log(`✅ 生成 ${this.hashChain.length} 个哈希`);
    console.log(`🔐 公开哈希: ${this.hashChain[this.hashChain.length - 1]}`);
    
    // 开始游戏循环
    this.startGameLoop();
  }

  /**
   * 开始游戏循环
   */
  startGameLoop() {
    this.state = GameState.WAITING;
    this.currentBets.clear();
    this.gameId++;
    
    // 获取下一个哈希
    if (this.hashChainIndex >= this.hashChain.length) {
      console.log('⚠️ 哈希链耗尽，重新生成');
      this.hashChain = generateHashChain(GAME_CONFIG.HASH_CHAIN_LENGTH);
      this.hashChainIndex = 0;
    }
    
    this.currentGameHash = this.hashChain[this.hashChainIndex];
    this.nextGameHash = this.hashChain[this.hashChainIndex + 1] || null;
    this.crashPoint = calculateCrashMultiplier(this.currentGameHash, GAME_CONFIG.DEFAULT_HOUSE_EDGE);
    
    console.log(`\n🎲 游戏 #${this.gameId} 准备开始`);
    console.log(`📊 崩溃点: ${this.crashPoint.toFixed(2)}x`);
    console.log(`🔑 哈希: ${this.currentGameHash.slice(0, 16)}...`);
    
    // 广播等待下注状态
    this.emit('gameState', {
      state: GameState.WAITING,
      gameId: this.gameId,
      nextGameHash: this.nextGameHash,
      timeRemaining: GAME_CONFIG.BETTING_TIME,
    });
    
    // 倒计时结束后开始游戏
    this.gameTimer = setTimeout(() => {
      this.startGame();
    }, GAME_CONFIG.BETTING_TIME);
  }

  /**
   * 开始游戏
   */
  startGame() {
    this.state = GameState.IN_PROGRESS;
    this.currentMultiplier = 1.00;
    
    const startTime = Date.now();
    
    console.log(`🚀 游戏 #${this.gameId} 开始`);
    
    // 广播游戏开始
    this.emit('gameStart', {
      gameId: this.gameId,
      crashPoint: this.crashPoint, // 开发环境可见，生产环境应隐藏
    });
    
    // 倍率增长循环
    this.updateTimer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      
      // 计算当前倍率（指数增长）
      this.currentMultiplier = Math.pow(Math.E, 0.00006 * elapsed);
      
      // 广播倍率更新
      this.emit('multiplierUpdate', {
        gameId: this.gameId,
        multiplier: parseFloat(this.currentMultiplier.toFixed(2)),
      });
      
      // 检查是否达到崩溃点
      if (this.currentMultiplier >= this.crashPoint) {
        this.crashGame();
      }
    }, GAME_CONFIG.UPDATE_INTERVAL);
  }

  /**
   * 崩溃游戏
   */
  crashGame() {
    clearInterval(this.updateTimer);
    this.state = GameState.CRASHED;
    
    console.log(`💥 游戏 #${this.gameId} 崩溃于 ${this.crashPoint.toFixed(2)}x`);
    
    // 计算所有下注结果
    const results = [];
    this.currentBets.forEach((bet, userId) => {
      const won = bet.cashOutMultiplier && bet.cashOutMultiplier < this.crashPoint;
      const profit = won ? bet.betAmount * (bet.cashOutMultiplier - 1) : -bet.betAmount;
      
      results.push({
        userId,
        betAmount: bet.betAmount,
        cashOutMultiplier: bet.cashOutMultiplier,
        won,
        profit,
      });
    });
    
    // 保存游戏历史
    this.gameHistory.push({
      gameId: this.gameId,
      hash: this.currentGameHash,
      crashPoint: this.crashPoint,
      bets: results,
      timestamp: Date.now(),
    });
    
    // 广播崩溃事件
    this.emit('gameCrash', {
      gameId: this.gameId,
      crashPoint: this.crashPoint,
      hash: this.currentGameHash,
      results,
    });
    
    // 移动到下一个哈希
    this.hashChainIndex++;
    
    // 3秒后开始下一轮
    setTimeout(() => {
      this.startGameLoop();
    }, 3000);
  }

  /**
   * 玩家下注
   */
  placeBet(userId, betAmount) {
    if (this.state !== GameState.WAITING) {
      return { success: false, error: '当前无法下注' };
    }
    
    if (betAmount <= 0) {
      return { success: false, error: '下注金额必须大于0' };
    }
    
    this.currentBets.set(userId, {
      betAmount,
      cashOutMultiplier: null,
    });
    
    console.log(`💰 玩家 ${userId} 下注 ${betAmount}`);
    
    // 广播下注事件
    this.emit('betPlaced', {
      gameId: this.gameId,
      userId,
      betAmount,
    });
    
    return { success: true };
  }

  /**
   * 玩家兑现
   */
  cashOut(userId) {
    if (this.state !== GameState.IN_PROGRESS) {
      return { success: false, error: '当前无法兑现' };
    }
    
    const bet = this.currentBets.get(userId);
    if (!bet) {
      return { success: false, error: '未找到下注记录' };
    }
    
    if (bet.cashOutMultiplier) {
      return { success: false, error: '已经兑现' };
    }
    
    bet.cashOutMultiplier = this.currentMultiplier;
    const profit = bet.betAmount * (this.currentMultiplier - 1);
    
    console.log(`💸 玩家 ${userId} 兑现于 ${this.currentMultiplier.toFixed(2)}x，盈利 ${profit.toFixed(2)}`);
    
    // 广播兑现事件
    this.emit('cashOut', {
      gameId: this.gameId,
      userId,
      multiplier: this.currentMultiplier,
      profit,
    });
    
    return { success: true, multiplier: this.currentMultiplier, profit };
  }

  /**
   * 获取游戏状态
   */
  getGameState() {
    return {
      state: this.state,
      gameId: this.gameId,
      currentMultiplier: this.currentMultiplier,
      crashPoint: this.state === GameState.CRASHED ? this.crashPoint : null,
      currentGameHash: this.state === GameState.CRASHED ? this.currentGameHash : null,
      nextGameHash: this.nextGameHash,
    };
  }

  /**
   * 获取游戏历史
   */
  getGameHistory(limit = 10) {
    return this.gameHistory.slice(-limit).reverse();
  }

  /**
   * 清理资源
   */
  destroy() {
    clearTimeout(this.gameTimer);
    clearInterval(this.updateTimer);
    this.removeAllListeners();
  }
}

module.exports = { GameManager, GameState };
