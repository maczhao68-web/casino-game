# 🎮 Mines 游戏代码分析报告

> 分析时间：2026-03-23  
> 代码来源：BCGame (`bc.game`) Mines 游戏打包产物  
> 构建产物路径：`/assets/`（共 60 个 JS 模块）

---

## 一、项目概览

| 属性 | 值 |
|------|-----|
| 游戏名称 | Mines（地雷扫雷） |
| 游戏 ID | `Mines98` |
| 命名空间 | `/g/mines/98` |
| 所属平台 | BCGame (`bc.game`) |
| 前端框架 | **SolidJS**（响应式 UI，类 React 语法） |
| 通信协议 | **Protobuf（Protocol Buffers）** |
| 构建工具 | **Vite + Module Federation**（入口 `remoteEntry.js`） |
| RTP（返还率） | **98%** |
| 公平性验证地址 | `https://bcgame-project.github.io/verify/mines.html` |

---

## 二、Mines 游戏核心原理

### 2.1 棋盘结构

```
棋盘尺寸：5 × 5 = 25 个格子
格子编号：1 ~ 25（顺序排列）
地雷数量：1 ~ 24（由玩家通过滑块选择）
```

### 2.2 格子状态枚举

来自 `index-OylIWDuG.js` 中的 `Xe` 枚举：

| 枚举值 | 数字 | 含义 |
|--------|------|------|
| `initial` | 0 | 初始未翻开状态 |
| `mines` | 1 | 踩到地雷（触发爆炸动画） |
| `gems` | 2 | 成功翻出宝石 |
| `unselectedMines` | 3 | 游戏结束后，显示玩家未触及的地雷 |
| `unselectedGems` | 4 | 游戏结束后，显示玩家未触及的宝石 |
| `select` | 5 | 自动模式下被玩家预选的格子 |

### 2.3 游戏状态流转（PlayState）

```
pending（等待下注）
   │
   ▼ 点击 BET
playing（游戏进行中，可翻格子）
   │
   ├──▶ guessing（等待服务器返回翻格结果）──▶ playing（继续翻格）
   │                                              │
   │                                              ▼（踩雷 / 全部翻完）
   │                                             end（游戏结束）
   │
   └──▶ cashouting（主动 Cashout 中）──▶ end（游戏结束）
```

---

## 三、Protobuf 数据结构（核心通信协议）

游戏前后端通过 **Protocol Buffers** 进行二进制通信，以下为关键消息类型：

### 3.1 下注请求 `BetValue`
```protobuf
message BetValue {
  sint32 mines = 1;  // 本局地雷数量（1~24）
}
```

### 3.2 服务端返回 `GameValue`
```protobuf
message GameValue {
  double   odds         = 1;  // 当前赔率（需除以 oddsScale）
  sint32[] fields       = 2;  // 已翻开的宝石格子编号
  sint32[] cards        = 3;  // 全部格子分布（前 mines 个为地雷位置）
  string   distributeId = 4;  // 分发 ID（公平性验证用）
}
```

### 3.3 翻格子请求 `Next`
```protobuf
message Next {
  sint32[] fields = 1;  // 要翻开的格子编号（可单个或多个）
}
```

### 3.4 结账请求 `CashoutValue`
```protobuf
message CashoutValue {
  sint32 frontgroundId = 15;  // txId（交易 ID）
}
```

---

## 四、核心游戏逻辑（关键代码解析）

### 4.1 游戏类 `Mines`（核心 API）

```javascript
class Mines extends BaseGame {
  config     = { id: "Mines98", key: "mines", namespace: "/g/mines/98" }
  alias      = "Mines"

  // 下注（开始一局）
  async play({ currency, params: { mines } }) {
    const value = encode(BetValue)({ mines })
    return await this.bet({ ...params, value })
  }

  // 翻格子（核心交互，支持单个或批量）
  async guess(fieldIndex | fieldArray) {
    return await this.request("next",
      encode(Next)({ fields: Array.isArray(e) ? e : [e] })
    ).then(decode(GameValue))
  }

  // 主动结账（锁定当前赔率收益）
  async cashout(txId) {
    return await this.request("cashout",
      encode(CashoutValue)({ frontgroundId: txId })
    ).then(decodeBetResult)
  }

  // 恢复中断的游戏（断线重连）
  async join() {
    return await this.request("join").then(decodeBetResult)
  }

  // 判断本局是否获胜
  isWin(result) {
    if (betAmount === 0) return odds > 0
    return winAmount * betAmount > 0
  }

  // Mines 不设最大利润上限
  calcMaxProfit() { return new Decimal(0) }
}
```

### 4.2 赔率计算公式

```javascript
// 下一格宝石翻出后的预期赔率（来自利润预览组件 kt）
nextOdds = (
  (25 - 已翻宝石数) / (25 - 矿数 - 已翻宝石数)
  × 当前赔率 - 当前赔率 + 1
)

// 游戏刚开始（未翻任何格子）时的初始预期赔率：
initialOdds = 25 / (25 - minesCount) × RTP    // RTP = 0.98
```

> **规律**：地雷越多，每翻一格赔率增幅越大；剩余可翻格子越少，赔率越高，风险越高。

### 4.3 游戏结束时棋盘揭示逻辑

```javascript
// Ke() 函数：将服务端 cards 数组映射回棋盘格子状态
function revealBoard(grids, gameValue, minesCount) {
  const mineCards = gameValue.cards.slice(0, minesCount)     // 地雷位置
  const safeCards = gameValue.cards.slice(minesCount)        // 安全位置

  // 玩家翻开过的格子（fields）中，哪些是雷、哪些是宝石
  const { true: revealedMines, false: revealedGems }     = groupBy(mineCards, f => fields.includes(f))
  // 玩家未触及的格子中，哪些是雷、哪些是宝石
  const { true: unrevealedMines, false: unrevealedGems } = groupBy(safeCards, f => fields.includes(f))

  // 按状态映射回棋盘 grids 数组
  return grids.map(grid => ({
    ...grid,
    state: findStateFor(grid.value, [
      [State.mines,           revealedMines],
      [State.gems,            revealedGems],
      [State.unselectedMines, unrevealedMines],
      [State.unselectedGems,  unrevealedGems],
    ])
  }))
}
```

### 4.4 随机翻格逻辑（Pick a Tile Randomly）

```javascript
function pickRandomTile(existingFields) {
  let idx = -1
  while (idx < 0) {
    const rand = parseInt(Math.floor(Math.random() * 25)) + 1  // 1~25
    if (!existingFields.includes(rand)) idx = rand
  }
  return idx
}
```

---

## 五、游戏模式

### 5.1 手动模式（Manual）

- 玩家每次**点击棋盘格子**手动翻开
- 可随时点击 **Cash Out** 按钮锁定当前赔率收益
- 游戏期间 BET 按钮变为 **Cash Out**，显示当前可获得金额
- 支持热键操作：
  - `W` → Cash Out（结账）
  - `P` → Pick a Tile（随机翻一格）

### 5.2 自动模式（Auto）

- 玩家先在棋盘上**预选若干格子**（状态变为 `select`）
- 点击 BET 后，系统自动**顺序翻开**所有预选格子
- 若全部预选格子翻完且未踩雷 → **自动 Cashout**
- 若踩雷 → 游戏结束

### 5.3 自动投注（Auto Play）

位于 `auto-play-Zq3paDZd.js`，支持以下控制参数：

| 参数 | 含义 |
|------|------|
| `playTimes` | 自动投注局数（为空则无限） |
| `winIncrease` | 赢后增加投注额百分比 |
| `loseIncrease` | 输后增加投注额百分比 |
| `winStopAt` | 累计盈利达到此值时停止 |
| `loseStopAt` | 累计亏损达到此值时停止 |
| `strategy` | 高级策略脚本（马丁格尔、帕罗利等） |

```javascript
// 自动投注每局结束后的调整逻辑（简化）
if (isWin) {
  amount = winIncrease.checked
    ? originalAmount
    : amount × (1 + winIncrease.value / 100)
} else {
  amount = loseIncrease.checked
    ? originalAmount
    : amount × (1 + loseIncrease.value / 100)
}
```

---

## 六、UI 组件结构

```
Vt()  ← 游戏主组件（GamePage）
 ├── W（游戏模式 Tab：Manual / Auto）
 │    ├── Manual Tab
 │    │    ├── BetAmount（投注金额输入）
 │    │    ├── Slider（矿数选择 1~24）
 │    │    ├── "Pick a Tile Randomly" 按钮（游戏进行中显示）
 │    │    ├── BetButton / CashoutButton（状态切换）
 │    │    └── 下一格赔率预览（kt 组件）
 │    └── Auto Tab
 │         ├── BetAmount（投注金额输入）
 │         ├── Slider（矿数选择 1~24）
 │         ├── AutoBetButton（含 isAutoPlaying 状态）
 │         └── AutoBetControls（win/lose 增量、停止条件）
 │
 └── GameBoard（游戏棋盘区域）
      ├── ct()  ← 5×5 棋盘（25 格）
      │    └── ot()  ← 单个格子组件（含动画状态）
      └── Ct()  ← 下一格 Cashout 提示（悬浮预览）
```

---

## 七、音效系统

```javascript
const soundConfig = {
  bet:        "assets/bet-Dw09nK91.mp3",          // 下注音效
  mines:      "assets/sound_mines-4kDB9oys.mp3",   // 踩雷爆炸音效
  gems:       "assets/sound_gems-CdrVhvk9.mp3",    // 翻出宝石音效
  hover:      "assets/sound_hover-Ygs_9fq7.mp3",   // 鼠标悬停音效
  cashout:    "assets/win-ef8F0wrx.mp3",           // 成功 Cashout 音效
  background: {
    src:    "assets/sound_bg-Dl6VH804.mp3",        // 背景音乐（循环）
    loop:   true,
    volume: 0.5
  }
}
```

---

## 八、可证明公平性（Provably Fair）

游戏采用 **服务端种子 + 客户端种子 + Nonce** 三元组机制：

```
地雷位置 = Hash(ServerSeed + ClientSeed + Nonce)
```

| 元素 | 说明 |
|------|------|
| `ServerSeed` | 服务端生成，游戏前以哈希形式公示 |
| `ClientSeed` | 玩家可自定义，默认随机生成（10~32位） |
| `Nonce` | 投注次数，每次自动+1，重置种子后归零 |
| `distributeId` | 每局结果的唯一分发 ID，用于验证 |

- 玩家可在 [验证页面](https://bcgame-project.github.io/verify/mines.html) 自行核验历史结果
- 每局结束后可更换种子，更换后 Nonce 重置为 0

---

## 九、其余模块功能速查

| 文件名 | 功能描述 |
|--------|---------|
| `index-OylIWDuG.js` | **游戏主逻辑**，含棋盘渲染、状态管理、下注/翻格/结账完整流程 |
| `multi-stage-game-CQ5eBehg.js` | 多阶段游戏通用封装（play/join/cashout/声音/状态管理） |
| `auto-play-Zq3paDZd.js` | 自动投注引擎（策略脚本执行、win/lose 增量控制） |
| `AutoBetControls-Byzun5GN.js` | 自动投注控制 UI（win/lose 增量、停止条件） |
| `SingleBetButton-D4NM8Y7_.js` | 单次手动投注按钮组件 |
| `SingleLogs-3Qg93Ix8.js` | 单局游戏日志记录展示 |
| `GameFairnessFile-DY5VrSXQ.js` | 可证明公平性说明面板 |
| `GameBankrollHelp-DZmO8aPs.js` | 各币种最大利润说明 |
| `GameActions-Dy-7g_A2.js` | 顶部工具栏（音效/热键/电影模式/LiveStats 等按钮） |
| `Sound-DMdAEtkj.js` | 音效播放系统（含背景音乐控制） |
| `useGameRTP-C-elnqSP.js` | 读取游戏 RTP，默认返回 0.98（98%） |
| `config-GXf-Fp3W.js` | 全平台所有游戏配置（ID、namespace、验证链接） |
| `game-CzI0rifL.js` | 通用工具函数（自动投注参数序列化、赔率/利润计算） |
| `BetAmount-BfAV3FHK.js` | 投注金额输入组件（含半额/倍额/最大/最小） |
| `deduction-D7iSvAfl.js` | 扣费/结算（txId 创建与解除） |
| `i18n-DFXzKreo.js` | 国际化多语言（含中文/日文等） |
| `useStrategy-Ce5dUQCN.js` | 策略脚本执行引擎（条件判断、区块触发） |
| `Autopick-CklSPQmT.js` | "随机拾取"图标 SVG 组件 |
| `router-pEkzXrwB.js` | 路由工具（游戏详情页导航） |
| `turbo-dubwaGy7.js` | Turbo 模式（加速动画）控制 |

---

## 十、游戏整体架构总结

```
┌─────────────────────────────────────────────────────────────────┐
│                        Mines 游戏架构                            │
├──────────────────┬──────────────────────────────────────────────┤
│   前端渲染层      │  SolidJS 响应式组件树                         │
│                  │  5×5 棋盘 + 状态机驱动动画                     │
├──────────────────┼──────────────────────────────────────────────┤
│   业务逻辑层      │  Mines 游戏类（play/guess/cashout/join）       │
│                  │  PlayState 状态机（pending→playing→end）       │
│                  │  赔率实时计算（Decimal.js 高精度运算）           │
├──────────────────┼──────────────────────────────────────────────┤
│   通信层          │  Protobuf 二进制协议（BetValue/GameValue/Next） │
│                  │  WebSocket 长连接（实时推送游戏结果）            │
├──────────────────┼──────────────────────────────────────────────┤
│   公平性保障层    │  ServerSeed + ClientSeed + Nonce 哈希验证      │
│                  │  distributeId 每局唯一标识                      │
└──────────────────┴──────────────────────────────────────────────┘
```

> **核心博弈逻辑**：玩家在 25 格棋盘中逐步翻格，每翻出一颗宝石赔率递增，踩到地雷则输掉本金。地雷数越多，赔率增幅越大，风险也越高。玩家需在贪婪与安全之间做出抉择，随时可 Cashout 锁定收益。
