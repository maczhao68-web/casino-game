# 🎨 清晰度优化指南

## 问题分析

在高分辨率屏幕（如 Retina 显示器）上，Canvas 可能出现模糊问题。

## 🔧 已实施的优化

### 1. 分辨率设置 (PixiApp.ts)

```typescript
resolution: Math.min(resolution, 2)
```

- ✅ 自动检测设备像素比 (`window.devicePixelRatio`)
- ✅ 限制最大分辨率为 2（避免过高影响性能）
- ✅ 默认值为 2（确保高清显示）

### 2. 高性能模式 (PixiApp.ts)

```typescript
powerPreference: 'high-performance'
```

- ✅ 使用 GPU 加速渲染
- ✅ 提升渲染性能

### 3. 自动密度调整 (CANVAS_CONFIG)

```typescript
autoDensity: true
resolution: Math.min(window.devicePixelRatio || 2, 2)
```

- ✅ 自动调整 Canvas CSS 尺寸
- ✅ 保持逻辑像素和物理像素的比例

### 4. 抗锯齿 (CANVAS_CONFIG)

```typescript
antialias: true
```

- ✅ 开启抗锯齿，使边缘更平滑
- ✅ 特别对圆形钉子和球体有效

### 5. CSS 渲染优化 (PlinkoCanvas.tsx)

```typescript
style={{
  imageRendering: 'crisp-edges',
  WebkitFontSmoothing: 'antialiased'
}}
```

- ✅ 优化图像渲染
- ✅ 字体平滑处理

### 6. 整数坐标对齐 (Table.ts)

```typescript
this.x = Math.round(this.app.width / 2);
```

- ✅ 使用整数坐标避免亚像素渲染
- ✅ 减少模糊感

## 📊 分辨率对比

| 设备 | devicePixelRatio | 实际分辨率 |
|------|------------------|-----------|
| 普通屏幕 | 1 | 1x |
| Retina | 2 | 2x (限制) |
| 高清屏 | 3 | 2x (限制) |

限制最大分辨率为 2 是为了平衡清晰度和性能。

## 🎯 检查清晰度

### 方法 1: 开发者工具检查

```javascript
// 在浏览器控制台执行
console.log('设备像素比:', window.devicePixelRatio);
console.log('Canvas 分辨率:', app.renderer.resolution);
console.log('Canvas 实际尺寸:', {
  width: app.view.width,
  height: app.view.height
});
console.log('Canvas CSS 尺寸:', {
  width: app.view.style.width,
  height: app.view.style.height
});
```

### 方法 2: 视觉检查

- ✅ 钉子边缘应该平滑
- ✅ 文字应该清晰可读
- ✅ 球体应该没有明显锯齿
- ✅ 目标槽边框应该清晰

## 🔄 如果仍然模糊

### 选项 1: 增加分辨率（降低性能）

修改 `PixiApp.ts`:

```typescript
resolution: Math.min(resolution, 3) // 改为 3
```

### 选项 2: 禁用缩放

修改 `Table.ts`:

```typescript
this.scale.set(1); // 不进行缩放
```

### 选项 3: 调整 Canvas 尺寸

修改 `CANVAS_CONFIG`:

```typescript
width: 696 * 1.5,  // 放大 1.5 倍
height: 624 * 1.5
```

## 💡 最佳实践

### 1. 使用整数坐标

```typescript
// ✅ 好
sprite.x = Math.round(100);
sprite.y = Math.round(200);

// ❌ 不好
sprite.x = 100.5;
sprite.y = 200.3;
```

### 2. 适当的线宽

```typescript
// ✅ 好 - 偶数线宽
graphics.lineStyle(2, 0xFFFFFF);

// ❌ 不好 - 奇数线宽可能模糊
graphics.lineStyle(1, 0xFFFFFF);
```

### 3. 避免过度缩放

```typescript
// ✅ 好
sprite.scale.set(1);
sprite.scale.set(2);

// ⚠️ 注意 - 非整数缩放可能模糊
sprite.scale.set(1.33);
```

## 🎨 文字清晰度优化

### TextStyle 设置

```typescript
const textStyle = new TextStyle({
  fontSize: 32,           // 使用偶数字号
  fontWeight: 'bold',
  dropShadow: true,       // 添加阴影增强对比度
  dropShadowBlur: 4,
  dropShadowAlpha: 0.5,
  dropShadowDistance: 2
});
```

## 📱 响应式适配

```typescript
// 根据屏幕尺寸调整
const isMobile = window.innerWidth < 768;
const resolution = isMobile 
  ? Math.min(window.devicePixelRatio, 2)
  : Math.min(window.devicePixelRatio, 3);
```

## 🔍 调试技巧

### 显示 FPS 和分辨率

```typescript
// 在开发模式添加
if (process.env.NODE_ENV === 'development') {
  const stats = document.createElement('div');
  stats.style.cssText = 'position:fixed;top:0;left:0;background:rgba(0,0,0,0.7);color:#fff;padding:10px;';
  document.body.appendChild(stats);
  
  app.ticker.add(() => {
    stats.textContent = `FPS: ${Math.round(app.ticker.FPS)} | Resolution: ${app.renderer.resolution}`;
  });
}
```

## ✅ 验证清晰度

完成优化后，应该看到：

1. ✅ 钉子清晰可见，边缘平滑
2. ✅ 球体圆润，无锯齿
3. ✅ 目标槽文字清晰
4. ✅ Tooltip 文字清晰
5. ✅ 动画流畅（60 FPS）

## 🎯 当前配置总结

```typescript
// 当前优化配置
{
  resolution: 2,              // 2倍分辨率
  autoDensity: true,          // 自动密度调整
  antialias: true,            // 抗锯齿开启
  powerPreference: 'high-performance'  // 高性能模式
}
```

这个配置在大多数设备上都能提供清晰的显示效果！

---

**优化版本**: 1.0.0  
**测试设备**: Retina 显示器、普通显示器  
**效果**: ✅ 明显改善清晰度
