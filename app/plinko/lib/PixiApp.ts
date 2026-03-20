import { Application, Container, Ticker } from "pixi.js";

export interface PixiAppConfig {
  width?: number;
  height?: number;
  fps?: number;
  backgroundColor?: number;
  resolution?: number;
  autoDensity?: boolean;
  antialias?: boolean;
}

export class PixiApp {
  public app: Application;
  public stage: Container;
  public ticker: Ticker;
  private destroyed: boolean = false;
  public initialized: boolean = false;

  constructor(config: PixiAppConfig = {}) {
    const {
      width = 600,
      height = 400,
      fps = 60,
      backgroundColor = 0x1a1f24,
      resolution = typeof window !== "undefined"
        ? window.devicePixelRatio || 2
        : 2,
      autoDensity = true,
      antialias = true,
    } = config;

    // 创建 PIXI Application（PixiJS 7.x 直接传入配置）
    this.app = new Application({
      width,
      height,
      backgroundColor,
      resolution: Math.min(resolution, 2),
      autoDensity,
      antialias,
      powerPreference: "high-performance",
    });

    this.stage = this.app.stage;
    this.ticker = this.app.ticker;
    this.ticker.maxFPS = fps;
    this.initialized = true;
  }

  get view(): HTMLCanvasElement {
    return this.app.view as HTMLCanvasElement;
  }

  get screen() {
    return this.app.screen;
  }

  get width(): number {
    return this.app.screen.width;
  }

  get height(): number {
    return this.app.screen.height;
  }

  resize(width: number, height: number) {
    this.app.renderer.resize(width, height);
  }

  render() {
    if (!this.destroyed && this.initialized) {
      this.app.renderer.render(this.stage);
    }
  }

  destroy() {
    if (this.destroyed) return;

    this.destroyed = true;
    this.ticker.stop();
    this.stage.destroy({ children: true });
    this.app.destroy(true);
  }
}
