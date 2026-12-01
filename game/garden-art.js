/* garden-art.js — 画画的本事：四种作物各自的四个生长阶段、
 * 拿着浇水壶的园丁小人、苗床、水珠与小装饰。只画画，不碰状态。 */

'use strict';

/** 作物各阶段的配色：叶、茎、果，一眼认得出是哪种。 */
const CROP_ART = {
  radish: { leaf: '#3f9e4d', stem: '#57b25e', fruit: '#ff7a3d', fruitDark: '#e85d1f' },
  pea: { leaf: '#4da34a', stem: '#6fbf5a', fruit: '#7ed957', fruitDark: '#4da34a' },
  strawberry: { leaf: '#2f8f3e', stem: '#3fae4e', fruit: '#e83e5f', fruitDark: '#c22745' },
  sunflower: { leaf: '#3d8b40', stem: '#4da34a', fruit: '#ffc93c', fruitDark: '#b57e12' },
};

/** 一片椭圆叶子。 */
function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 一株作物：stage 0 种子 / 1 幼苗 / 2 生长中 / 3 成熟。 */
function drawCrop(ctx, cropId, stage, cx, groundY, size) {
  const art = CROP_ART[cropId];
  const s = size / 60;
  ctx.save();
  ctx.lineCap = 'round';
  if (stage === 0) {
    // 刚播下的种子：三颗小点埋在土里。
    ctx.fillStyle = '#c9a06e';
    ctx.beginPath();
    ctx.arc(cx - 7 * s, groundY - 2 * s, 3.5 * s, 0, Math.PI * 2);
    ctx.arc(cx + 2 * s, groundY - 4 * s, 3.5 * s, 0, Math.PI * 2);
    ctx.arc(cx + 9 * s, groundY - 2 * s, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    // 幼苗：两片嫩叶刚冒头。
    ctx.strokeStyle = art.stem;
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(cx, groundY);
    ctx.lineTo(cx, groundY - 10 * s);
    ctx.stroke();
    drawLeaf(ctx, cx - 6 * s, groundY - 11 * s, 7 * s, -0.7, art.leaf);
    drawLeaf(ctx, cx + 6 * s, groundY - 11 * s, 7 * s, 0.7, art.leaf);
  } else if (stage === 2) {
    // 生长中：茎秆长高、叶子多了，还没结果。
    ctx.strokeStyle = art.stem;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, groundY);
    ctx.quadraticCurveTo(cx + 2 * s, groundY - 14 * s, cx, groundY - 24 * s);
    ctx.stroke();
    drawLeaf(ctx, cx - 9 * s, groundY - 12 * s, 9 * s, -0.8, art.leaf);
    drawLeaf(ctx, cx + 9 * s, groundY - 16 * s, 9 * s, 0.8, art.leaf);
    drawLeaf(ctx, cx - 7 * s, groundY - 22 * s, 8 * s, -0.5, art.leaf);
    drawLeaf(ctx, cx + 7 * s, groundY - 24 * s, 8 * s, 0.5, art.leaf);
    if (cropId === 'sunflower') {
      ctx.fillStyle = art.fruit;
      ctx.beginPath();
      ctx.arc(cx, groundY - 28 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawMatureCrop(ctx, cropId, art, cx, groundY, s);
  }
  ctx.restore();
}

/** 成熟的样子：每种作物都有自己的果实，离远也认得出。 */
function drawMatureCrop(ctx, cropId, art, cx, groundY, s) {
  ctx.strokeStyle = art.stem;
  ctx.lineWidth = 3 * s;
  if (cropId === 'radish') {
    drawLeaf(ctx, cx - 10 * s, groundY - 16 * s, 11 * s, -0.9, art.leaf);
    drawLeaf(ctx, cx + 10 * s, groundY - 16 * s, 11 * s, 0.9, art.leaf);
    drawLeaf(ctx, cx, groundY - 20 * s, 10 * s, -0.1, art.leaf);
    ctx.fillStyle = art.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, groundY - 4 * s, 9 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = art.fruitDark;
    ctx.beginPath();
    ctx.moveTo(cx - 4 * s, groundY + 4 * s);
    ctx.lineTo(cx + 4 * s, groundY + 4 * s);
    ctx.lineTo(cx, groundY + 13 * s);
    ctx.closePath();
    ctx.fill();
  } else if (cropId === 'pea') {
    ctx.beginPath();
    ctx.moveTo(cx, groundY);
    ctx.quadraticCurveTo(cx - 4 * s, groundY - 16 * s, cx, groundY - 30 * s);
    ctx.stroke();
    drawLeaf(ctx, cx - 10 * s, groundY - 14 * s, 9 * s, -0.8, art.leaf);
    drawLeaf(ctx, cx + 10 * s, groundY - 20 * s, 9 * s, 0.8, art.leaf);
    drawLeaf(ctx, cx - 8 * s, groundY - 28 * s, 8 * s, -0.5, art.leaf);
    ctx.fillStyle = art.fruit;
    ctx.beginPath();
    ctx.ellipse(cx - 7 * s, groundY - 12 * s, 4 * s, 9 * s, 0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 8 * s, groundY - 18 * s, 4 * s, 9 * s, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = art.fruitDark;
    ctx.beginPath();
    ctx.arc(cx - 7 * s, groundY - 12 * s, 1.6 * s, 0, Math.PI * 2);
    ctx.arc(cx + 8 * s, groundY - 18 * s, 1.6 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'strawberry') {
    drawLeaf(ctx, cx - 11 * s, groundY - 8 * s, 10 * s, -0.9, art.leaf);
    drawLeaf(ctx, cx + 11 * s, groundY - 8 * s, 10 * s, 0.9, art.leaf);
    drawLeaf(ctx, cx, groundY - 12 * s, 10 * s, 0, art.leaf);
    ctx.fillStyle = art.fruit;
    ctx.beginPath();
    ctx.arc(cx - 8 * s, groundY - 4 * s, 5.5 * s, 0, Math.PI * 2);
    ctx.arc(cx + 8 * s, groundY - 4 * s, 5.5 * s, 0, Math.PI * 2);
    ctx.arc(cx, groundY - 2 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3f3';
    ctx.beginPath();
    ctx.arc(cx - 8 * s, groundY - 5 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.arc(cx + 8 * s, groundY - 5 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.arc(cx, groundY - 3 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 向日葵：高高的茎，顶着一朵大黄花。
    ctx.beginPath();
    ctx.moveTo(cx, groundY);
    ctx.quadraticCurveTo(cx + 3 * s, groundY - 20 * s, cx, groundY - 38 * s);
    ctx.stroke();
    drawLeaf(ctx, cx - 10 * s, groundY - 14 * s, 10 * s, -0.8, art.leaf);
    drawLeaf(ctx, cx + 10 * s, groundY - 22 * s, 10 * s, 0.8, art.leaf);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = art.fruit;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 13 * s, groundY - 40 * s + Math.sin(a) * 13 * s, 7 * s, 4 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = art.fruitDark;
    ctx.beginPath();
    ctx.arc(cx, groundY - 40 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a08';
    ctx.beginPath();
    ctx.arc(cx - 3 * s, groundY - 42 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.arc(cx + 3 * s, groundY - 38 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.arc(cx + 2 * s, groundY - 43 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 园丁小人：草帽、围裙，手里永远提着浇水壶。 */
function drawGardener(ctx, x, y, s, tool) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * 1.3, s * 1.3);
  // 影子
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // 腿
  ctx.strokeStyle = '#5b7fa6';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -26);
  ctx.lineTo(-8, -2);
  ctx.moveTo(6, -26);
  ctx.lineTo(9, -2);
  ctx.stroke();
  // 身体：围裙
  ctx.fillStyle = '#e07856';
  ctx.beginPath();
  ctx.roundRect(-13, -52, 26, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#f7e8c8';
  ctx.beginPath();
  ctx.roundRect(-9, -44, 18, 16, 5);
  ctx.fill();
  // 胳膊伸向水壶
  ctx.strokeStyle = '#f2c9a0';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(10, -46);
  ctx.lineTo(26, -34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10, -46);
  ctx.lineTo(-20, -30);
  ctx.stroke();
  // 头
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -62, 11, 0, Math.PI * 2);
  ctx.fill();
  // 草帽
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(0, -68, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -70, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.fillRect(-10, -72, 20, 3);
  // 浇水壶：提在右手边，壶嘴朝下，浇水工具时更大更显眼
  drawWateringCan(ctx, 30, -30, tool === 'water' ? 1.5 : 1.25);
  ctx.restore();
}

/** 浇水壶：圆肚子、长壶嘴、提手，单独画方便各处复用。 */
function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4e7a3d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#6a9a58';
  ctx.beginPath();
  ctx.ellipse(0, -8, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7fb069';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(11, -2);
  ctx.quadraticCurveTo(24, 2, 26, 10);
  ctx.stroke();
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.arc(26, 11, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d8a4c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-4, -6, 9, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();
}

/** 浇水时洒落的水珠：几滴蓝色小点，带一点弧线。 */
function drawWaterDrops(ctx, x, y, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(90,170,235,0.85)';
  for (let i = 0; i < 5; i++) {
    const dx = (i - 2) * 7 + Math.sin(t / 160 + i) * 2;
    const dy = ((t / 9 + i * 13) % 42) - 6;
    ctx.beginPath();
    ctx.ellipse(x + dx, y + dy, 2.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** 一颗小太阳 / 一朵云 / 雨云：画在画布角落报天气。 */
function drawWeatherIcon(ctx, weather, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (weather === 'sunny') {
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.lineTo(Math.cos(a) * 21, Math.sin(a) * 21);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd93c';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#eef2f5';
    ctx.beginPath();
    ctx.arc(-8, 2, 9, 0, Math.PI * 2);
    ctx.arc(2, -3, 11, 0, Math.PI * 2);
    ctx.arc(11, 3, 8, 0, Math.PI * 2);
    ctx.fill();
    if (weather === 'rainy') {
      ctx.strokeStyle = '#5aa9eb';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-10 + i * 9, 12);
        ctx.lineTo(-12 + i * 9, 19);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
