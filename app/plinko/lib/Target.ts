import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { TARGET_CONFIG } from './constants';

export class Target extends Container {
  private sprite: Graphics;
  private text: Text | null = null;
  private hitTime: number = 0;
  private containerInner: Container;
  
  public payout: number;
  public chance: number;
  public zoom: number;
  public onHover: ((target: Target) => void) | null = null;
  public onHoverEnd: (() => void) | null = null;

  constructor(payout: number, chance: number, zoom: number, color: number) {
    super();
    
    this.payout = payout;
    this.chance = chance;
    this.zoom = zoom;
    
    this.containerInner = new Container();
    this.addChild(this.containerInner);
    
    this.sprite = new Graphics();
    this.interactive = true;
    this.cursor = 'pointer';
    
    this.drawSprite(color);
    this.drawText();
    this.setupInteraction();
  }

  private setupInteraction() {
    this.on('pointerover', () => {
      this.onHover?.(this);
    });

    this.on('pointerout', () => {
      this.onHoverEnd?.();
    });
  }

  private drawSprite(color: number) {
    // SVG 原始尺寸
    const svgWidth = 38;
    const svgHeight = 21.5498;
    
    const width = svgWidth * this.zoom;
    const height = svgHeight * this.zoom;
    const scale = this.zoom;
    
    this.sprite.clear();
    this.sprite.beginFill(color);
    
    // 基于 SVG 路径精确绘制
    // 路径: M0 3.00026C0 1.17758 1.61198 -0.223953 3.41697 0.0293789L17.3321 1.98239C18.4386 2.13768 19.5614 2.13768 20.6679 1.98239L34.583 0.0293789C36.388 -0.223953 38 1.17758 38 3.00026V18.5498C38 20.2067 36.6569 21.5498 35 21.5498H3C1.34315 21.5498 0 20.2067 0 18.5498V3.00026Z
    
    const x0 = -width / 2;
    const y0 = -height / 2;
    
    // 从左上开始 (0, 3.00026)
    this.sprite.moveTo(x0, y0 + 3.00026 * scale);
    
    // 左上角的贝塞尔曲线到顶部凸起起点
    this.sprite.bezierCurveTo(
      x0, y0 + 1.17758 * scale,
      x0 + 1.61198 * scale, y0 - 0.223953 * scale,
      x0 + 3.41697 * scale, y0 + 0.0293789 * scale
    );
    
    // 顶部凸起左侧
    this.sprite.lineTo(x0 + 17.3321 * scale, y0 + 1.98239 * scale);
    
    // 顶部中心（这里使用平滑曲线模拟 C 指令）
    this.sprite.bezierCurveTo(
      x0 + 18.4386 * scale, y0 + 2.13768 * scale,
      x0 + 19.5614 * scale, y0 + 2.13768 * scale,
      x0 + 20.6679 * scale, y0 + 1.98239 * scale
    );
    
    // 顶部凸起右侧
    this.sprite.lineTo(x0 + 34.583 * scale, y0 + 0.0293789 * scale);
    
    // 右上角的贝塞尔曲线
    this.sprite.bezierCurveTo(
      x0 + 36.388 * scale, y0 - 0.223953 * scale,
      x0 + 38 * scale, y0 + 1.17758 * scale,
      x0 + 38 * scale, y0 + 3.00026 * scale
    );
    
    // 右边直线
    this.sprite.lineTo(x0 + 38 * scale, y0 + 18.5498 * scale);
    
    // 右下角圆角
    this.sprite.bezierCurveTo(
      x0 + 38 * scale, y0 + 20.2067 * scale,
      x0 + 36.6569 * scale, y0 + 21.5498 * scale,
      x0 + 35 * scale, y0 + 21.5498 * scale
    );
    
    // 底部直线
    this.sprite.lineTo(x0 + 3 * scale, y0 + 21.5498 * scale);
    
    // 左下角圆角
    this.sprite.bezierCurveTo(
      x0 + 1.34315 * scale, y0 + 21.5498 * scale,
      x0, y0 + 20.2067 * scale,
      x0, y0 + 18.5498 * scale
    );
    
    // 左边直线回到起点
    this.sprite.lineTo(x0, y0 + 3.00026 * scale);
    
    this.sprite.endFill();
    
    // 添加内阴影效果（dy="-2"，在顶部）
    this.sprite.beginFill(0x000000, 0.25);
    this.sprite.drawRect(
      x0 + 1 * scale,
      y0 + height - 3 * scale,
      width - 2 * scale,
      2 * scale
    );
    this.sprite.endFill();
    
    this.containerInner.addChild(this.sprite);
  }

  private drawText() {
    if (this.payout === 0) {
      this.drawFail();
      return;
    }
    
    // 格式化赔付数字
    const isDecimal = this.payout < 10;
    this.payout = isDecimal
      ? Math.floor(this.payout * 100) / 100
      : Math.floor(this.payout * 10) / 10;
    
    let displayText: string;
    if (this.payout < 10) {
      displayText = isDecimal 
        ? this.payout.toString() 
        : this.payout.toFixed(1);
    } else if (this.payout > 100) {
      displayText = this.payout >= 1000
        ? Math.trunc(this.payout).toString()
        : Math.trunc(this.payout).toString();
    } else {
      displayText = `${this.payout}`;
    }
    
    // 清理尾部零
    displayText = displayText
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '');
    
    const textStyle = new TextStyle({
      fontSize: 12 * this.zoom,
      fill: 0x000000,
    });
    
    this.text = new Text(displayText + 'x', textStyle);
    this.text.anchor.set(0.5);
    this.text.y = 0;
    
    this.containerInner.addChild(this.text);
  }

  private drawFail() {
    const textStyle = new TextStyle({
      fontSize: 16 * this.zoom,
      fill: 0x000000,
      fontWeight: '800',
      fontFamily: 'Arial'
    });
    
    this.text = new Text('💀', textStyle);
    this.text.anchor.set(0.5);
    this.text.y = 1;
    
    this.containerInner.addChild(this.text);
  }

  update() {
    if (this.hitTime <= 0) return;
    
    this.hitTime -= 0.0166;
    if (this.hitTime < 0) {
      this.hitTime = 0;
    }
    
    const progress = 1 - this.hitTime / 0.2;
    this.containerInner.y = progress < 0.65 
      ? 30 * progress 
      : 30 * (1 - progress);
  }

  hit() {
    this.hitTime = 0.2;
  }
}
