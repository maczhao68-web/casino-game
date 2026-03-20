# Plinko 游戏使用指南

## 📍 获取球体落点信息

### DropResult 接口

当球体落定时，`onDrop` 回调会返回以下信息：

```typescript
interface DropResult {
  path: string;      // 球体路径（如 "010110"）
  position: number;  // 落入的槽位位置（0 到 rows）
  payout: number;    // 该槽位的赔付倍数
}
```

### 使用示例

#### 基础用法

```typescript
import PlinkoCanvas from './components/PlinkoCanvas';

function MyGame() {
  const handleDrop = (result) => {
    console.log('落入槽位:', result.position);
    console.log('赔付倍数:', result.payout);
    console.log('路径:', result.path);
  };

  return (
    <PlinkoCanvas 
      rows={10} 
      riskLevel={1}
      onDrop={handleDrop}
    />
  );
}
```

#### 完整示例（带状态管理）

```typescript
import { useState } from 'react';
import PlinkoCanvas from './components/PlinkoCanvas';

function PlinkoGame() {
  const [lastResult, setLastResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [totalWin, setTotalWin] = useState(0);

  const handleDrop = (result) => {
    // 更新最后结果
    setLastResult(result);
    
    // 添加到历史记录
    setHistory(prev => [result, ...prev]);
    
    // 计算总赢得倍数
    setTotalWin(prev => prev + result.payout);
    
    // 其他逻辑...
    console.log(`球体落入第 ${result.position} 个槽位，获得 ${result.payout}x 赔付`);
  };

  return (
    <div>
      <PlinkoCanvas 
        rows={10} 
        riskLevel={1}
        onDrop={handleDrop}
      />
      
      {/* 显示结果 */}
      {lastResult && (
        <div>
          <p>位置: {lastResult.position}</p>
          <p>赔付: {lastResult.payout}x</p>
          <p>总赢: {totalWin}x</p>
        </div>
      )}
      
      {/* 显示历史 */}
      <ul>
        {history.map((item, i) => (
          <li key={i}>
            位置 {item.position} - {item.payout}x
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### 返回值详解

#### 1. position（槽位位置）

- **类型**: `number`
- **范围**: `0` 到 `rows`（行数）
- **说明**: 球体最终落入的槽位索引
- **示例**: 
  - 如果有 10 行，则有 11 个槽位（0-10）
  - `position: 0` 表示最左边的槽位
  - `position: 5` 表示中间槽位
  - `position: 10` 表示最右边的槽位

```typescript
// 根据位置判断是否在边缘
const isEdge = result.position === 0 || result.position === rows;

// 根据位置判断是否在中间
const isCenter = Math.abs(result.position - rows / 2) < 2;
```

#### 2. payout（赔付倍数）

- **类型**: `number`
- **说明**: 该槽位的赔付倍数
- **范围**: 取决于风险等级和行数
  - 低风险: 0.2x - 16x
  - 中风险: 0.2x - 110x
  - 高风险: 0.2x - 1000x

```typescript
// 根据赔付判断等级
if (result.payout >= 100) {
  console.log('超高赔付！');
} else if (result.payout >= 10) {
  console.log('高赔付！');
} else if (result.payout >= 2) {
  console.log('中等赔付');
} else {
  console.log('低赔付');
}
```

#### 3. path（路径字符串）

- **类型**: `string`
- **格式**: 由 `'0'` 和 `'1'` 组成的字符串
- **说明**: 
  - `'0'` 表示向左弹跳
  - `'1'` 表示向右弹跳
- **长度**: 等于行数

```typescript
// 解析路径
const leftCount = result.path.split('0').length - 1;
const rightCount = result.path.split('1').length - 1;

console.log(`向左弹跳 ${leftCount} 次，向右弹跳 ${rightCount} 次`);

// 路径和位置的关系
// position = rightCount
```

### 实际应用场景

#### 场景 1: 计算总收益

```typescript
function calculateProfit(betAmount, result) {
  return betAmount * result.payout;
}

const handleDrop = (result) => {
  const bet = 1.0; // 下注金额
  const profit = calculateProfit(bet, result);
  
  console.log(`下注 ${bet}，获得 ${profit}`);
};
```

#### 场景 2: 统计分析

```typescript
const [stats, setStats] = useState({
  totalDrops: 0,
  totalPayout: 0,
  maxPayout: 0,
  positionCounts: {}
});

const handleDrop = (result) => {
  setStats(prev => ({
    totalDrops: prev.totalDrops + 1,
    totalPayout: prev.totalPayout + result.payout,
    maxPayout: Math.max(prev.maxPayout, result.payout),
    positionCounts: {
      ...prev.positionCounts,
      [result.position]: (prev.positionCounts[result.position] || 0) + 1
    }
  }));
};
```

#### 场景 3: 触发特效

```typescript
const handleDrop = (result) => {
  // 根据赔付显示不同特效
  if (result.payout >= 100) {
    showFireworks(); // 超高赔付特效
  } else if (result.payout >= 10) {
    showSparks(); // 高赔付特效
  }
  
  // 播放声音
  playSound(result.payout >= 10 ? 'bigwin' : 'win');
};
```

#### 场景 4: 保存到后端

```typescript
const handleDrop = async (result) => {
  try {
    await fetch('/api/plinko/result', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        position: result.position,
        payout: result.payout,
        path: result.path,
        rows: rows,
        riskLevel: riskLevel,
        timestamp: Date.now()
      })
    });
  } catch (error) {
    console.error('保存失败:', error);
  }
};
```

### 槽位位置对照表

以 10 行为例（11 个槽位）：

```
位置 0:  最左边（通常高赔付）
位置 1:  左侧第2个
位置 2:  左侧第3个
...
位置 5:  中间位置（通常低赔付）
...
位置 9:  右侧第2个
位置 10: 最右边（通常高赔付）
```

### 概率计算

根据二项分布，球体落入每个槽位的概率：

```typescript
function calculateProbability(rows: number, position: number): number {
  const factorial = (n: number): number => {
    if (n <= 1) return 1;
    return n * factorial(n - 1);
  };
  
  const coefficient = factorial(rows) / (factorial(position) * factorial(rows - position));
  return coefficient * Math.pow(0.5, rows);
}

// 使用
const prob = calculateProbability(10, 5); // 中间位置概率最高
console.log(`概率: ${(prob * 100).toFixed(2)}%`);
```

### 调试技巧

```typescript
const handleDrop = (result) => {
  console.group('🎯 球体落定');
  console.log('槽位位置:', result.position);
  console.log('赔付倍数:', result.payout);
  console.log('路径详情:', result.path);
  console.log('路径分析:', {
    左: result.path.split('0').length - 1,
    右: result.path.split('1').length - 1,
    总计: result.path.length
  });
  console.groupEnd();
};
```

### 类型定义

```typescript
// 完整的类型定义
interface DropResult {
  path: string;      // 路径字符串（'0' = 左，'1' = 右）
  position: number;  // 槽位位置（0 到 rows）
  payout: number;    // 赔付倍数
}

type OnDropCallback = (result: DropResult) => void;

interface PlinkoCanvasProps {
  rows: number;              // 行数 (8-16)
  riskLevel: RiskLevel;      // 风险等级 (1=低, 2=中, 3=高)
  onDrop?: OnDropCallback;   // 落点回调
}
```

---

## 🎮 页面实现示例

当前 `page.tsx` 已经实现了完整的功能：

- ✅ 显示最后落点信息（位置、赔付、路径长度）
- ✅ 保存历史记录（最近 10 条）
- ✅ 根据赔付倍数显示不同颜色
- ✅ 实时更新显示

您可以根据需要扩展更多功能！
