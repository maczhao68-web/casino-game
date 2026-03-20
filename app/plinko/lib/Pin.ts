import { Container, Graphics } from "pixi.js";
import { PIN_CONFIG } from "./constants";

export class Pin extends Container {
  private sprite: Graphics;
  private activeSprite: Graphics;
  private pinTime: number = 0;
  private isSpecialPin: boolean = false;
  private readonly normalColor = 0xa2a2a2; // 正常灰色
  private readonly activeColor = 0xabfd2b; // 碰撞时的亮绿色

  constructor(x: number, y: number, scale: number, multiplier: number = 0) {
    super();

    this.x = x;
    this.y = y;
    this.scale.set(scale);
    this.isSpecialPin = multiplier > 0;

    this.sprite = new Graphics();
    this.activeSprite = new Graphics();

    this.drawSprite();
    this.drawActive();
  }

  private drawSprite(color?: number) {
    const pinColor =
      color !== undefined
        ? color
        : this.isSpecialPin
        ? 0xffd700
        : this.normalColor;

    this.sprite.clear();

    // 主圆形
    this.sprite.beginFill(pinColor, 1);
    this.sprite.drawCircle(0, 0, PIN_CONFIG.size / 2);
    this.sprite.endFill();

    // 模拟 SVG 的内阴影效果 (feOffset dx="-2" dy="-4")
    // this.sprite.beginFill(0xa2a2a2, 0.25);
    // this.sprite.drawCircle(-1, -2, PIN_CONFIG.size / 2.5);
    // this.sprite.endFill();

    // 添加高光效果
    // this.sprite.beginFill(0xffffff, 0.2);
    // this.sprite.drawCircle(-1.5, -1.5, PIN_CONFIG.size / 4);
    // this.sprite.endFill();

    // 首次调用时添加到容器
    if (!this.children.includes(this.sprite)) {
      this.addChild(this.sprite);
    }
  }

  private drawActive() {
    this.activeSprite.clear();
    this.activeSprite.beginFill(0xabfd2b, 1);
    this.activeSprite.drawCircle(0, 0, PIN_CONFIG.size * 1.2);
    this.activeSprite.endFill();
    this.activeSprite.visible = false;

    this.addChildAt(this.activeSprite, 0);
  }

  update() {
    if (this.pinTime <= 0) return;

    let newTime = this.pinTime - 0.0166;

    if (newTime <= 0) {
      newTime = 0;
      this.drawSprite(this.normalColor);
      this.activeSprite.visible = false;
    } else {
      const progress = 1 - newTime / 0.3;
      this.activeSprite.visible = true;
      this.activeSprite.scale.set(0.5 + 0.8 * progress);
      this.activeSprite.alpha = (1 - progress) * 0.6;
    }

    this.pinTime = newTime;
  }

  pin() {
    this.pinTime = 0.3;
    this.drawSprite(this.activeColor);

    // 立即显示扩散效果的初始状态（碰撞瞬间 progress = 0）
    this.activeSprite.visible = true;
    this.activeSprite.scale.set(0.5);
    this.activeSprite.alpha = 0.6;
  }
}
