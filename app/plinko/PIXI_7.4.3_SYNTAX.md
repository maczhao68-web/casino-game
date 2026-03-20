# PixiJS 7.4.3 语法对照表

本文档列出了 PixiJS 7.4.3 与较新版本的语法差异。

## 📦 Application 初始化

### ✅ PixiJS 7.4.3 (正确)

```typescript
import { Application } from 'pixi.js';

// 同步初始化
const app = new Application({
  width: 800,
  height: 600,
  backgroundColor: 0x1a1f24,
  resolution: window.devicePixelRatio,
  autoDensity: true,
  antialias: true
});

// 直接使用
document.body.appendChild(app.view);
app.stage.addChild(sprite);
```

### ❌ PixiJS 8.x (不兼容)

```typescript
// 异步初始化 - 7.4.3 不支持
const app = new Application();
await app.init({ width: 800, height: 600 });
document.body.appendChild(app.canvas); // 7.4.3 是 app.view
```

---

## 🎨 Graphics API

### ✅ PixiJS 7.4.3 (正确)

```typescript
import { Graphics } from 'pixi.js';

const graphics = new Graphics();

// 绘制圆形
graphics.beginFill(0xFF0000);
graphics.drawCircle(0, 0, 50);
graphics.endFill();

// 绘制矩形
graphics.beginFill(0x00FF00, 0.5);
graphics.drawRect(0, 0, 100, 100);
graphics.endFill();

// 绘制圆角矩形
graphics.beginFill(0x0000FF);
graphics.drawRoundedRect(0, 0, 100, 100, 10);
graphics.endFill();

// 线条样式
graphics.lineStyle(2, 0xFFFFFF, 0.8);
graphics.drawCircle(0, 0, 50);
```

### ❌ PixiJS 8.x (不兼容)

```typescript
// 新的链式 API - 7.4.3 不支持
graphics.circle(0, 0, 50);
graphics.fill(0xFF0000);

graphics.roundRect(0, 0, 100, 100, 10);
graphics.fill({ color: 0x0000FF, alpha: 0.5 });

graphics.stroke({ width: 2, color: 0xFFFFFF });
```

---

## 📝 Text API

### ✅ PixiJS 7.4.3 (正确)

```typescript
import { Text, TextStyle } from 'pixi.js';

// 创建文本样式
const style = new TextStyle({
  fontSize: 36,
  fill: 0xFFFFFF,
  fontWeight: '800',
  fontFamily: 'Arial',
  stroke: '#000000',
  strokeThickness: 4
});

// 创建文本 - 直接传入字符串和样式
const text = new Text('Hello World', style);
text.anchor.set(0.5);
```

### ❌ PixiJS 8.x (不兼容)

```typescript
// 对象参数 - 7.4.3 不支持
const text = new Text({ 
  text: 'Hello World', 
  style: style 
});
```

---

## 🎯 Container API

### ✅ PixiJS 7.4.3 (通用)

```typescript
import { Container } from 'pixi.js';

const container = new Container();

// 添加子元素
container.addChild(sprite);
container.addChildAt(sprite, 0);

// 移除子元素
container.removeChild(sprite);
sprite.removeFromParent();

// 销毁
container.destroy({ children: true });

// 位置和缩放
container.x = 100;
container.y = 100;
container.scale.set(2);
container.scale.x = 1.5;
container.scale.y = 1.5;

// 旋转和透明度
container.rotation = Math.PI / 4;
container.alpha = 0.5;
```

---

## 🖼️ Sprite API

### ✅ PixiJS 7.4.3 (通用)

```typescript
import { Sprite, Texture } from 'pixi.js';

// 从纹理创建
const sprite = new Sprite(Texture.WHITE);

// 锚点
sprite.anchor.set(0.5);
sprite.anchor.x = 0.5;
sprite.anchor.y = 0.5;

// 位置
sprite.x = 100;
sprite.y = 100;
sprite.position.set(100, 100);

// 缩放
sprite.scale.set(2);
sprite.width = 100;
sprite.height = 100;
```

---

## 🎬 Ticker API

### ✅ PixiJS 7.4.3 (正确)

```typescript
import { Ticker } from 'pixi.js';

// 使用共享 Ticker
const ticker = Ticker.shared;
ticker.maxFPS = 60;

// 添加更新函数
ticker.add((deltaTime) => {
  // 更新逻辑
  sprite.rotation += 0.01 * deltaTime;
});

// 或使用 Application 的 ticker
app.ticker.add((deltaTime) => {
  // 更新逻辑
});
```

---

## 🎨 颜色值

### ✅ PixiJS 7.4.3 (通用)

```typescript
// 十六进制颜色
const red = 0xFF0000;
const green = 0x00FF00;
const blue = 0x0000FF;

// 使用颜色
graphics.beginFill(0xFF0000);
text.style.fill = 0xFFFFFF;
```

---

## 📐 完整示例对比

### ✅ PixiJS 7.4.3 完整示例

```typescript
import { Application, Graphics, Text, TextStyle } from 'pixi.js';

// 创建应用
const app = new Application({
  width: 800,
  height: 600,
  backgroundColor: 0x1a1f24
});
document.body.appendChild(app.view);

// 绘制图形
const graphics = new Graphics();
graphics.beginFill(0xFF6B6B);
graphics.drawCircle(0, 0, 50);
graphics.endFill();
graphics.lineStyle(2, 0xFFFFFF, 0.5);
graphics.drawCircle(0, 0, 50);
graphics.x = 400;
graphics.y = 300;
app.stage.addChild(graphics);

// 创建文本
const style = new TextStyle({
  fontSize: 36,
  fill: 0xFFFFFF,
  fontWeight: '800'
});
const text = new Text('Hello PixiJS 7.4.3!', style);
text.anchor.set(0.5);
text.x = 400;
text.y = 100;
app.stage.addChild(text);

// 动画循环
app.ticker.add((delta) => {
  graphics.rotation += 0.01 * delta;
});
```

---

## 🔑 关键要点总结

| 功能 | PixiJS 7.4.3 | PixiJS 8.x |
|------|--------------|------------|
| Application 初始化 | `new Application(config)` 同步 | `await app.init(config)` 异步 |
| Canvas 引用 | `app.view` | `app.canvas` |
| Graphics 填充 | `beginFill()` / `endFill()` | `fill()` 链式调用 |
| Graphics 描边 | `lineStyle()` | `stroke()` 链式调用 |
| Graphics 圆形 | `drawCircle()` | `circle()` |
| Graphics 矩形 | `drawRect()` | `rect()` |
| Text 构造 | `new Text(string, style)` | `new Text({ text, style })` |
| Stage 引用 | `app.stage` | `app.stage` (相同) |

---

## ✅ 本项目已修正的语法

所有代码已更新为 PixiJS 7.4.3 兼容语法：

- ✅ `Pin.ts` - 使用 `beginFill()` / `drawCircle()`
- ✅ `Ball.ts` - 使用 `beginFill()` / `drawCircle()`
- ✅ `Target.ts` - 使用 `beginFill()` / `drawRoundedRect()`
- ✅ `Target.ts` - Text 使用字符串构造函数
- ✅ `PixiApp.ts` - 同步 Application 初始化
- ✅ `PixiApp.ts` - 使用 `app.view` 而非 `app.canvas`

---

**文档版本**: 1.0.0  
**PixiJS 版本**: 7.4.3  
**最后更新**: 2026-03-06
