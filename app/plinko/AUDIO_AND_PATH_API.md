# 音频播放和自定义路径 API 文档

## 概述

Plinko 游戏现在支持：
1. **音频回调** - 在球体碰撞钉子和落地时触发音频
2. **自定义路径** - 可以传入预设的掉落路径而不是随机生成

## API 使用

### 1. 基础用法（随机路径，无音频）

```typescript
// 在 PlinkoCanvas 组件中
const canvasRef = useRef<HTMLDivElement>(null);

// 调用 dropBall
(canvasRef.current as any).dropBall();
```

### 2. 使用音频回调

```typescript
// 定义音频播放函数
const playPinSound = () => {
  // 播放碰撞音效
  const audio = new Audio('/sounds/pin-hit.mp3');
  audio.play();
};

const playLandSound = () => {
  // 播放落地音效
  const audio = new Audio('/sounds/ball-land.mp3');
  audio.play();
};

// 调用 dropBall 并传入音频回调
(canvasRef.current as any).dropBall(undefined, {
  onPinCollision: playPinSound,
  onBallLanded: playLandSound
});
```

### 3. 使用自定义路径

```typescript
// 定义自定义路径
// 数组长度应该等于行数(rows)
// 0 = 向左, 1 = 向右
const customPath = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0];

// 调用 dropBall 并传入自定义路径
(canvasRef.current as any).dropBall(customPath);
```

### 4. 同时使用自定义路径和音频回调

```typescript
const customPath = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0];

const audioCallbacks = {
  onPinCollision: () => {
    new Audio('/sounds/pin-hit.mp3').play();
  },
  onBallLanded: () => {
    new Audio('/sounds/ball-land.mp3').play();
  }
};

// 调用 dropBall
(canvasRef.current as any).dropBall(customPath, audioCallbacks);
```

## TypeScript 类型定义

### dropBall 方法签名

```typescript
dropBall(
  customPath?: number[],
  audioCallbacks?: {
    onPinCollision?: () => void;
    onBallLanded?: () => void;
  }
): void
```

### Table.addBall 方法签名

```typescript
addBall(
  options?: {
    path?: number[];
    onSettled?: (result: { 
      path: string; 
      position: number; 
      payout: number 
    }) => void;
    onPinCollision?: () => void;
    onBallLanded?: () => void;
  }
): Ball
```

## 路径格式说明

### 路径数组
- **长度**: 必须等于当前的行数 (`rows`)
- **值**: `0` 或 `1`
  - `0` = 球体向左移动
  - `1` = 球体向右移动

### 路径示例

对于 10 行的游戏：
```typescript
// 完全向右
const rightPath = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1];

// 完全向左
const leftPath = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

// 中间路径
const centerPath = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0];

// 自定义路径
const customPath = [1, 1, 0, 1, 0, 0, 1, 1, 0, 1];
```

## 音频回调时机

### onPinCollision
- **触发时机**: 每次球体与钉子发生碰撞时
- **触发频率**: 每次碰撞都会触发，一次掉落可能触发多次
- **用途**: 播放碰撞音效

### onBallLanded
- **触发时机**: 球体落入底部槽位时（只触发一次）
- **触发频率**: 每次掉落只触发一次
- **用途**: 播放落地音效

## 完整示例

```typescript
import { useRef } from 'react';
import PlinkoCanvas from './components/PlinkoCanvas';

function App() {
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleDrop = () => {
    // 自定义路径（10 行）
    const path = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0];
    
    // 音频回调
    const audioCallbacks = {
      onPinCollision: () => {
        // 播放碰撞音效，可以控制音量
        const audio = new Audio('/sounds/pin-hit.mp3');
        audio.volume = 0.3;
        audio.play();
      },
      onBallLanded: () => {
        // 播放落地音效
        const audio = new Audio('/sounds/ball-land.mp3');
        audio.volume = 0.5;
        audio.play();
      }
    };
    
    // 掉落球体
    (canvasRef.current as any).dropBall(path, audioCallbacks);
  };

  return (
    <div>
      <PlinkoCanvas 
        ref={canvasRef}
        rows={10}
        riskLevel={2}
        onDrop={(result) => {
          console.log('Ball landed:', result);
        }}
      />
      <button onClick={handleDrop}>Drop Ball</button>
    </div>
  );
}
```

## 注意事项

1. **路径长度**: 确保路径数组长度与当前行数一致
2. **音频性能**: 频繁触发音频可能影响性能，建议：
   - 使用音频池
   - 控制音量
   - 使用短音效
3. **音频格式**: 建议使用 MP3 或 OGG 格式，确保浏览器兼容性
4. **错误处理**: 音频加载失败不会阻止游戏运行

## 高级用法

### 音频池实现

```typescript
class AudioPool {
  private pool: HTMLAudioElement[] = [];
  private src: string;
  private size: number;

  constructor(src: string, size: number = 5) {
    this.src = src;
    this.size = size;
    this.init();
  }

  private init() {
    for (let i = 0; i < this.size; i++) {
      const audio = new Audio(this.src);
      audio.volume = 0.3;
      this.pool.push(audio);
    }
  }

  play() {
    const audio = this.pool.find(a => a.paused || a.ended);
    if (audio) {
      audio.currentTime = 0;
      audio.play();
    }
  }
}

// 使用音频池
const pinHitPool = new AudioPool('/sounds/pin-hit.mp3', 10);
const ballLandPool = new AudioPool('/sounds/ball-land.mp3', 3);

(canvasRef.current as any).dropBall(undefined, {
  onPinCollision: () => pinHitPool.play(),
  onBallLanded: () => ballLandPool.play()
});
```

### 根据结果播放不同音效

```typescript
import PlinkoCanvas from './components/PlinkoCanvas';

<PlinkoCanvas
  rows={10}
  riskLevel={2}
  onDrop={(result) => {
    // 根据赔付倍数播放不同的音效
    if (result.payout >= 10) {
      new Audio('/sounds/big-win.mp3').play();
    } else if (result.payout >= 5) {
      new Audio('/sounds/medium-win.mp3').play();
    } else {
      new Audio('/sounds/small-win.mp3').play();
    }
  }}
/>
```
