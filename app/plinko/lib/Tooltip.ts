import { Container, Graphics, Text, TextStyle } from "pixi.js";

export class Tooltip extends Container {
  private background: Graphics;
  private probabilityText: Text;
  private payoutText: Text;
  private arrow: Graphics;

  constructor() {
    super();

    this.visible = false;

    // 创建背景
    this.background = new Graphics();
    this.addChild(this.background);

    // 创建箭头
    this.arrow = new Graphics();
    this.addChild(this.arrow);

    // 创建文本样式
    const valueStyle = new TextStyle({
      fontSize: 12,
      fill: 0xffffff,
    });

    // 概率值（主要显示）
    this.probabilityText = new Text("0.00%", valueStyle);
    this.addChild(this.probabilityText);

    // 赔付值（保留但默认隐藏）
    this.payoutText = new Text("0x", valueStyle);
    this.payoutText.visible = false;
    this.addChild(this.payoutText);
  }

  show(
    x: number,
    y: number,
    probability: number,
    payout: number,
    zoom: number = 1
  ) {
    this.visible = true;

    // 更新文本
    this.probabilityText.text = `${(probability * 100).toFixed(2)}%`;
    this.payoutText.text = `${payout}x`;

    // 应用缩放
    this.scale.set(zoom);

    // 重绘背景（箭头向上）
    const tooltipWidth = this.drawBackground();
    this.drawArrowUp(tooltipWidth);

    // 设置概率文本位置（居中显示，向下偏移箭头高度）
    const arrowHeight = 6;
    this.probabilityText.x = tooltipWidth / 2;
    this.probabilityText.y = arrowHeight + 10;
    this.probabilityText.anchor.set(0.5);

    this.x = x - (tooltipWidth * zoom) / 2;
    this.y = y + 20;
  }

  hide() {
    this.visible = false;
  }

  private drawBackground(): number {
    const padding = 10;
    const textWidth = 35;
    const width = padding * 2 + textWidth;
    const height = 20;
    const radius = 4;
    const arrowHeight = 6;

    this.background.clear();

    // 绘制黑色半透明背景（向下偏移箭头高度）
    this.background.beginFill(0x000000, 0.85);
    this.background.drawRoundedRect(0, arrowHeight, width, height, radius);
    this.background.endFill();

    return width;
  }

  private drawArrowUp(tooltipWidth: number) {
    const arrowSize = 6;
    const centerX = tooltipWidth / 2;

    this.arrow.clear();
    this.arrow.beginFill(0x000000, 0.85);

    // 绘制向上的三角形箭头
    this.arrow.moveTo(centerX - arrowSize, arrowSize);
    this.arrow.lineTo(centerX, 0);
    this.arrow.lineTo(centerX + arrowSize, arrowSize);
    this.arrow.lineTo(centerX - arrowSize, arrowSize);
    this.arrow.endFill();
  }
}
