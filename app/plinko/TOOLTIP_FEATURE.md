# 🎯 Tooltip 悬浮提示功能

## 功能说明

当鼠标悬浮在底部目标槽上时，会显示一个提示框，显示该槽位的详细信息。

## 📊 显示内容

### Tooltip 显示信息
```
┌─────────────────────┐
│ 概率        赔付    │
│ 24.61%     1.5x     │
└─────────┬───────────┘
          ▼
       [目标槽]
```

包含两个关键信息：
1. **概率** - 球体落入该槽位的概率（基于二项分布）
2. **赔付** - 该槽位的赔付倍数

## 🎨 视觉设计

### 样式
- **背景**: 深灰色半透明 (#1F2937, 95% 不透明度)
- **边框**: 灰色边框 (#374151)
- **圆角**: 8px
- **箭头**: 向下指向目标槽
- **文字**: 
  - 标签: 灰色 (#9CA3AF, 12px)
  - 数值: 白色粗体 (16px)

### 尺寸
- 宽度: 160px
- 高度: 56px
- 箭头: 6px

## 💻 实现细节

### 1. Tooltip 类 (`lib/Tooltip.ts`)

创建独立的 Tooltip 组件：

```typescript
class Tooltip extends Container {
  // 显示提示框
  show(x: number, y: number, probability: number, payout: number)
  
  // 隐藏提示框
  hide()
}
```

#### 特性
- ✅ 自动定位在目标槽上方
- ✅ 边界检测（防止超出画布）
- ✅ 平滑显示/隐藏
- ✅ 半透明背景
- ✅ 箭头指示

### 2. Target 类更新 (`lib/Target.ts`)

添加交互事件：

```typescript
class Target extends Container {
  public onHover: ((target: Target) => void) | null;
  public onHoverEnd: (() => void) | null;
  
  private setupInteraction() {
    this.on('pointerover', () => {
      this.onHover?.(this);
    });
    
    this.on('pointerout', () => {
      this.onHoverEnd?.();
    });
  }
}
```

#### 特性
- ✅ 鼠标指针变为手型 (`cursor: 'pointer'`)
- ✅ 可交互 (`interactive: true`)
- ✅ 悬浮事件回调

### 3. Table 类更新 (`lib/Table.ts`)

管理 Tooltip 显示：

```typescript
class Table extends Container {
  private tooltip: Tooltip;
  
  private showTooltip(target: Target) {
    this.tooltip.show(
      target.x,
      target.y,
      target.chance,
      target.payout
    );
  }
  
  private hideTooltip() {
    this.tooltip.hide();
  }
}
```

## 🎮 使用示例

### 用户交互流程

1. **鼠标移入目标槽**
   - 目标槽变为手型光标
   - Tooltip 显示在目标槽上方
   - 显示概率和赔付信息

2. **鼠标在目标槽上移动**
   - Tooltip 保持显示
   - 信息不变

3. **鼠标移出目标槽**
   - Tooltip 立即隐藏
   - 光标恢复正常

### 不同槽位的显示示例

#### 边缘高赔付槽位
```
┌─────────────────────┐
│ 概率        赔付    │
│ 0.39%      29x      │
└─────────┬───────────┘
          ▼
       [🟣29x]
```

#### 中间低赔付槽位
```
┌─────────────────────┐
│ 概率        赔付    │
│ 24.61%    0.2x      │
└─────────┬───────────┘
          ▼
       [⚫0.2x]
```

## 📐 概率计算

使用二项分布公式计算：

```typescript
function calculateProbability(rows: number, slot: number): number {
  const n = rows;
  const k = slot;
  const p = 0.5;
  
  const coefficient = factorial(n) / (factorial(k) * factorial(n - k));
  return coefficient * Math.pow(p, n);
}
```

### 概率特点
- 中间槽位概率最高
- 边缘槽位概率最低
- 符合正态分布
- 所有概率之和 = 100%

### 示例（8 行）

| 槽位 | 概率 | 赔付（低风险） |
|------|------|----------------|
| 0 | 0.39% | 5.6x |
| 1 | 3.13% | 2.1x |
| 2 | 10.94% | 1.1x |
| 3 | 21.88% | 1.0x |
| 4 | 27.34% | 0.5x |
| 5 | 21.88% | 1.0x |
| 6 | 10.94% | 1.1x |
| 7 | 3.13% | 2.1x |
| 8 | 0.39% | 5.6x |

## 🎨 自定义样式

如需自定义 Tooltip 样式，修改 `Tooltip.ts`：

```typescript
// 修改背景颜色
this.background.beginFill(0x1F2937, 0.95);

// 修改文字样式
const labelStyle = new TextStyle({
  fontSize: 12,
  fill: 0x9CA3AF,
  fontFamily: 'Arial, sans-serif'
});

// 修改尺寸
const width = 160;
const height = 56;
```

## 🔧 配置选项

### 位置调整

```typescript
// Tooltip 默认显示在目标槽上方 70px
this.y = y - 70;

// 如果超出上边界，显示在下方 40px
if (this.y < 0) {
  this.y = y + 40;
}
```

### 箭头大小

```typescript
const arrowSize = 6; // 箭头三角形大小
```

## 📱 响应式支持

- ✅ 自动边界检测
- ✅ 适配不同行数配置
- ✅ 缩放时保持比例
- ✅ 触摸设备支持

## 🎯 技术要点

### 1. 事件系统
使用 PixiJS 的 `pointerover` 和 `pointerout` 事件

### 2. 层级管理
Tooltip 添加到 Table 的最上层，确保不被遮挡

### 3. 性能优化
- 单例模式（整个 Table 共用一个 Tooltip）
- 按需显示/隐藏
- 无需频繁创建销毁

### 4. 样式一致性
与整体设计风格保持一致

## 🎨 完整示例

```typescript
// 创建 Table 时自动初始化 Tooltip
const table = new Table(app, rows, payouts);

// 用户交互自动触发
// 无需额外代码
```

## 🐛 调试

### 检查 Tooltip 是否显示

```typescript
// 在 Table.ts 中添加日志
private showTooltip(target: Target) {
  console.log('显示 Tooltip', {
    x: target.x,
    y: target.y,
    chance: target.chance,
    payout: target.payout
  });
  this.tooltip.show(...);
}
```

### 检查事件绑定

```typescript
// 在 Target.ts 中添加日志
this.on('pointerover', () => {
  console.log('鼠标悬浮在目标槽上');
  this.onHover?.(this);
});
```

## 📝 未来增强

可能的功能扩展：

1. **动画效果**
   - 淡入淡出动画
   - 缩放动画

2. **更多信息**
   - 显示预期收益
   - 显示该槽位的历史命中次数

3. **自定义内容**
   - 允许外部自定义 Tooltip 内容
   - 支持富文本

4. **主题系统**
   - 亮色/暗色主题切换
   - 自定义颜色方案

---

**功能版本**: 1.0.0  
**实现日期**: 2026-03-06  
**依赖**: PixiJS 7.4.3
