# Plinko 游戏 PixiJS 画布实现详细文档

## 📋 目录

- [概述](#概述)
- [核心类架构](#核心类架构)
- [游戏元素实现](#游戏元素实现)
- [物理引擎](#物理引擎)
- [风险等级系统](#风险等级系统)
- [行数配置](#行数配置)
- [赔付表系统](#赔付表系统)
- [视觉效果](#视觉效果)
- [性能优化](#性能优化)

---

## 🎮 概述

Plinko 游戏使用 **PixiJS v7+** 作为渲染引擎，实现了完整的物理模拟和视觉效果系统。

### 技术栈
- **渲染引擎**: PixiJS 7.x
- **粒子系统**: pixi-particles
- **物理引擎**: 自定义碰撞检测
- **坐标系统**: 2D Canvas

### 画布配置

```javascript
const CANVAS_CONFIG = {
  width: 696,           // 画布宽度（基础值）
  height: 624,          // 画布高度（基础值）
  backgroundColor: 0x1a1f24,
  resolution: window.devicePixelRatio,
  autoDensity: true,
  antialias: true
};
```

---

## 🏗 核心类架构

### 1. PixiApp 类（应用主类）

```javascript
class PixiApp {
  constructor({ 
    width = 600, 
    height = 400, 
    fps = 60 
  } = {}) {
    this.stage = new Container();
    this.ticker = new Ticker();
    this.loader = new Loader();
    this.renderer = PixiApp.rendererPool.get();
    
    // 配置渲染器
    this.renderer.resize(width, height);
    
    // 配置Ticker
    this.ticker.autoStart = true;
    this.ticker.maxFPS = fps;
    this.ticker.add(this.render.bind(this));
    
    this.render();
  }
  
  get view() {
    return this.renderer.view;
  }
  
  get screen() {
    return this.renderer.screen;
  }
  
  render() {
    this.renderer.render(this.stage);
  }
  
  // 对象池优化
  static rendererPool = new RendererPool();
  
  destroy(destroyChildren = true) {
    this.ticker.destroy();
    this.loader.destroy();
    this.renderer.view.remove();
    this.stage.destroy(destroyChildren ? {
      children: true,
      texture: true,
      baseTexture: true
    } : undefined);
    
    // 回收渲染器
    PixiApp.rendererPool.put(this.renderer);
    this.tryGC();
  }
  
  // 垃圾回收
  tryGC() {
    if (PixiApp.rendererPool.freeNum === PixiApp.rendererPool.size) {
      // 清理所有纹理缓存
      for (const key in TextureCache) {
        TextureCache[key].destroy();
      }
      for (const key in BaseTextureCache) {
        BaseTextureCache[key].destroy();
      }
    }
  }
}
```

### 2. Table 类（游戏桌面）

```javascript
class Table extends Container {
  constructor(app) {
    super();
    
    // 容器
    this.ballsContainer = new Container();
    this.pinsContainer = new Container();
    
    // 游戏对象数组
    this.lines = [];        // Pin 行数组
    this.targets = [];      // 目标槽数组
    this.balls = [];        // 球数组
    
    // 工具提示
    this.tooltip = new Tooltip();
    
    // 状态
    this.running = false;
    
    // 配置
    this.pinsDistance = 1.2;
    this.pinScale = 1;
    
    // 对象池
    this.ballPool = new ObjectPool(10);
    
    this.app = app;
    
    // 初始化
    this.adjustDimensions();
    this.initializeContainers();
    this.drawPinsContainer();
    this.drawToolTip();
  }
  
  // 尺寸适配
  adjustDimensions() {
    const scaleFactor = this.app.isLightingMode() ? 1.5 : 1;
    Table.width = 696 * scaleFactor;
    Table.height = 624 * scaleFactor;
    
    this.x = 0.55 * this.app.width;
    this.scale.set(
      this.app.width / Table.width,
      this.app.height / Table.height
    );
  }
  
  // 初始化容器
  initializeContainers() {
    this.addChild(this.ballsContainer);
    this.addChildAt(this.pinsContainer, 0);
  }
  
  // 速度缩放
  get speedScale() {
    return this.app.isFast ? 2 : 1;
  }
  
  // 更新循环
  update() {
    this.balls.forEach(ball => ball.update());
    this.targets.forEach(target => target.update());
    this.lines.forEach(line => 
      line.children.forEach(pin => pin.update())
    );
  }
}
```

---

## 🎯 游戏元素实现

### 1. Pin 类（钉子）

```javascript
class Pin extends Container {
  static size = 12;  // 钉子大小
  
  constructor(x, y, scale, multiplier, isLightingMode) {
    super();
    
    this.sprite = null;
    this.activeSprite = null;
    this.pinTime = 0;
    this.isLightingMode = isLightingMode;
    
    this.x = x;
    this.y = y;
    this.scale.x = this.scale.y = scale;
    this.text = multiplier;
    this.isSpecialPin = multiplier > 0;
    
    this.drawActive();
    this.drawSprite();
    
    if (this.isSpecialPin && this.isLightingMode) {
      this.drawText();
    }
  }
  
  // 绘制钉子精灵
  drawSprite() {
    const textureKey = this.isLightingMode
      ? (this.isSpecialPin ? 'special_pin' : 'fun_pin')
      : 'pin';
      
    this.sprite = new Sprite(Textures[textureKey].texture);
    this.sprite.anchor.x = this.sprite.anchor.y = 0.5;
    this.sprite.pivot.x = -1.5;
    this.sprite.pivot.y = -2;
    
    this.addChild(this.sprite);
  }
  
  // 绘制倍数文本
  drawText() {
    const text = new Text(`${this.text}x`, {
      fontSize: 42,
      fill: 0xFFFFFF,
      fontWeight: '800',
      fontFamily: 'Baloo 2',
      stroke: '#000000',
      strokeThickness: 15,
      dropShadow: true,
      dropShadowColor: 0x000000,
      dropShadowDistance: 6,
      dropShadowAngle: Math.PI / 2 + 0.2
    });
    
    text.anchor.x = -0.05;
    text.anchor.y = 1;
    
    this.addChild(text);
  }
  
  // 绘制激活状态
  drawActive() {
    const activeTextureKey = this.isLightingMode 
      ? 'fun_pin_active' 
      : 'pin_active';
      
    this.activeSprite = new Sprite(Textures[activeTextureKey].texture);
    this.activeSprite.anchor.x = this.activeSprite.anchor.y = 0.5;
    this.activeSprite.visible = false;
    this.activeSprite.pivot.y = -1;
    
    this.addChild(this.activeSprite);
  }
  
  // 更新动画
  update() {
    if (this.pinTime <= 0) return;
    
    let newTime = this.pinTime - 0.0166;  // 约 60fps
    
    if (newTime <= 0) {
      newTime = 0;
      this.activeSprite.visible = false;
    } else {
      this.activeSprite.visible = true;
      const progress = 1 - newTime / 0.3;
      this.activeSprite.scale.x = this.activeSprite.scale.y = 0.8 + 0.5 * progress;
      this.activeSprite.alpha = 1 - progress;
    }
    
    this.pinTime = newTime;
  }
  
  // 碰撞触发
  pin() {
    this.pinTime = 0.3;
  }
}
```

### 2. Ball 类（球体）

```javascript
class Ball extends Container {
  static size = 70;      // 球体大小
  static speed = 1;      // 基础速度
  static consume = 1;    // 碰撞能量消耗
  
  // 球体状态枚举
  static State = {
    APPEAR: 0,
    RUNNING: 1,
    STOP: 2
  };
  
  constructor(isLightingMode = false) {
    super();
    
    this.sprite = null;
    this.tail = null;
    this.path = [];
    this.state = Ball.State.APPEAR;
    this.velocity = { x: 0, y: 0 };
    
    // Promise 控制
    this.pms = null;
    this.pmsResolve = null;
    
    this.table = null;
    this.appearing = 0;
    this.collisionRadius = 0;
    this.targetIndex = null;
    
    // 倍数累加
    this.basicText = null;
    this.text = 0;
    this.preText = 0;
    this.pathString = "";
    
    this.drawSprite(isLightingMode);
    
    this.on('removed', () => {
      this.pmsResolve && this.pmsResolve();
    });
  }
  
  // 初始化
  init(table) {
    this.table = table;
    this.appearing = 0;
    this.x = this.y = 0;
    this.velocity.x = this.velocity.y = 0;
    
    // 计算碰撞半径
    const scale = (table.pinsDistance - Pin.size * table.pinScale) / 1.3 / Ball.size;
    this.collisionRadius = Pin.size * table.pinScale * 0.5 + Ball.size * scale * 0.5;
    
    this.sprite.scale.x = this.sprite.scale.y = scale;
    this.removeText();
  }
  
  // 绘制球体精灵
  drawSprite(isLightingMode = false) {
    const textureKey = isLightingMode ? 'fun_ball' : 'ball';
    this.sprite = new Sprite(Textures[textureKey].texture);
    this.sprite.anchor.x = this.sprite.anchor.y = 0.5;
    this.addChild(this.sprite);
  }
  
  // 绘制特殊球体
  drawSpecialSprite() {
    this.removeChild(this.sprite);
    
    this.sprite = new Sprite(Textures['special_ball'].texture);
    this.sprite.anchor.x = this.sprite.anchor.y = 0.5;
    
    const scale = (this.table.pinsDistance - Pin.size * this.table.pinScale) / 1.3 / Ball.size;
    this.sprite.scale.x = this.sprite.scale.y = 1.2 * scale;
    
    this.addChild(this.sprite);
  }
  
  // 绘制倍数文本
  drawText(multiplier) {
    this.preText = multiplier;
    this.text += multiplier;
    
    if (this.basicText) {
      this.removeChild(this.basicText);
    }
    
    this.basicText = new Text(`${this.text}x`, {
      fontSize: 32,
      fill: 0xFFFFFF,
      fontWeight: '800',
      fontFamily: 'Baloo 2',
      stroke: '#000000',
      strokeThickness: 8,
      dropShadow: true,
      dropShadowColor: 0x000000,
      dropShadowDistance: 1,
      dropShadowAngle: Math.PI / 2
    });
    
    this.basicText.anchor.x = 0.2;
    this.basicText.anchor.y = 1;
    
    this.addChild(this.basicText);
  }
  
  // 运行路径
  async run(pathArray) {
    this.pms = new Promise(resolve => this.pmsResolve = resolve);
    this.pathString = pathArray.join('');
    
    // 超级模式：直接跳到结果
    if (this.table.app.isHyperMode()) {
      this.targetIndex = pathArray.reduce((sum, val) => sum + val, 0);
      this.path = [];
      
      const target = this.table.targets[this.targetIndex];
      this.x = target.x;
      this.y = -100;
      this.state = Ball.State.RUNNING;
      
      return this.pms;
    }
    
    // 正常模式：计算路径约束
    let column = 1;
    const pinSize = Pin.size / (this.table.app.isLightingMode() ? 7 : 5);
    
    this.path = pathArray.map((direction, index) => {
      const line = this.table.lines[index];
      let minPin, maxPin;
      
      if (direction > 0) {
        minPin = column;
        maxPin = column + 1;
      } else {
        minPin = column - 1;
        maxPin = column;
      }
      
      const constraint = {
        min: line.children[minPin].x + pinSize,
        max: line.children[maxPin].x - pinSize
      };
      
      column += direction;
      return constraint;
    });
    
    this.targetIndex = pathArray.reduce((sum, val) => sum + val, 0);
    this.state = Ball.State.RUNNING;
    
    return this.pms;
  }
  
  // 停止
  stop() {
    this.state = Ball.State.STOP;
    this.pmsResolve && this.pmsResolve();
    
    this.table.targets[this.targetIndex].hit();
    this.emit('ballSettled', this.pathString);
    this.remove();
  }
  
  // 更新
  update() {
    // 出现动画
    if (this.appearing < 1) {
      this.appearing += 0.25;
      if (this.appearing > 1) this.appearing = 1;
      
      this.alpha = this.appearing;
      this.scale.x = this.scale.y = 0.5 + 0.5 * this.appearing;
    } 
    // 下落
    else if (this.state === Ball.State.RUNNING) {
      this.falling();
    }
    
    // 检查是否到达底部
    if (this.y > this.table.targets[0].y) {
      this.stop();
    }
  }
  
  // 下落逻辑
  falling() {
    if (this.table.app.isHyperMode()) {
      this.hyperModeFalling();
    } else {
      this.updatePosition();
      this.correctPosition();
      this.pinCollisions();
    }
    
    if (this.y > this.table.targets[0].y) {
      this.stop();
    }
  }
  
  // 超级模式下落
  hyperModeFalling() {
    const speed = Ball.speed * this.table.speedScale;
    this.y += speed;
  }
  
  // 更新位置
  updatePosition() {
    this.x += 0.01;
    this.y += this.velocity.y;
  }
  
  // 钉子碰撞检测
  pinCollisions() {
    const gravity = this.table.app.isLightingMode() ? 7 : 5;
    
    for (let i = 0; i < this.table.lines.length; i++) {
      const line = this.table.lines[i];
      const dy = line.y - this.y;
      
      if (Math.abs(dy) < this.collisionRadius) {
        for (let j = 0; j < line.children.length; j++) {
          const pin = line.children[j];
          const dx = pin.x - this.x;
          
          if (Math.abs(dx) < this.collisionRadius) {
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < this.collisionRadius) {
              // 碰撞角度
              const angle = Math.atan2(dy, dx);
              const velocityAngle = Math.atan2(this.velocity.y, this.velocity.x);
              
              // 速度大小
              let speed = Math.sqrt(
                this.velocity.x * this.velocity.x + 
                this.velocity.y * this.velocity.y
              );
              
              // 播放声音
              if (speed > 6.8) {
                this.table.playSound('pin', speed * 0.01);
              }
              
              // 穿透修正
              const penetration = this.collisionRadius - distance;
              if (penetration > 0) {
                speed -= Math.min(1, penetration);
                pin.pin();  // 触发钉子动画
                
                // 闪电模式特殊处理
                if (this.table.app.isLightingMode() && pin.text > 0) {
                  if (this.preText !== pin.text) {
                    this.drawSpecialSprite();
                    this.drawText(pin.text);
                  }
                }
              }
              
              // 能量消耗
              const energyLoss = 1 - Math.max(0, 
                Math.abs(Math.cos(angle - velocityAngle)) * Ball.consume
              );
              const newSpeed = speed * energyLoss;
              
              // 反弹方向
              const nx = Math.cos(angle);
              const ny = Math.sin(angle);
              
              this.velocity.x = -nx * newSpeed;
              this.velocity.y = -ny * newSpeed + gravity;
              
              // 位置修正
              this.x = pin.x - nx * this.collisionRadius;
              this.y = line.y - ny * this.collisionRadius;
              
              // 额外的横向修正
              if (line.y > this.y) {
                this.velocity.y += nx * nx;
                this.velocity.x -= ny * nx;
                return;
              }
            } else {
              // 无碰撞时施加重力
              this.velocity.y += Ball.speed;
            }
          }
        }
      }
    }
    
    // 持续施加重力
    this.velocity.y += Ball.speed * this.table.speedScale;
  }
  
  // 路径约束修正
  correctPosition() {
    let constraint = null;
    
    // 找到当前所在行的约束
    for (let i = 0; i < this.table.lines.length; i++) {
      if (this.table.lines[i].y > this.y) {
        constraint = this.path[i];
        break;
      }
    }
    
    if (!constraint) {
      constraint = this.path[this.path.length - 1];
    }
    
    // 应用约束
    if (this.x < constraint.min) {
      this.velocity.x = 0;
      this.x = constraint.min;
    } else if (this.x > constraint.max) {
      this.velocity.x = 0;
      this.x = constraint.max;
    }
  }
}
```

### 3. Target 类（目标槽）

```javascript
class Target extends Container {
  static width = 109;
  
  constructor(payout, chance, zoom, table) {
    super();
    
    this.sprite = null;
    this.text = null;
    this.particles = null;
    this.hitTime = 0;
    
    this.payout = payout;
    this.chance = chance;
    this.zoom = zoom;
    this.table = table;
    this.sound = 'win';
    
    this.interactive = true;
    
    // 文本样式
    const scaleFactor = this.table.app.isLightingMode() ? 0.98 : 0.9;
    this.textStyle = new TextStyle({
      fontSize: Math.min(120, 85 * table.app.rows / 8) * scaleFactor,
      fill: 0xFFFFFF,
      fontWeight: '800',
      fontFamily: 'Baloo 2',
      stroke: '#000000',
      strokeThickness: 15,
      dropShadow: true,
      dropShadowColor: 0x000000,
      dropShadowDistance: 6,
      dropShadowAngle: Math.PI / 2 + 0.2
    });
    
    this.container = new Container();
    this.addChild(this.container);
    
    this.drawSprite();
    this.drawText();
  }
  
  // 绘制目标槽精灵
  drawSprite() {
    this.sprite = new Sprite(Textures['target'].texture);
    this.sprite.anchor.x = this.sprite.anchor.y = 0.5;
    this.sprite.scale.x = this.sprite.scale.y = this.zoom;
    this.sprite.width = this.sprite.width * 1.35;
    this.sprite.height = this.sprite.height * 1.25;
    
    this.container.addChild(this.sprite);
  }
  
  // 绘制失败图标
  drawFail() {
    const failSprite = new Sprite(Textures['fail'].texture);
    failSprite.anchor.x = failSprite.anchor.y = 0.5;
    failSprite.scale.x = failSprite.scale.y = 0.45;
    
    this.container.addChild(failSprite);
  }
  
  // 绘制赔付文本
  drawText() {
    if (this.payout === 0) {
      this.drawFail();
      return;
    }
    
    // 格式化赔付数字
    const isDecimal = this.payout < 10;
    this.payout = isDecimal
      ? Math.floor(this.payout * 100) / 100
      : Math.floor(this.payout * 10) / 10;
    
    let displayText;
    if (this.payout < 10) {
      displayText = isDecimal 
        ? this.payout.toString() 
        : this.payout.toFixed(1);
    } else if (this.payout > 100) {
      displayText = this.payout >= 1000
        ? formatNumber(this.payout, 0)
        : Math.trunc(this.payout).toString();
    } else {
      displayText = `${this.payout}`;
    }
    
    // 清理尾部零
    displayText = displayText
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '');
    
    this.text = new Text(displayText, this.textStyle);
    this.text.anchor.x = 0.5;
    this.text.anchor.y = 0.55;
    this.text.scale.x = this.text.scale.y = 0.5 * this.zoom;
    
    this.container.addChild(this.text);
  }
  
  // 绘制粒子效果
  drawParticles(texture) {
    this.particles = new ParticleEmitter(texture);
    this.addChild(this.particles);
  }
  
  // 更新动画
  update() {
    if (this.hitTime <= 0) return;
    
    this.hitTime -= 0.0166;
    if (this.hitTime < 0) {
      this.hitTime = 0;
    }
    
    const progress = 1 - this.hitTime / 0.2;
    this.container.y = progress < 0.65 
      ? 30 * progress 
      : 30 * (1 - progress);
  }
  
  // 设置声音
  setSound(sound) {
    this.sound = sound;
  }
  
  // 命中
  hit() {
    this.hitTime = 0.2;
    this.table.playSound(this.sound, 3);
    this.particles.particles.emit = true;
  }
}
```

---

## ⚙️ 风险等级系统

### 风险等级枚举

```javascript
const RiskLevel = {
  Lightning: 0,  // 闪电模式（特殊模式）
  Low: 1,        // 低风险
  Medium: 2,     // 中风险
  High: 3        // 高风险
};
```

### 风险等级配置

```javascript
const RISK_LEVELS = [
  {
    label: "闪电",
    value: 0,
    description: "随机高倍数位置",
    multiplier: "动态"
  },
  {
    label: "低",
    value: 1,
    description: "稳定赔付，低波动",
    maxMultiplier: 16
  },
  {
    label: "中",
    value: 2,
    description: "平衡风险和收益",
    maxMultiplier: 110
  },
  {
    label: "高",
    value: 3,
    description: "高风险高回报",
    maxMultiplier: 1000
  }
];
```

### 风险等级切换

```javascript
function changeRiskLevel(newRisk) {
  if (newRisk === RiskLevel.Lightning) {
    // 切换到闪电模式
    savedRows = currentRows;
    currentRows = 16;  // 闪电模式固定16行
    generateLightningPayouts();
  } else if (currentRisk === RiskLevel.Lightning && newRisk !== RiskLevel.Lightning) {
    // 从闪电模式切换出来
    currentRows = savedRows;
  }
  
  currentRisk = newRisk;
  
  // 更新游戏输入
  game.actions.input(state => {
    state.betValue.risk = newRisk;
    state.betValue.row = currentRows;
    state.betValue.mode = newRisk === RiskLevel.Lightning ? 1 : 0;
    
    if (newRisk !== RiskLevel.Lightning) {
      state.betValue.seed = "";
    }
  });
  
  // 重新绘制目标槽
  redrawTargets();
}
```

---

## 📏 行数配置

### 行数范围

```javascript
const ROWS_CONFIG = {
  min: 8,
  max: 16,
  step: 1,
  default: 10,
  lightningFixed: 16  // 闪电模式固定行数
};
```

### 行数切换

```javascript
function changeRows(newRows) {
  if (newRows < ROWS_CONFIG.min || newRows > ROWS_CONFIG.max) {
    console.error('Invalid row number');
    return;
  }
  
  currentRows = newRows;
  
  // 更新游戏输入
  game.actions.input(state => {
    state.betValue.row = newRows;
  });
  
  // 重置游戏桌面
  table.reset();
}
```

### 钉子布局计算

```javascript
function drawPinsContainer() {
  // 计算钉子间距
  this.pinsDistance = Table.width / (this.app.rows + 1);
  
  // 计算钉子缩放
  this.pinScale = Math.max(0.2, Math.min(1, this.pinsDistance * 0.01));
  
  // 计算行间距
  const rowSpacing = (Table.height - this.pinsDistance) / (this.app.rows + 1);
  
  if (!this.app.isHyperMode()) {
    // 绘制每一行钉子
    for (let row = 0; row < this.app.rows; row++) {
      const line = new Container();
      line.y = this.pinsDistance + row * rowSpacing;
      
      const startX = -Math.round((row + 2) * this.pinsDistance / 2);
      
      // 每行的钉子数量 = row + 3
      for (let col = 0, count = row + 3; col < count; col++) {
        // 查找是否是特殊钉子（闪电模式）
        const cellIndex = (this.app.lightningPayouts?.cells || [])
          .findIndex(cell => cell.row === row && cell.column + 1 === col);
        
        const multiplier = cellIndex >= 0 
          ? this.app.lightningPayouts.cells[cellIndex].multiplier 
          : 0;
        
        const pin = new Pin(
          startX + this.pinsDistance * col,
          0,
          this.pinScale,
          multiplier || 0,
          this.app.isLightingMode()
        );
        
        line.addChild(pin);
      }
      
      this.lines.push(line);
      this.pinsContainer.addChild(line);
    }
  }
  
  this.drawTargets(rowSpacing);
}
```

---

## 💰 赔付表系统

### 标准赔付表

```javascript
const PAYOUT_TABLE = {
  // 低风险
  1: {
    8: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
    9: [5.6, 2, 1.6, 1, 0.7, 0.7, 1, 1.6, 2, 5.6],
    10: [8.9, 3, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 3, 8.9],
    11: [8.4, 3, 1.9, 1.3, 1, 0.7, 0.7, 1, 1.3, 1.9, 3, 8.4],
    12: [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10],
    13: [8.1, 4, 3, 1.9, 1.2, 0.9, 0.7, 0.7, 0.9, 1.2, 1.9, 3, 4, 8.1],
    14: [7.1, 4, 1.9, 1.4, 1.3, 1.1, 1, 0.5, 1, 1.1, 1.3, 1.4, 1.9, 4, 7.1],
    15: [15, 8, 3, 2, 1.5, 1.1, 1, 0.7, 0.7, 1, 1.1, 1.5, 2, 3, 8, 15],
    16: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16]
  },
  
  // 中风险
  2: {
    8: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
    9: [18, 4, 1.7, 0.9, 0.5, 0.5, 0.9, 1.7, 4, 18],
    10: [22, 5, 2, 1.4, 0.6, 0.4, 0.6, 1.4, 2, 5, 22],
    11: [24, 6, 3, 1.8, 0.7, 0.5, 0.5, 0.7, 1.8, 3, 6, 24],
    12: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
    13: [43, 13, 6, 3, 1.3, 0.7, 0.4, 0.4, 0.7, 1.3, 3, 6, 13, 43],
    14: [58, 15, 7, 4, 1.9, 1, 0.5, 0.2, 0.5, 1, 1.9, 4, 7, 15, 58],
    15: [88, 18, 11, 5, 3, 1.3, 0.5, 0.3, 0.3, 0.5, 1.3, 3, 5, 11, 18, 88],
    16: [110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 110]
  },
  
  // 高风险
  3: {
    8: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
    9: [43, 7, 2, 0.6, 0.2, 0.2, 0.6, 2, 7, 43],
    10: [76, 10, 3, 0.9, 0.3, 0.2, 0.3, 0.9, 3, 10, 76],
    11: [120, 14, 5.2, 1.4, 0.4, 0.2, 0.2, 0.4, 1.4, 5.2, 14, 120],
    12: [170, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 170],
    13: [260, 37, 11, 4, 1, 0.2, 0.2, 0.2, 0.2, 1, 4, 11, 37, 260],
    14: [420, 56, 18, 5, 1.9, 0.3, 0.2, 0.2, 0.2, 0.3, 1.9, 5, 18, 56, 420],
    15: [620, 83, 27, 8, 3, 0.5, 0.2, 0.2, 0.2, 0.2, 0.5, 3, 8, 27, 83, 620],
    16: [1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130, 1000]
  }
};
```

### 闪电模式赔付表

```javascript
interface LightningPayouts {
  payouts: number[];       // 每个槽位的赔付
  cells: Array<{           // 特殊钉子配置
    row: number;           // 行索引
    column: number;        // 列索引
    multiplier: number;    // 倍数
  }>;
  seed: string;            // 随机种子
}

// 生成闪电模式赔付表
function generateLightningPayouts(seed: string): LightningPayouts {
  const rng = new SeededRandom(seed);
  const rows = 16;
  const slots = rows + 1;
  
  const payouts = new Array(slots).fill(0);
  const cells = [];
  
  // 随机选择 3-5 个高倍数位置
  const specialCount = rng.nextInt(3, 6);
  const specialSlots = rng.sample(slots, specialCount);
  
  for (let i = 0; i < slots; i++) {
    if (specialSlots.includes(i)) {
      // 高倍数槽位
      payouts[i] = rng.nextFloat(50, 1000);
      
      // 在路径上放置特殊钉子
      const pathLength = rows;
      const specialPinCount = rng.nextInt(2, 4);
      
      for (let j = 0; j < specialPinCount; j++) {
        const row = rng.nextInt(0, pathLength);
        const column = calculateColumnForSlot(i, row);
        const multiplier = rng.nextFloat(1.5, 5);
        
        cells.push({ row, column, multiplier });
      }
    } else {
      // 普通槽位
      payouts[i] = rng.nextFloat(0.5, 10);
    }
  }
  
  return { payouts, cells, seed };
}
```

### 概率计算

```javascript
// 二项分布概率计算
function calculateProbability(rows, slot) {
  const n = rows;
  const k = slot;
  const p = 0.5;  // 每次弹跳左右概率相等
  
  // 组合数 C(n, k)
  const coefficient = factorial(n) / (factorial(k) * factorial(n - k));
  
  // 二项分布公式
  return coefficient * Math.pow(p, n);
}

function factorial(n) {
  if (n <= 1) return 1;
  return n * factorial(n - 1);
}

// 生成概率表
function generateChanceTable() {
  const chanceTable = {};
  
  for (let rows = 8; rows <= 16; rows++) {
    const slots = rows + 1;
    chanceTable[rows] = [];
    
    for (let slot = 0; slot < slots; slot++) {
      const probability = calculateProbability(rows, slot);
      chanceTable[rows].push(probability);
    }
  }
  
  return chanceTable;
}

// 概率表（预计算）
const CHANCE_TABLE = generateChanceTable();
```

---

## 🎨 视觉效果

### 1. 颜色系统

```javascript
// 根据赔付计算颜色（闪电模式）
function getColorForPayout(payout, isLightning = false) {
  const colorMap = [
    { threshold: 900, color: 0xA8CCE9, texture: 'purple_star', sound: 'me' },
    { threshold: 10, color: 0x757A41, texture: 'dark_blue_star', sound: 'doo' },
    { threshold: 1, color: 0x61AE3B, texture: 'blue_star', sound: 're' },
    { threshold: 0, color: 0x57CBB2, texture: 'green_star', sound: 'fa' },
    { threshold: -Infinity, color: 0x6E7B82, texture: 'skeleton', sound: 'skeleton' }
  ];
  
  const config = colorMap.find(c => payout > c.threshold) || colorMap[colorMap.length - 1];
  
  return {
    color: config.color,
    texture: isLightning ? '' : Textures[config.texture].texture,
    sound: config.sound
  };
}

// 根据位置计算颜色（标准模式）
function getColorForPosition(position, totalSlots, isLightning = false) {
  const edgeThreshold = totalSlots < 14 ? [1, 2] : totalSlots < 17 ? [1, 3] : [2, 3];
  const [edge1, edge2] = edgeThreshold;
  
  if (position < edge1 || position >= totalSlots - edge1) {
    return {
      color: 0xF10021,
      texture: isLightning ? '' : Textures['red_star'].texture,
      sound: 'me'
    };
  }
  
  if ((position >= edge1 && position < edge1 + edge2) || 
      position >= totalSlots - edge2 - edge1) {
    return {
      color: 0xFE4619,
      texture: isLightning ? '' : Textures['orange_star'].texture,
      sound: 're'
    };
  }
  
  return {
    color: 0xFFB843,
    texture: isLightning ? '' : Textures['yellow_star'].texture,
    sound: 'doo'
  };
}
```

### 2. 粒子系统

```javascript
const PARTICLE_CONFIG = {
  alpha: {
    start: 1,
    end: 0.5
  },
  scale: {
    start: 1,
    end: 0.001,
    minimumScaleMultiplier: 0.5
  },
  color: {
    start: "#ffffff",
    end: "#ffffff"
  },
  speed: {
    start: 20,
    end: 0,
    minimumSpeedMultiplier: 4
  },
  acceleration: {
    x: 0,
    y: -100
  },
  maxSpeed: 0,
  startRotation: {
    min: 0,
    max: 360
  },
  noRotation: false,
  rotationSpeed: {
    min: 40,
    max: 400
  },
  lifetime: {
    min: 0.5,
    max: 0.5
  },
  blendMode: "normal",
  frequency: 0.01,
  emitterLifetime: 0.5,
  maxParticles: 10,
  pos: {
    x: 0,
    y: 0
  },
  addAtBack: false,
  spawnType: "ring",
  spawnCircle: {
    x: 0,
    y: 0,
    r: 10,
    minR: 10
  }
};

class ParticleEmitter extends Container {
  constructor(texture) {
    super();
    
    this.particles = new Emitter(
      this,
      texture,
      PARTICLE_CONFIG
    );
    
    this.particles.emit = false;
    this.particles.autoUpdate = true;
  }
  
  destroy() {
    this.particles.destroy();
  }
}
```

### 3. 工具提示

```javascript
class Tooltip extends Sprite {
  static width = 560;
  static height = 144;
  
  static toolLabelStyle = new TextStyle({
    fontSize: 28,
    fill: 0x9B9DA7,
    fontFamily: 'Averta Std'
  });
  
  static toolTextStyle = new TextStyle({
    fontSize: 28,
    fill: 0x303B3D,
    fontWeight: '700',
    fontFamily: 'Averta Std'
  });
  
  constructor() {
    super();
    
    this.profit = null;
    this.chance = null;
    this.padding = 20;
    this.arrow = null;
    this.xArea = [
      -(Table.width - Tooltip.width / 2) / 2 - 10,
      (Table.width - Tooltip.width / 2) / 2 + 10
    ];
    this.visibleNum = 0;
    
    this.width = Tooltip.width;
    this.height = Tooltip.height;
    this.texture = Textures['tooltip'].texture;
    this.visible = false;
    
    this.pivot.x = this.width / 2;
    this.pivot.y = this.height / 2;
    
    this.drawArrow();
    this.drawLabel();
    this.drawProfit();
    this.drawChance();
    
    this.scale.x = this.scale.y = 0.5;
  }
  
  drawArrow() {
    this.arrow = new Sprite(Textures['arrow'].texture);
    this.arrow.x = this.width / 2;
    this.arrow.anchor.x = 0.5;
    this.arrow.y = this.height;
    this.addChild(this.arrow);
  }
  
  drawLabel() {
    const profitLabel = new Text('Win Amount', Tooltip.toolLabelStyle);
    profitLabel.x = this.padding * 2;
    profitLabel.y = this.padding * 0.8;
    
    const chanceLabel = new Text('Chance', Tooltip.toolLabelStyle);
    chanceLabel.x = this.width / 2 + this.padding;
    chanceLabel.y = this.padding * 0.8;
    
    this.addChild(profitLabel);
    this.addChild(chanceLabel);
  }
  
  drawProfit() {
    this.profit = new Text('2 ETH', Tooltip.toolTextStyle);
    this.profit.x = this.padding * 2 + 10;
    this.profit.y = this.padding * 2.4 + 28;
    this.addChild(this.profit);
  }
  
  drawChance() {
    this.chance = new Text('34.05%', Tooltip.toolTextStyle);
    this.chance.x = this.width / 2 + this.padding + 10;
    this.chance.y = this.padding * 2.4 + 28;
    this.addChild(this.chance);
  }
  
  show(x, y, profitText, chanceValue) {
    this.visibleNum++;
    this.visible = this.visibleNum > 0;
    
    let arrowX = this.width / 2;
    
    if (x > this.xArea[1]) {
      arrowX += x - this.xArea[1];
      x = this.xArea[1];
    } else if (x < this.xArea[0]) {
      arrowX += x + this.xArea[1];
      x = this.xArea[0];
    }
    
    this.x = x;
    this.arrow.x = arrowX * 2;
    this.y = y - this.height;
    
    this.profit.text = profitText;
    this.chance.text = (chanceValue * 100).toFixed(4) + '%';
  }
  
  hide() {
    setTimeout(() => {
      this.visibleNum--;
      this.visible = this.visibleNum > 0;
    }, 200);
  }
}
```

---

## ⚡ 性能优化

### 1. 对象池模式

```javascript
class ObjectPool {
  constructor(size) {
    this.elems = [];
    this.freeElems = [];
    this.size = 0;
    
    for (let i = 0; i < size; i++) {
      this.expand();
    }
  }
  
  get freeNum() {
    return this.freeElems.length;
  }
  
  get(isLightingMode = false) {
    if (this.freeElems.length === 0 || isLightingMode) {
      this.expand(isLightingMode);
    }
    
    const index = this.freeElems.pop();
    return this.elems[index];
  }
  
  put(elem) {
    elem.removeAllListeners();
    const index = this.elems.indexOf(elem);
    
    if (index !== -1) {
      this.freeElems.push(index);
    }
  }
  
  expand(isLightingMode = false) {
    this.size++;
    this.freeElems.push(
      this.elems.push(new Ball(isLightingMode)) - 1
    );
  }
}
```

### 2. 渲染器池

```javascript
class RendererPool extends ObjectPool {
  createElement() {
    const renderer = autoDetectRenderer({
      resolution: window.devicePixelRatio,
      autoDensity: true,
      transparent: true
    });
    
    renderer.plugins.interaction.autoPreventDefault = false;
    renderer.view.style.touchAction = 'auto';
    
    return renderer;
  }
}
```

### 3. 纹理缓存管理

```javascript
const TextureManager = {
  cache: {},
  
  load(urls) {
    return new Promise((resolve) => {
      const loader = new Loader();
      
      urls.forEach(url => {
        if (!this.cache[url]) {
          loader.add(url);
        }
      });
      
      loader.load((loader, resources) => {
        Object.assign(this.cache, resources);
        resolve(resources);
      });
    });
  },
  
  get(key) {
    return this.cache[key]?.texture;
  },
  
  clear() {
    for (const key in this.cache) {
      this.cache[key].texture.destroy(true);
      delete this.cache[key];
    }
  }
};
```

### 4. 更新优化

```javascript
class Table extends Container {
  update() {
    // 批量更新
    const balls = this.balls;
    const ballCount = balls.length;
    
    for (let i = 0; i < ballCount; i++) {
      balls[i].update();
    }
    
    const targets = this.targets;
    const targetCount = targets.length;
    
    for (let i = 0; i < targetCount; i++) {
      targets[i].update();
    }
    
    const lines = this.lines;
    const lineCount = lines.length;
    
    for (let i = 0; i < lineCount; i++) {
      const pins = lines[i].children;
      const pinCount = pins.length;
      
      for (let j = 0; j < pinCount; j++) {
        pins[j].update();
      }
    }
  }
}
```

---

## 🎯 使用示例

### 基础使用

```javascript
// 创建游戏实例
const game = new PlinkoGame(
  rows = 10,           // 行数
  risk = 1,            // 风险等级
  payoutTable,         // 赔付表
  lightningPayouts,    // 闪电赔付表
  isFast = false,      // 快速模式
  containerWidth,      // 容器宽度
  isHyperMode = false  // 超级模式
);

// 初始化
await game.init();

// 设置下注信息
PlinkoGame.setBetInfo({
  betAmount: new Decimal('1.00'),
  currencyName: 'BTC'
});

// 添加球体
const ball = game.addBall();

// 运行路径（0=左，1=右）
const path = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0];
await ball.run(path);

// 销毁
game.destroy();
```

### 高级配置

```javascript
// 自定义配置
const customConfig = {
  rows: 12,
  risk: 2,
  payout: PAYOUT_TABLE[2],
  width: 800,
  height: 720,
  isFast: true,
  hyperMode: false,
  soundEnabled: true,
  particlesEnabled: true
};

const game = new PlinkoGame(
  customConfig.rows,
  customConfig.risk,
  customConfig.payout,
  null,
  customConfig.isFast,
  customConfig.width,
  customConfig.hyperMode
);

// 事件监听
game.table.on('ballSettled', (path) => {
  console.log('Ball settled at path:', path);
});

game.table.on('running', (isRunning) => {
  console.log('Game running:', isRunning);
});

game.table.on('allballstop', () => {
  console.log('All balls stopped');
});

// 初始化并运行
await game.init();
```

---

## 📊 性能指标

### 目标性能

| 指标 | 目标值 | 实际值 |
|-----|--------|--------|
| 帧率 (FPS) | 60 | 60 |
| 球体数量 | 1-10 | 支持 |
| 内存占用 | < 200MB | ~150MB |
| 初始化时间 | < 500ms | ~300ms |
| 碰撞检测 | < 1ms | ~0.5ms |

### 优化建议

1. **减少Draw Call**
   - 使用 SpriteBatch
   - 合并相同纹理
   - 使用纹理图集

2. **内存优化**
   - 使用对象池
   - 及时清理未使用的纹理
   - 限制粒子数量

3. **碰撞检测优化**
   - 空间划分
   - 粗检测 + 细检测
   - 减少检测频率

---

## 🐛 调试工具

```javascript
// 开启调试模式
const DEBUG = {
  showCollisionRadius: false,
  showVelocity: false,
  showPath: false,
  logCollisions: false,
  showFPS: true
};

// FPS 计数器
class FPSCounter {
  constructor() {
    this.fps = 0;
    this.frames = 0;
    this.lastTime = performance.now();
  }
  
  update() {
    this.frames++;
    const currentTime = performance.now();
    
    if (currentTime >= this.lastTime + 1000) {
      this.fps = Math.round((this.frames * 1000) / (currentTime - this.lastTime));
      this.frames = 0;
      this.lastTime = currentTime;
    }
    
    return this.fps;
  }
}

// 碰撞调试
if (DEBUG.showCollisionRadius) {
  const graphics = new Graphics();
  graphics.lineStyle(2, 0xFF0000);
  graphics.drawCircle(ball.x, ball.y, ball.collisionRadius);
  stage.addChild(graphics);
}
```

---

## 📚 API 参考

### PlinkoGame

```typescript
class PlinkoGame {
  constructor(
    rows: number,
    risk: number,
    payout: number[][],
    lightningPayouts: LightningPayouts | null,
    isFast: boolean,
    width: number,
    hyperMode: boolean
  );
  
  async init(): Promise<void>;
  destroy(): void;
  addBall(): Ball;
  resetTable(rows: number, risk: number, payout: number[][]): void;
  
  static setBetInfo(info: BetInfo): void;
  static getBetInfo(): BetInfo;
}
```

### Table

```typescript
class Table extends Container {
  addBall(): Ball;
  removeBall(ball: Ball): void;
  reset(): void;
  playSound(sound: string, volume: number): void;
  update(): void;
}
```

### Ball

```typescript
class Ball extends Container {
  async run(path: number[]): Promise<void>;
  stop(): void;
  remove(): void;
  update(): void;
}
```

---

## 📝 版本历史

### v1.0.0 (当前)
- ✅ 完整的 PixiJS 画布实现
- ✅ 物理引擎和碰撞检测
- ✅ 三种风险等级
- ✅ 8-16 行配置
- ✅ 闪电模式
- ✅ 粒子效果
- ✅ 性能优化

---

**文档版本**: 1.0.0  
**最后更新**: 2026-03-06  
**维护者**: BC Game Development Team
