/**
 * Crash 游戏服务器
 * 使用 Socket.IO 实现实时通信
 */

const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const { GameManager } = require('./core/GameManager');

// 创建 Express 应用
const app = express();
const httpServer = createServer(app);

// 创建 Socket.IO 服务器
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// 创建游戏管理器
const gameManager = new GameManager();

// 存储连接的玩家
const connectedPlayers = new Map(); // socketId -> { userId, username }

/**
 * Socket.IO 连接处理
 */
io.on('connection', (socket) => {
  console.log(`🔗 新玩家连接: ${socket.id}`);
  
  // 玩家加入
  socket.on('join', (data) => {
    const { userId, username } = data;
    connectedPlayers.set(socket.id, { userId, username: username || `玩家${userId}` });
    
    console.log(`👤 玩家 ${username} (${userId}) 加入游戏`);
    
    // 发送当前游戏状态
    socket.emit('gameState', gameManager.getGameState());
    
    // 发送游戏历史
    socket.emit('gameHistory', gameManager.getGameHistory(20));
    
    // 广播玩家加入
    io.emit('playerJoined', {
      userId,
      username: username || `玩家${userId}`,
      totalPlayers: connectedPlayers.size,
    });
  });
  
  // 玩家下注
  socket.on('placeBet', (data) => {
    const player = connectedPlayers.get(socket.id);
    if (!player) {
      socket.emit('error', { message: '请先加入游戏' });
      return;
    }
    
    const { betAmount } = data;
    const result = gameManager.placeBet(player.userId, betAmount);
    
    if (result.success) {
      socket.emit('betPlaced', {
        success: true,
        betAmount,
        gameId: gameManager.gameId,
      });
      
      // 广播所有下注
      io.emit('betUpdate', {
        userId: player.userId,
        username: player.username,
        betAmount,
      });
    } else {
      socket.emit('error', { message: result.error });
    }
  });
  
  // 玩家兑现
  socket.on('cashOut', () => {
    const player = connectedPlayers.get(socket.id);
    if (!player) {
      socket.emit('error', { message: '请先加入游戏' });
      return;
    }
    
    const result = gameManager.cashOut(player.userId);
    
    if (result.success) {
      socket.emit('cashOutSuccess', {
        multiplier: result.multiplier,
        profit: result.profit,
      });
      
      // 广播兑现信息
      io.emit('playerCashOut', {
        userId: player.userId,
        username: player.username,
        multiplier: result.multiplier,
        profit: result.profit,
      });
    } else {
      socket.emit('error', { message: result.error });
    }
  });
  
  // 请求游戏历史
  socket.on('getHistory', (data) => {
    const { limit = 20 } = data || {};
    socket.emit('gameHistory', gameManager.getGameHistory(limit));
  });
  
  // 玩家断开连接
  socket.on('disconnect', () => {
    const player = connectedPlayers.get(socket.id);
    if (player) {
      console.log(`👋 玩家 ${player.username} 离开游戏`);
      connectedPlayers.delete(socket.id);
      
      io.emit('playerLeft', {
        userId: player.userId,
        username: player.username,
        totalPlayers: connectedPlayers.size,
      });
    }
  });
});

/**
 * 游戏管理器事件监听
 */

// 游戏状态变化
gameManager.on('gameState', (data) => {
  io.emit('gameState', data);
});

// 游戏开始
gameManager.on('gameStart', (data) => {
  io.emit('gameStart', data);
});

// 倍率更新
gameManager.on('multiplierUpdate', (data) => {
  io.emit('multiplierUpdate', data);
});

// 游戏崩溃
gameManager.on('gameCrash', (data) => {
  io.emit('gameCrash', data);
});

// 下注事件
gameManager.on('betPlaced', (data) => {
  io.emit('betPlaced', data);
});

// 兑现事件
gameManager.on('cashOut', (data) => {
  io.emit('cashOut', data);
});

/**
 * HTTP 路由
 */
app.get('/api/status', (req, res) => {
  res.json({
    status: 'running',
    gameState: gameManager.getGameState(),
    playersOnline: connectedPlayers.size,
  });
});

app.get('/api/history', (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  res.json({
    history: gameManager.getGameHistory(limit),
  });
});

/**
 * 启动服务器
 */
const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log('╔═══════════════════════════════════════╗');
  console.log('║  🎮 Crash 游戏服务器已启动           ║');
  console.log('╠═══════════════════════════════════════╣');
  console.log(`║  📡 Socket.IO: http://localhost:${PORT}  ║`);
  console.log(`║  🌐 API: http://localhost:${PORT}/api     ║`);
  console.log('╚═══════════════════════════════════════╝');
  console.log('');
});

/**
 * 优雅关闭
 */
process.on('SIGINT', () => {
  console.log('\n🛑 正在关闭服务器...');
  gameManager.destroy();
  httpServer.close(() => {
    console.log('✅ 服务器已关闭');
    process.exit(0);
  });
});
