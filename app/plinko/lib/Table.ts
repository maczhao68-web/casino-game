import { Container } from 'pixi.js';
import { Pin } from './Pin';
import { Ball } from './Ball';
import { Target } from './Target';
import { Tooltip } from './Tooltip';
import { calculateProbability, getColorForPayout } from './constants';
import { PixiApp } from './PixiApp';

export class Table extends Container {
  public ballsContainer: Container;
  public pinsContainer: Container;
  public lines: Container[] = [];
  public targets: Target[] = [];
  public balls: Ball[] = [];
  
  public pinsDistance: number = 1.2;
  public pinScale: number = 1;
  public speedScale: number = 1;
  public tooltip: Tooltip;
  private app: PixiApp;
  private rows: number;
  private payouts: number[];
  
  static width = 696;
  static height = 624;

  constructor(app: PixiApp, rows: number, payouts: number[]) {
    super();
    
    this.app = app;
    this.rows = rows;
    this.payouts = payouts;
    
    this.ballsContainer = new Container();
    this.pinsContainer = new Container();
    this.tooltip = new Tooltip();
    
    this.initializeContainers();
    this.adjustDimensions();
    this.drawPinsContainer();
  }

  private initializeContainers() {
    this.addChild(this.pinsContainer);
    this.addChild(this.ballsContainer);
    this.addChild(this.tooltip); // 添加到最上层
  }

  private adjustDimensions() {
    // 使用整数坐标以保持清晰度
    this.x = Math.round(this.app.width / 2);
    const scaleX = this.app.width / Table.width;
    const scaleY = this.app.height / Table.height;
    const finalScale = Math.min(scaleX, scaleY) * 0.9;
    this.scale.set(finalScale);
  }

  private drawPinsContainer() {
    // 清空现有内容
    this.lines = [];
    this.pinsContainer.removeChildren();
    
    // 计算钉子间距
    this.pinsDistance = Table.width / (this.rows + 1);
    
    // 计算钉子缩放
    this.pinScale = Math.max(0.2, Math.min(1, this.pinsDistance * 0.015));
    
    // 计算行间距
    const rowSpacing = (Table.height - this.pinsDistance) / (this.rows + 1);
    
    // 绘制每一行钉子
    for (let row = 0; row < this.rows; row++) {
      const line = new Container();
      line.y = this.pinsDistance + row * rowSpacing;
      
      const startX = -Math.round((row + 2) * this.pinsDistance / 2);
      
      // 每行的钉子数量 = row + 3
      for (let col = 0, count = row + 3; col < count; col++) {
        const pin = new Pin(
          startX + this.pinsDistance * col,
          0,
          this.pinScale,
          0
        );
        
        line.addChild(pin);
      }
      
      this.lines.push(line);
      this.pinsContainer.addChild(line);
    }
    
    this.drawTargets(rowSpacing);
  }

  private drawTargets(rowSpacing: number) {
    // 清空现有目标
    this.targets = [];
    
    const targetY = this.pinsDistance + this.rows * rowSpacing - 10;
    const slots = this.rows + 1;
    
    for (let i = 0; i < slots; i++) {
      const payout = this.payouts[i];
      const probability = calculateProbability(this.rows, i);
      
      // 根据赔付倍数获取颜色
      const color = getColorForPayout(payout);
      
      const targetBaseWidth = 38; // SVG 原始宽度
      const zoom = (this.pinsDistance * 0.9) / targetBaseWidth;
      
      const target = new Target(payout, probability, zoom, color);
      
      const startX = -(slots - 1) * this.pinsDistance / 2;
      target.x = startX + i * this.pinsDistance;
      target.y = targetY;
      
      // 设置悬浮事件
      target.onHover = (hoveredTarget: Target) => {
        this.showTooltip(hoveredTarget);
      };
      
      target.onHoverEnd = () => {
        this.hideTooltip();
      };
      
      this.targets.push(target);
      this.pinsContainer.addChild(target);
    }
  }

  private showTooltip(target: Target) {
    const tooltipBaseWidth = 55;
    const zoom = (this.pinsDistance * 0.9) / tooltipBaseWidth;
    
    this.tooltip.show(
      target.x,
      target.y,
      target.chance,
      target.payout,
      zoom
    );
  }

  private hideTooltip() {
    this.tooltip.hide();
  }

  addBall(
    options?: {
      path?: number[]; // 可选：预设的掉落路径
      onSettled?: (result: { path: string; position: number; payout: number }) => void;
      onPinCollision?: () => void; // 音频回调：碰撞钉子时
      onBallLanded?: () => void; // 音频回调：球体落地时
    }
  ): Ball {
    const ball = new Ball();
    ball.init(this);
    
    // 设置初始位置
    ball.x = 0;
    ball.y = this.pinsDistance / 2;
    
    // 设置音频回调
    if (options?.onPinCollision) {
      ball.onPinCollision = options.onPinCollision;
    }
    if (options?.onBallLanded) {
      ball.onBallLanded = options.onBallLanded;
    }
    
    // 监听球体落定事件
    if (options?.onSettled) {
      ball.on('ballSettled', options.onSettled);
    }
    
    this.balls.push(ball);
    this.ballsContainer.addChild(ball);
    
    // 如果提供了预设路径，使用它；否则生成随机路径
    if (options?.path) {
      ball.run(options.path);
    }
    
    return ball;
  }

  removeBall(ball: Ball) {
    const index = this.balls.indexOf(ball);
    if (index > -1) {
      this.balls.splice(index, 1);
    }
    ball.removeFromParent();
  }

  update() {
    // 更新所有球体
    this.balls.forEach(ball => ball.update());
    
    // 更新所有目标
    this.targets.forEach(target => target.update());
    
    // 更新所有钉子
    this.lines.forEach(line => {
      line.children.forEach(pin => {
        if (pin instanceof Pin) {
          pin.update();
        }
      });
    });
  }

  reset(rows: number, payouts: number[]) {
    this.rows = rows;
    this.payouts = payouts;
    
    // 清空所有球体
    this.balls.forEach(ball => ball.removeFromParent());
    this.balls = [];
    
    // 重新绘制钉子和目标
    this.drawPinsContainer();
  }

  destroy() {
    this.balls.forEach(ball => ball.removeFromParent());
    this.balls = [];
    this.lines = [];
    this.targets = [];
    
    super.destroy({ children: true });
  }
}
