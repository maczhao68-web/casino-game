/**
 * Canvas 绘制工具函数
 */

// ===== 类型定义 =====

export interface DrawConfig {
  showGrid?: boolean;
  showAxis?: boolean;
  showAxisTicks?: boolean;
}

export interface Margins {
  left: number;
  bottom: number;
  top: number;
  right: number;
}

export interface GameState {
  gameState: 'WAITING' | 'IN_PROGRESS' | 'CRASHED';
  currentMultiplier: number;
  elapsed: number;
}

export interface AxisConfig {
  axisLineY: number;
  axisLineX: number;
  axisLineEndX: number;
  axisMarginTop: number;
  axisMarginBottom: number;
  axisMarginLeft: number;
  axisMarginRight: number;
}

export interface RocketPosition {
  x: number;
  y: number;
}

export interface CurvePoints {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  controlX: number;
  controlY: number;
}

// ===== 绘制函数 =====

/**
 * 绘制网格线
 */
export function drawGrid(
  ctx: CanvasRenderingContext2D,
  drawWidth: number,
  drawHeight: number
): void {
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const y = drawHeight * (i / 10);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(drawWidth, y);
    ctx.stroke();

    const x = drawWidth * (i / 10);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, drawHeight);
    ctx.stroke();
  }
}

/**
 * 绘制坐标轴线
 */
export function drawAxisLines(
  ctx: CanvasRenderingContext2D,
  axisConfig: AxisConfig
): void {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 2;

  // Y轴线（左侧垂直线，从顶部margin开始）
  ctx.beginPath();
  ctx.moveTo(axisConfig.axisLineX, axisConfig.axisMarginTop);
  ctx.lineTo(axisConfig.axisLineX, axisConfig.axisLineY);
  ctx.stroke();

  // X轴线（底部水平线，右侧预留空间）
  ctx.beginPath();
  ctx.moveTo(axisConfig.axisLineX, axisConfig.axisLineY);
  ctx.lineTo(axisConfig.axisLineEndX, axisConfig.axisLineY);
  ctx.stroke();

  ctx.lineWidth = 1;
}

/**
 * 绘制坐标轴刻度
 */
export function drawAxisTicks(
  ctx: CanvasRenderingContext2D,
  axisConfig: AxisConfig,
  gameState: GameState,
  drawWidth: number
): void {
  ctx.fillStyle = 'rgba(255, 152, 0, 0.8)';
  ctx.font = '11px monospace';

  // Y轴刻度基础设置
  const baseY = axisConfig.axisLineY;
  const topY = axisConfig.axisMarginTop;
  const availableHeight = baseY - topY;

  // 根据游戏状态决定刻度范围
  let yAxisMax: number, heightSpeed: number, numTicks: number, yStep: number;
  let xAxisMax: number, widthSpeed: number, numTimeTicks: number, xStep: number;

  if (
    (gameState.gameState === 'IN_PROGRESS' || gameState.gameState === 'CRASHED') &&
    gameState.currentMultiplier > 1
  ) {
    // 游戏进行中：动态刻度
    const K = 0.00006;
    const estimatedElapsed =
      Math.log(Math.max(gameState.currentMultiplier, 1.01)) / K;

    const targetYRatio = 0.9;
    yAxisMax = Math.max(gameState.currentMultiplier / targetYRatio, 2);
    heightSpeed = availableHeight / (yAxisMax - 1);

    const multiplierRange = yAxisMax - 1;
    numTicks = Math.min(8, Math.max(4, Math.ceil(multiplierRange / 0.5)));
    yStep = (yAxisMax - 1) / numTicks;

    // X轴刻度
    const targetXRatio_axis = 0.97;
    xAxisMax = Math.max(estimatedElapsed / targetXRatio_axis, 10);
    const availableWidth = axisConfig.axisLineEndX - axisConfig.axisLineX;
    widthSpeed = (availableWidth * 0.98) / xAxisMax;

    const timeRange = xAxisMax;
    numTimeTicks = Math.min(6, Math.max(5, Math.ceil(timeRange / 100)));
    xStep = xAxisMax / numTimeTicks;
  } else {
    // 等待状态：显示初始刻度
    yAxisMax = 3;
    heightSpeed = availableHeight / (yAxisMax - 1);
    numTicks = 4;
    yStep = (yAxisMax - 1) / numTicks;

    // X轴初始刻度
    xAxisMax = 10000;
    const availableWidth = axisConfig.axisLineEndX - axisConfig.axisLineX;
    widthSpeed = (availableWidth * 0.98) / xAxisMax;
    numTimeTicks = 5;
    xStep = xAxisMax / numTimeTicks;
  }

  // 绘制Y轴刻度
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let i = 1; i <= numTicks; i++) {
    const multiplier = 1 + yStep * i;
    const y = baseY - (multiplier - 1) * heightSpeed;
    ctx.fillText(`${multiplier.toFixed(1)}×`, axisConfig.axisLineX - 8, y);
  }

  // 绘制X轴刻度
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  for (let i = 1; i <= numTimeTicks; i++) {
    const time = xStep * i;
    const x = axisConfig.axisLineX + widthSpeed * time;
    const timeInSeconds = (time / 1000).toFixed(1);
    ctx.fillText(`${timeInSeconds}s`, x, axisConfig.axisLineY + 8);
  }
}

/**
 * 绘制抛物线曲线
 */
export function drawCurve(
  ctx: CanvasRenderingContext2D,
  curvePoints: CurvePoints,
  gameState: 'WAITING' | 'IN_PROGRESS' | 'CRASHED'
): void {
  ctx.beginPath();

  // 创建渐变
  const gradient = ctx.createLinearGradient(
    curvePoints.startX,
    curvePoints.startY,
    curvePoints.endX,
    curvePoints.endY
  );
  
  if (gameState === 'CRASHED') {
    // 爆炸：#FF3E3E 5% -> #FF3E3E
    gradient.addColorStop(0, 'rgba(255, 62, 62, 0.05)');
    gradient.addColorStop(1, '#FF3E3E');
  } else {
    // 进行中：#ABFD2B 5% -> #ABFD2B
    gradient.addColorStop(0, 'rgba(171, 253, 43, 0.05)');
    gradient.addColorStop(1, '#ABFD2B');
  }

  ctx.strokeStyle = gradient;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.moveTo(curvePoints.startX, curvePoints.startY);

  // 使用二次贝塞尔曲线
  ctx.quadraticCurveTo(
    curvePoints.controlX,
    curvePoints.controlY,
    curvePoints.endX,
    curvePoints.endY
  );

  ctx.stroke();
  ctx.shadowBlur = 0;
}

/**
 * 绘制渐变填充区域
 */
export function drawFillArea(
  ctx: CanvasRenderingContext2D,
  curvePoints: CurvePoints,
  axisLineY: number,
  gameState: 'WAITING' | 'IN_PROGRESS' | 'CRASHED'
): void {
  ctx.beginPath();
  ctx.moveTo(curvePoints.startX, curvePoints.startY);

  // 沿着曲线路径
  ctx.quadraticCurveTo(
    curvePoints.controlX,
    curvePoints.controlY,
    curvePoints.endX,
    curvePoints.endY
  );

  // 从终点向下延伸到X轴线
  ctx.lineTo(curvePoints.endX, axisLineY);

  // 沿X轴线回到起点
  ctx.lineTo(curvePoints.startX, axisLineY);
  ctx.lineTo(curvePoints.startX, curvePoints.startY);

  // 创建垂直渐变（从曲线到轴线）
  const fillGradient = ctx.createLinearGradient(0, curvePoints.endY, 0, axisLineY);
  
  if (gameState === 'CRASHED') {
    // 爆炸：#FF3E3E 渐变填充
    fillGradient.addColorStop(0, 'rgba(255, 62, 62, 0.3)');
    fillGradient.addColorStop(0.5, 'rgba(255, 62, 62, 0.15)');
    fillGradient.addColorStop(1, 'rgba(255, 62, 62, 0.05)');
  } else {
    // 进行中：#ABFD2B 渐变填充
    fillGradient.addColorStop(0, 'rgba(171, 253, 43, 0.4)');
    fillGradient.addColorStop(0.5, 'rgba(171, 253, 43, 0.2)');
    fillGradient.addColorStop(1, 'rgba(171, 253, 43, 0.05)');
  }

  ctx.fillStyle = fillGradient;
  ctx.fill();
}

/**
 * 计算火箭角度（基于曲线切线）
 */
export function calculateRocketAngle(curvePoints: CurvePoints): number {
  const derivativeX = 2 * (curvePoints.endX - curvePoints.controlX);
  const derivativeY = 2 * (curvePoints.endY - curvePoints.controlY);
  const angleInRadians = Math.atan2(derivativeY, derivativeX) + 0.3;
  return angleInRadians;
}

/**
 * 绘制火箭
 */
export function drawRocket(
  ctx: CanvasRenderingContext2D,
  rocketImg: HTMLImageElement,
  position: RocketPosition,
  angle: number,
  gameState: 'WAITING' | 'IN_PROGRESS' | 'CRASHED'
): void {
  ctx.save();
  ctx.translate(position.x, position.y);
  ctx.rotate(angle);

  const rocketWidth = 100;
  const rocketHeight = 100;

  if (rocketImg.complete) {
    ctx.drawImage(
      rocketImg,
      -rocketWidth / 2,
      -rocketHeight / 2,
      rocketWidth,
      rocketHeight
    );
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}

/**
 * 计算动态坐标轴范围
 */
export function calculateAxisRange(
  gameState: GameState,
  axisConfig: AxisConfig,
  drawWidth: number
): {
  yAxisMax: number;
  heightSpeed: number;
  xAxisMax: number;
  widthSpeed: number;
} {
  const baseY = axisConfig.axisLineY;
  const topY = axisConfig.axisMarginTop;
  const availableHeight = baseY - topY;

  // 动态Y轴范围
  const targetYRatio = 0.9;
  const maxVisibleMultiplier = gameState.currentMultiplier / targetYRatio;
  const yAxisMax = Math.max(maxVisibleMultiplier, 2);

  // 动态X轴范围
  const targetXRatio = 0.97;
  const maxVisibleTime = gameState.elapsed / targetXRatio;
  const xAxisMax = Math.max(maxVisibleTime, 10);

  const heightSpeed = availableHeight / (yAxisMax - 1);
  const availableWidth = axisConfig.axisLineEndX - axisConfig.axisLineX;
  const widthSpeed = (availableWidth * 0.98) / xAxisMax;

  return {
    yAxisMax,
    heightSpeed,
    xAxisMax,
    widthSpeed,
  };
}

/**
 * 计算曲线控制点
 */
export function calculateCurvePoints(
  rocketPos: RocketPosition,
  axisConfig: AxisConfig
): CurvePoints {
  const startX = axisConfig.axisLineX;
  const startY = axisConfig.axisLineY;
  const endX = rocketPos.x;
  const endY = rocketPos.y;
  const controlX = (startX + endX) * 0.5;
  const controlY = startY + (endY - startY) * 0.2;

  return {
    startX,
    startY,
    endX,
    endY,
    controlX,
    controlY,
  };
}

/**
 * 计算火箭目标位置
 */
export function calculateRocketTarget(
  elapsed: number,
  currentMultiplier: number,
  axisConfig: AxisConfig,
  heightSpeed: number,
  widthSpeed: number
): RocketPosition {
  const targetX = axisConfig.axisLineX + widthSpeed * elapsed;
  const targetY = axisConfig.axisLineY - (currentMultiplier - 1) * heightSpeed;

  return {
    x: targetX,
    y: targetY,
  };
}

/**
 * 平滑更新火箭位置
 */
export function smoothUpdateRocketPosition(
  currentPos: RocketPosition,
  targetPos: RocketPosition
): RocketPosition {
  const speedX = (targetPos.x - currentPos.x) / 50;
  const speedY = (targetPos.y - currentPos.y) / 50;

  return {
    x: speedX > 0 ? currentPos.x + speedX : currentPos.x,
    y: currentPos.y + speedY,
  };
}
