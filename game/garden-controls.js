/* garden-controls.js — 交互、音效与存档：键盘鼠标、工具切换、
 * 侧栏面板（日历、种子店、收成、工具）、日志、截图预设。 */

'use strict';

/** 工具：数字键、名字、说明。 */
const TOOLS = [
  { id: 'plant', key: '1', name: '播种', hint: '把选好的种子种进苗床' },
  { id: 'water', key: '2', name: '浇水', hint: '水分补满，作物才能长' },
  { id: 'harvest', key: '3', name: '收获', hint: '收成熟的作物进仓库' },
  { id: 'compost', key: '4', name: '堆肥', hint: '肥力 +30，缺肥会停长' },
];

let gardenState = null;
let selectedBed = 0;
let wateringBed = null;
let wateringUntil = 0;
let audioCtx = null;

/** 启动：读档或开新局，绑好输入，开始画画。 */
function startGarden() {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  gardenState = loadGarden();
  if (!gardenState || shot) gardenState = newGardenState();
  if (shot) applyShotPreset(gardenState, shot);
  bindGardenInput();
  renderGardenPanels();
  saveGarden(gardenState);
  requestAnimationFrame(gardenLoop);
}

/** 每帧：重画花园，浇水动画 600 毫秒后停。 */
function gardenLoop(time) {
  const canvas = document.getElementById('garden-canvas');
  const ctx = canvas.getContext('2d');
  if (wateringBed !== null && time > wateringUntil) wateringBed = null;
  drawGardenScene(ctx, gardenState, selectedBed, time, wateringBed);
  requestAnimationFrame(gardenLoop);
}

/** 键盘 + 鼠标：方向键选床，空格用工具，1–4 换工具，回车过一天。 */
function bindGardenInput() {
  const canvas = document.getElementById('garden-canvas');
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * SCENE_W;
    const y = ((event.clientY - rect.top) / rect.height) * SCENE_H;
    const bed = bedAtPoint(x, y);
    if (bed >= 0) {
      selectedBed = bed;
      useToolOnBed(bed);
    }
  });
  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const cols = 3;
    if (key === 'arrowleft' || key === 'a') {
      selectedBed = selectedBed % cols === 0 ? selectedBed : selectedBed - 1;
      event.preventDefault();
    } else if (key === 'arrowright' || key === 'd') {
      selectedBed = selectedBed % cols === cols - 1 ? selectedBed : selectedBed + 1;
      event.preventDefault();
    } else if (key === 'arrowup' || key === 'w') {
      selectedBed = selectedBed < cols ? selectedBed : selectedBed - cols;
      event.preventDefault();
    } else if (key === 'arrowdown' || key === 's') {
      selectedBed = selectedBed + cols >= BED_COUNT ? selectedBed : selectedBed + cols;
      event.preventDefault();
    } else if (key === ' ') {
      useToolOnBed(selectedBed);
      event.preventDefault();
    } else if (key === 'enter') {
      endDayAndRender();
      event.preventDefault();
    } else if (['1', '2', '3', '4'].includes(key)) {
      setGardenTool(TOOLS[Number(key) - 1].id);
    }
  });
  document.getElementById('end-day-btn').addEventListener('click', endDayAndRender);
  document.getElementById('sell-all-btn').addEventListener('click', () => {
    const earned = sellAllHarvest(gardenState);
    if (earned > 0) playGardenSound('coin');
    else playGardenSound('error');
    afterGardenChange();
  });
  document.getElementById('reset-btn').addEventListener('click', () => {
    gardenState = newGardenState();
    selectedBed = 0;
    afterGardenChange();
  });
  for (const tool of TOOLS) {
    document.getElementById('tool-' + tool.id).addEventListener('click', () => setGardenTool(tool.id));
  }
  for (const id of CROP_ORDER) {
    document.getElementById('seed-' + id).addEventListener('click', () => {
      gardenState.selectedSeed = id;
      if (gardenState.tool !== 'plant') setGardenTool('plant');
      renderGardenPanels();
      playGardenSound('click');
    });
    document.getElementById('buy-' + id).addEventListener('click', (event) => {
      event.stopPropagation();
      const result = buySeed(gardenState, id);
      playGardenSound(result.ok ? 'coin' : 'error');
      if (!result.ok) addGardenLog(gardenState, '叶币不够，买不起' + CROPS[id].name + '种子。');
      afterGardenChange();
    });
  }
}

/** 在一块苗床上用当前工具：成功有音效，失败有提示。 */
function useToolOnBed(bedIndex) {
  let result;
  if (gardenState.tool === 'plant') result = plantSeed(gardenState, bedIndex);
  else if (gardenState.tool === 'water') result = waterBed(gardenState, bedIndex);
  else if (gardenState.tool === 'harvest') result = harvestBed(gardenState, bedIndex);
  else result = compostBed(gardenState, bedIndex);
  if (result.ok) {
    if (gardenState.tool === 'water') {
      wateringBed = bedIndex;
      wateringUntil = performance.now() + 600;
    }
    playGardenSound(gardenState.tool === 'harvest' ? 'harvest' : gardenState.tool);
  } else {
    playGardenSound('error');
    explainToolFailure(result.reason);
  }
  afterGardenChange();
}

/** 工具用不上的原因，说一句人话。 */
function explainToolFailure(reason) {
  const messages = {
    bed: '这块苗床已经有作物了。',
    noseed: '这种种子没有了，去种子店买一颗吧。',
    empty: '这块苗床是空的，先播种。',
    unripe: '还没成熟，再等一天。',
    nocompost: '堆肥用完了，收获三次或换季会补。',
    poor: '叶币不够。',
  };
  addGardenLog(gardenState, messages[reason] || '现在用不了这个工具。');
}

/** 换工具：更新状态与按钮高亮。 */
function setGardenTool(toolId) {
  gardenState.tool = toolId;
  renderGardenPanels();
  playGardenSound('click');
}

/** 结束一天：算天气与生长，存档，刷新界面。 */
function endDayAndRender() {
  endGardenDay(gardenState);
  playGardenSound('day');
  afterGardenChange();
}

/** 改动之后统一做：存档 + 刷新侧栏。 */
function afterGardenChange() {
  saveGarden(gardenState);
  renderGardenPanels();
}

/** 刷新全部侧栏：金币、日期、天气、日历、种子、收成、工具。 */
function renderGardenPanels() {
  const state = gardenState;
  document.getElementById('coins-value').textContent = state.coins;
  document.getElementById('compost-value').textContent = state.compost;
  document.getElementById('season-name').textContent = seasonName(state) + '季';
  document.getElementById('day-value').textContent = '第 ' + state.day + ' / 8 天';
  document.getElementById('weather-value').textContent = WEATHERS[state.weather].icon + ' ' + WEATHERS[state.weather].name;
  renderSeasonCalendar(state);
  renderSeedShop(state);
  renderHarvestPanel(state);
  renderToolPanel(state);
  document.getElementById('garden-log').textContent = state.log[state.log.length - 1] || '';
}

/** 季节日历：8 个格子，今天高亮，过去的打勾。 */
function renderSeasonCalendar(state) {
  const box = document.getElementById('season-calendar');
  box.innerHTML = '';
  for (let d = 1; d <= currentSeason(state).days; d++) {
    const cell = document.createElement('div');
    cell.className = 'calendar-day' + (d === state.day ? ' today' : '') + (d < state.day ? ' past' : '');
    cell.textContent = d < state.day ? '✓' : String(d);
    box.appendChild(cell);
  }
  const orderBox = document.getElementById('season-orders');
  orderBox.innerHTML = '';
  for (const order of state.orders) {
    const line = document.createElement('div');
    line.className = 'order-line' + (order.done ? ' done' : '');
    line.textContent = (order.done ? '✓ ' : '○ ') + CROPS[order.crop].name + ' ×' + order.count +
      '（' + order.progress + '/' + order.count + '）奖励 ' + order.bonus + ' 叶币';
    orderBox.appendChild(line);
  }
}

/** 种子店：四种种子，点一行选中，+ 按钮买一颗。 */
function renderSeedShop(state) {
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const row = document.getElementById('seed-' + id);
    row.classList.toggle('selected', state.selectedSeed === id);
    document.getElementById('seed-count-' + id).textContent = '×' + state.seeds[id];
    document.getElementById('seed-price-' + id).textContent = crop.seedPrice + ' 叶币 / ' + crop.days + ' 天';
  }
}

/** 收成库存：四种收成各多少颗，出售按钮显示总价。 */
function renderHarvestPanel(state) {
  let total = 0;
  for (const id of CROP_ORDER) {
    document.getElementById('harvest-count-' + id).textContent = '×' + state.harvest[id];
    total += state.harvest[id] * CROPS[id].sellPrice;
  }
  document.getElementById('sell-all-btn').textContent = '出售全部收成（+' + total + ' 叶币）';
}

/** 工具栏：四个工具按钮，当前用的高亮。 */
function renderToolPanel(state) {
  for (const tool of TOOLS) {
    document.getElementById('tool-' + tool.id).classList.toggle('active', state.tool === tool.id);
  }
  const current = TOOLS.find((t) => t.id === state.tool);
  document.getElementById('tool-hint').textContent = '当前工具：' + current.name + ' — ' + current.hint;
}

/** Web Audio 合成音效：不用任何音频文件。 */
function playGardenSound(kind) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const notes = {
      plant: [523, 659],
      water: [392, 330, 262],
      harvest: [659, 784, 1047],
      compost: [330, 392],
      coin: [988, 1319],
      click: [660],
      error: [196],
      day: [523, 392, 523],
    }[kind] || [440];
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = kind === 'water' ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.18);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.2);
    });
  } catch (err) {
    /* 没有音频设备也不影响游戏。 */
  }
}

/**
 * 截图预设：只用真实的玩法函数（播种、浇水、过天、收获）把花园
 * 带到对应状态，拍出来的就是正常玩能玩到的画面。
 */
function applyShotPreset(state, shot) {
  const waterAll = () => {
    for (let i = 0; i < BED_COUNT; i++) if (state.beds[i].crop) waterBed(state, i);
  };
  const plantAt = (bed, crop) => {
    state.selectedSeed = crop;
    plantSeed(state, bed);
  };
  if (shot === 'cover') {
    buySeed(state, 'strawberry');
    buySeed(state, 'sunflower');
    buySeed(state, 'radish');
    plantAt(0, 'radish');
    plantAt(1, 'pea');
    plantAt(2, 'strawberry');
    plantAt(3, 'sunflower');
    plantAt(4, 'radish');
    plantAt(5, 'pea');
    plantAt(6, 'strawberry');
    plantAt(7, 'sunflower');
    waterAll();
    endGardenDay(state, 'sunny');
    waterAll();
    endGardenDay(state, 'cloudy');
    harvestBed(state, 0);
    plantAt(0, 'radish');
    waterAll();
    state.tool = 'water';
    selectedBed = 4;
  } else if (shot === 'growth') {
    buySeed(state, 'strawberry');
    buySeed(state, 'sunflower');
    plantAt(0, 'radish');
    plantAt(1, 'pea');
    plantAt(2, 'strawberry');
    plantAt(3, 'sunflower');
    plantAt(4, 'radish');
    plantAt(5, 'pea');
    waterAll();
    endGardenDay(state, 'sunny');
    plantAt(6, 'strawberry');
    plantAt(7, 'sunflower');
    waterAll();
    state.tool = 'water';
    selectedBed = 1;
  } else if (shot === 'harvest') {
    buySeed(state, 'sunflower');
    buySeed(state, 'radish');
    buySeed(state, 'radish');
    buySeed(state, 'pea');
    plantAt(0, 'radish');
    plantAt(1, 'radish');
    plantAt(2, 'pea');
    plantAt(3, 'pea');
    plantAt(4, 'strawberry');
    plantAt(5, 'sunflower');
    plantAt(6, 'sunflower');
    plantAt(7, 'radish');
    waterAll();
    endGardenDay(state, 'sunny');
    waterAll();
    endGardenDay(state, 'sunny');
    waterAll();
    endGardenDay(state, 'cloudy');
    harvestBed(state, 0);
    harvestBed(state, 2);
    plantAt(0, 'radish');
    plantAt(2, 'pea');
    waterAll();
    state.tool = 'harvest';
    selectedBed = 1;
  } else if (shot === 'summer') {
    buySeed(state, 'sunflower');
    buySeed(state, 'strawberry');
    plantAt(0, 'sunflower');
    plantAt(1, 'strawberry');
    plantAt(2, 'pea');
    plantAt(3, 'sunflower');
    plantAt(4, 'strawberry');
    plantAt(5, 'pea');
    plantAt(6, 'radish');
    plantAt(7, 'radish');
    waterAll();
    for (let d = 0; d < 8; d++) {
      endGardenDay(state, d % 2 === 0 ? 'sunny' : 'cloudy');
      waterAll();
    }
    harvestBed(state, 6);
    harvestBed(state, 7);
    buySeed(state, 'pea');
    buySeed(state, 'strawberry');
    plantAt(6, 'radish');
    plantAt(7, 'pea');
    waterAll();
    state.tool = 'water';
    selectedBed = 0;
  }
  const presetLogs = {
    cover: '萝卜熟了，豌豆也快了，浇水别停。',
    growth: '种子都发芽了，记得每天浇水。',
    harvest: '好几块苗床都熟了，赶紧收！',
    summer: '夏天来了，向日葵开得正艳。',
  };
  state.log = [presetLogs[shot] || '在窗下的小花园里种点什么吧。'];
}

document.addEventListener('DOMContentLoaded', startGarden);
