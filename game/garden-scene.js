/* garden-scene.js — 把花园画到画布上：窗景、篱笆、九块苗床、
 * 园丁小人、选中框、水分肥力条。命中哪块苗床也归这里算。 */

'use strict';

/** 画布内尺寸：与 index.html 里 canvas 的宽高一致。 */
const SCENE_W = 780;
const SCENE_H = 640;

/** 九块苗床在画布上的位置：三行三列。 */
const BED_RECTS = [];
for (let r = 0; r < 3; r++) {
  for (let c = 0; c < 3; c++) {
    BED_RECTS.push({
      x: 150 + c * 205,
      y: 150 + r * 135,
      w: 185,
      h: 112,
    });
  }
}
/** 园丁站的位置：左下角，挨着苗床（放大后往左下挪，免得挡住苗床）。 */
const GARDENER_POS = { x: 64, y: 566 };

/** 画整幅花园：天空、窗框、篱笆、苗床、作物、园丁。 */
function drawGardenScene(ctx, state, selectedBed, animTime, wateringBed) {
  const season = currentSeason(state);
  drawGardenSky(ctx, season);
  drawGardenFence(ctx, season);
  for (let i = 0; i < BED_COUNT; i++) {
    drawGardenBed(ctx, state, i, selectedBed === i, animTime, wateringBed === i);
  }
  drawGardener(ctx, GARDENER_POS.x, GARDENER_POS.y, 1.15, state.tool);
  if (wateringBed !== null && wateringBed !== undefined) {
    const rect = BED_RECTS[wateringBed];
    drawWaterDrops(ctx, rect.x + rect.w - 30, rect.y + 18, animTime);
  }
  drawWeatherIcon(ctx, state.weather, SCENE_W - 46, 44, 1);
}

/** 天空：按季节换渐变色，窗户框住整幅画。 */
function drawGardenSky(ctx, season) {
  const sky = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(1, season.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  // 远山
  ctx.fillStyle = 'rgba(120,170,120,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(180, 90, 380, 140);
  ctx.quadraticCurveTo(560, 180, SCENE_W, 120);
  ctx.lineTo(SCENE_W, 170);
  ctx.lineTo(0, 170);
  ctx.closePath();
  ctx.fill();
  // 草地
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 130, SCENE_W, SCENE_H - 130);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 24; i++) {
    const gx = (i * 137) % SCENE_W;
    const gy = 170 + ((i * 89) % 430);
    ctx.beginPath();
    ctx.ellipse(gx, gy, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // 窗框：四条木框 + 窗台，点明“窗下”。
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, SCENE_W - 14, SCENE_H - 14);
  ctx.fillStyle = '#a9743f';
  ctx.fillRect(0, SCENE_H - 26, SCENE_W, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(14, 14, SCENE_W - 28, 10);
}

/** 篱笆：苗床后方一排小木桩。 */
function drawGardenFence(ctx, season) {
  ctx.save();
  ctx.fillStyle = '#b98d5f';
  for (let i = 0; i < 13; i++) {
    const x = 30 + i * 60;
    ctx.beginPath();
    ctx.roundRect(x, 96, 16, 46, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, 100);
    ctx.lineTo(x + 8, 88);
    ctx.lineTo(x + 16, 100);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(20, 112, SCENE_W - 40, 7);
  ctx.fillRect(20, 130, SCENE_W - 40, 7);
  ctx.restore();
}

/** 一块苗床：土、作物、水分肥力条、成熟光晕、选中框。 */
function drawGardenBed(ctx, state, index, selected, animTime, watering) {
  const rect = BED_RECTS[index];
  const bed = state.beds[index];
  const season = currentSeason(state);
  ctx.save();
  // 土
  ctx.fillStyle = season.soil;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y + rect.h - 22, rect.w, 22, [0, 0, 12, 12]);
  ctx.fill();
  // 土垄
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, rect.y + (rect.h * i) / 4);
    ctx.lineTo(rect.x + rect.w - 10, rect.y + (rect.h * i) / 4);
    ctx.stroke();
  }
  // 作物：三个位置错开种，看起来像一片。
  if (bed.crop !== null) {
    const stage = bedStage(bed);
    const spots = [
      { x: rect.x + 42, y: rect.y + rect.h - 18 },
      { x: rect.x + rect.w / 2, y: rect.y + rect.h - 30 },
      { x: rect.x + rect.w - 42, y: rect.y + rect.h - 18 },
    ];
    for (const spot of spots) {
      drawCrop(ctx, bed.crop, stage, spot.x, spot.y, 52);
    }
    if (isBedMature(bed)) {
      // 成熟了：淡淡的金色光晕 + 小黄牌提醒收。
      const pulse = 0.10 + 0.06 * Math.sin(animTime / 350);
      ctx.fillStyle = 'rgba(255,215,80,' + pulse.toFixed(3) + ')';
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
      ctx.fill();
      ctx.fillStyle = '#ffd93c';
      ctx.beginPath();
      ctx.roundRect(rect.x + rect.w / 2 - 46, rect.y + 8, 92, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#5b3a00';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('可以收获', rect.x + rect.w / 2, rect.y + 24);
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('空苗床', rect.x + rect.w / 2, rect.y + rect.h / 2 - 4);
    ctx.font = '12px sans-serif';
    ctx.fillText('选种子，播下去', rect.x + rect.w / 2, rect.y + rect.h / 2 + 16);
  }
  drawBedMeters(ctx, bed, rect);
  if (selected) {
    ctx.strokeStyle = '#ffd93c';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.roundRect(rect.x - 5, rect.y - 5, rect.w + 10, rect.h + 10, 14);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/** 苗床底部两条小刻度：蓝是水分，棕是肥力。 */
function drawBedMeters(ctx, bed, rect) {
  const bx = rect.x + 10;
  const bw = rect.w - 20;
  const by = rect.y + rect.h - 10;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.fillRect(bx, by, bw, 4);
  ctx.fillStyle = '#5aa9eb';
  ctx.fillRect(bx, by, (bw * bed.water) / MAX_WATER, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.fillRect(bx, by - 7, bw, 4);
  ctx.fillStyle = '#c98f4e';
  ctx.fillRect(bx, by - 7, (bw * bed.fertility) / MAX_FERTILITY, 4);
}

/** 点在画布上落在哪块苗床里，没有就返回 -1。 */
function bedAtPoint(x, y) {
  for (let i = 0; i < BED_RECTS.length; i++) {
    const r = BED_RECTS[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}
