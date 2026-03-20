import { Container, Graphics } from "pixi.js";
import { BALL_CONFIG, PIN_CONFIG } from "./constants";
import { Pin } from "./Pin";

enum BallState {
  APPEAR = 0,
  RUNNING = 1,
  STOP = 2,
}

interface Constraint {
  min: number;
  max: number;
}

export class Ball extends Container {
  private sprite: Graphics;
  private state: BallState = BallState.APPEAR;
  private velocity = { x: 0, y: 0 };
  private appearing: number = 0;
  private collisionRadius: number = 0;
  private targetIndex: number = 0;
  private path: Constraint[] = [];
  private pathString: string = "";

  private pmsResolve: (() => void) | null = null;
  private table: any;
  
  // 音频回调
  public onPinCollision?: () => void; // 碰撞钉子时的音频回调
  public onBallLanded?: () => void; // 球体落地时的音频回调

  constructor() {
    super();

    this.sprite = new Graphics();
    this.drawSprite();

    this.on("removed", () => {
      this.pmsResolve && this.pmsResolve();
    });
  }

  private drawSprite() {
    this.sprite.clear();

    const ballRadius = BALL_CONFIG.size / 2.5;

    this.sprite.beginFill(0xabfd2b);
    this.sprite.drawCircle(0, 0, ballRadius);
    this.sprite.endFill();

    // this.sprite.beginFill(0xABFD2B, 1);
    // this.sprite.drawCircle(-1, -2, BALL_CONFIG.size / 3);
    // this.sprite.endFill();

    this.addChild(this.sprite);
  }

  init(table: any) {
    this.table = table;
    this.appearing = 0;
    this.x = this.y = 0;
    this.velocity.x = this.velocity.y = 0;

    const scale =
      (table.pinsDistance - PIN_CONFIG.size * table.pinScale) /
      1.3 /
      BALL_CONFIG.size;
    this.collisionRadius =
      PIN_CONFIG.size * table.pinScale * 0.5 + BALL_CONFIG.size * scale * 0.5;

    this.sprite.scale.set(scale);
  }

  async run(pathArray: number[]): Promise<void> {
    return new Promise((resolve) => {
      this.pmsResolve = resolve;
      this.pathString = pathArray.join("");

      // 计算路径约束
      let column = 1;
      const pinSize = PIN_CONFIG.size / 5;

      this.path = pathArray.map((direction, index) => {
        const line = this.table.lines[index];
        let minPin: number, maxPin: number;

        if (direction > 0) {
          minPin = column;
          maxPin = column + 1;
        } else {
          minPin = column - 1;
          maxPin = column;
        }

        const constraint: Constraint = {
          min: line.children[minPin].x + pinSize,
          max: line.children[maxPin].x - pinSize,
        };

        column += direction;
        return constraint;
      });

      this.targetIndex = pathArray.reduce((sum, val) => sum + val, 0);
      this.state = BallState.RUNNING;
    });
  }

  stop() {
    this.state = BallState.STOP;
    this.pmsResolve && this.pmsResolve();

    this.table.targets[this.targetIndex].hit();
    
    // 触发球体落地音频回调
    this.onBallLanded?.();

    // 发射事件，包含路径和落点信息
    this.emit("ballSettled", {
      path: this.pathString,
      position: this.targetIndex,
      payout: this.table.targets[this.targetIndex].payout,
    });

    this.removeFromParent();
  }

  update() {
    // 出现动画
    if (this.appearing < 1) {
      this.appearing += 0.05;
      if (this.appearing > 1) this.appearing = 1;

      this.alpha = this.appearing;
      this.scale.set(0.5 + 0.5 * this.appearing);
    }
    // 下落
    else if (this.state === BallState.RUNNING) {
      this.falling();
    }

    // 检查是否到达底部
    if (this.y > this.table.targets[0].y) {
      this.stop();
    }
  }

  private falling() {
    this.updatePosition();
    this.correctPosition();
    this.pinCollisions();
  }

  private updatePosition() {
    this.x += 0.01;
    this.y += this.velocity.y;
  }

  private pinCollisions() {
    const gravity = 5;

    for (let i = 0; i < this.table.lines.length; i++) {
      const line = this.table.lines[i];
      const dy = line.y - this.y;

      if (Math.abs(dy) < this.collisionRadius) {
        for (let j = 0; j < line.children.length; j++) {
          const pin: Pin = line.children[j] as Pin;
          const dx = pin.x - this.x;

          if (Math.abs(dx) < this.collisionRadius) {
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < this.collisionRadius) {
              const angle = Math.atan2(dy, dx);
              const velocityAngle = Math.atan2(
                this.velocity.y,
                this.velocity.x
              );

              let speed = Math.sqrt(
                this.velocity.x * this.velocity.x +
                  this.velocity.y * this.velocity.y
              );

              const penetration = this.collisionRadius - distance;
              if (penetration > 0) {
                speed -= Math.min(1, penetration);
                pin.pin();
                
                // 触发碰撞音频回调
                this.onPinCollision?.();
              }

              const energyLoss =
                1 -
                Math.max(
                  0,
                  Math.abs(Math.cos(angle - velocityAngle)) *
                    BALL_CONFIG.consume
                );
              const newSpeed = speed * energyLoss;

              const nx = Math.cos(angle);
              const ny = Math.sin(angle);

              this.velocity.x = -nx * newSpeed;
              this.velocity.y = -ny * newSpeed + gravity;

              this.x = pin.x - nx * this.collisionRadius;
              this.y = line.y - ny * this.collisionRadius;

              if (line.y > this.y) {
                this.velocity.y += nx * nx;
                this.velocity.x -= ny * nx;
                return;
              }
            } else {
              this.velocity.y += BALL_CONFIG.speed;
            }
          }
        }
      }
    }

    this.velocity.y += BALL_CONFIG.speed * this.table.speedScale;
  }

  private correctPosition() {
    let constraint: Constraint | null = null;

    for (let i = 0; i < this.table.lines.length; i++) {
      if (this.table.lines[i].y > this.y) {
        constraint = this.path[i];
        break;
      }
    }

    if (!constraint) {
      constraint = this.path[this.path.length - 1];
    }

    if (constraint) {
      if (this.x < constraint.min) {
        this.velocity.x = 0;
        this.x = constraint.min;
      } else if (this.x > constraint.max) {
        this.velocity.x = 0;
        this.x = constraint.max;
      }
    }
  }
}
