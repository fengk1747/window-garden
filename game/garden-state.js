/* garden-state.js — 窗下农园的全部状态与跨天规则。
 * 只管数据与规则，不管画画、不管输入：季节、天气、水分、肥力、
 * 播种、收获、订单与叶币都在这里。 */

'use strict';

/** 四季：每季 8 天，名字、主色与天气倾向都不同。 */
const SEASONS = [
  { name: '春', days: 8, sky: ['#bfe6f5', '#e8f7e3'], soil: '#7a5230', grass: '#8ec97f', weather: { sunny: 0.45, cloudy: 0.35, rainy: 0.20 } },
  { name: '夏', days: 8, sky: ['#a8dcf5', '#fff3c4'], soil: '#6e4a26', grass: '#5fb85a', weather: { sunny: 0.55, cloudy: 0.25, rainy: 0.20 } },
  { name: '秋', days: 8, sky: ['#f5d9a8', '#f7e8c8'], soil: '#7d5a33', grass: '#c9a24d', weather: { sunny: 0.40, cloudy: 0.40, rainy: 0.20 } },
  { name: '冬', days: 8, sky: ['#dfe9f2', '#f2f5f7'], soil: '#6b543a', grass: '#a9bf9a', weather: { sunny: 0.35, cloudy: 0.40, rainy: 0.25 } },
];

/** 天气：中文名、图标、每天对水分的影响。 */
const WEATHERS = {
  sunny: { name: '晴', icon: '☀', water: -25 },
  cloudy: { name: '阴', icon: '☁', water: -12 },
  rainy: { name: '雨', icon: '🌧', water: 35 },
};

/** 作物：生长天数、种子价、售价、每季订单里常出现的几种。 */
const CROPS = {
  radish: { id: 'radish', name: '萝卜', days: 2, seedPrice: 3, sellPrice: 8, yield: 2 },
  pea: { id: 'pea', name: '豌豆', days: 3, seedPrice: 4, sellPrice: 12, yield: 2 },
  strawberry: { id: 'strawberry', name: '草莓', days: 4, seedPrice: 6, sellPrice: 18, yield: 3 },
  sunflower: { id: 'sunflower', name: '向日葵', days: 5, seedPrice: 8, sellPrice: 25, yield: 2 },
};
const CROP_ORDER = ['radish', 'pea', 'strawberry', 'sunflower'];

const BED_COUNT = 9;
const SAVE_KEY = 'window-garden-save-v1';
const MAX_WATER = 100;
const MAX_FERTILITY = 100;
const FERTILITY_PER_DAY = 8;
const COMPOST_BONUS = 30;
const SEASON_COMPOST_BONUS = 25;

/** 一块空苗床的初始状态。 */
function emptyBed() {
  return { crop: null, age: 0, water: 55, fertility: 60 };
}

/** 每季的两张订单：按本季作物搭配，完成后给额外叶币。 */
function makeSeasonOrders(seasonIndex) {
  const pool = [
    { crop: 'radish', count: 3, bonus: 6 },
    { crop: 'pea', count: 2, bonus: 8 },
    { crop: 'strawberry', count: 2, bonus: 12 },
    { crop: 'sunflower', count: 2, bonus: 15 },
    { crop: 'radish', count: 4, bonus: 9 },
    { crop: 'pea', count: 3, bonus: 11 },
  ];
  const a = pool[(seasonIndex * 2) % pool.length];
  const b = pool[(seasonIndex * 2 + 3) % pool.length];
  return [
    { crop: a.crop, count: a.count, bonus: a.bonus, done: false, progress: 0 },
    { crop: b.crop, count: b.count, bonus: b.bonus, done: false, progress: 0 },
  ];
}

/** 全新一局：30 叶币、春季第 1 天、每种种子几颗、9 块空苗床。 */
function newGardenState() {
  return {
    coins: 30,
    seasonIndex: 0,
    day: 1,
    weather: 'sunny',
    beds: Array.from({ length: BED_COUNT }, emptyBed),
    seeds: { radish: 3, pea: 2, strawberry: 1, sunflower: 1 },
    harvest: { radish: 0, pea: 0, strawberry: 0, sunflower: 0 },
    compost: 1,
    harvestCount: 0,
    selectedSeed: 'radish',
    tool: 'water',
    orders: makeSeasonOrders(0),
    log: ['春天来了，在窗下的小花园里种点什么吧。'],
  };
}

function clampValue(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function currentSeason(state) {
  return SEASONS[state.seasonIndex];
}

function seasonName(state) {
  return currentSeason(state).name;
}

function isBedMature(bed) {
  return bed.crop !== null && bed.age >= CROPS[bed.crop].days;
}

/** 生长阶段 0 种子 / 1 幼苗 / 2 生长中 / 3 成熟。 */
function bedStage(bed) {
  if (bed.crop === null) return -1;
  const days = CROPS[bed.crop].days;
  if (bed.age >= days) return 3;
  if (bed.age >= Math.ceil(days * 0.66)) return 2;
  if (bed.age >= 1) return 1;
  return 0;
}

/** 播种：空床 + 有种子才行，扣一颗种子。 */
function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.crop !== null) return { ok: false, reason: 'bed' };
  const seed = state.selectedSeed;
  if (state.seeds[seed] <= 0) return { ok: false, reason: 'noseed' };
  state.seeds[seed] -= 1;
  bed.crop = seed;
  bed.age = 0;
  addGardenLog(state, '在苗床种下了' + CROPS[seed].name + '。');
  return { ok: true };
}

/** 浇水：水分补满到 100。 */
function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.crop === null) return { ok: false, reason: 'empty' };
  bed.water = MAX_WATER;
  addGardenLog(state, '给' + CROPS[bed.crop].name + '浇了水，水分满了。');
  return { ok: true };
}

/** 收获：成熟才能收，进收成库存；每三次收获补一份堆肥。 */
function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.crop === null) return { ok: false, reason: 'empty' };
  if (!isBedMature(bed)) return { ok: false, reason: 'unripe' };
  const crop = CROPS[bed.crop];
  state.harvest[bed.crop] += crop.yield;
  state.harvestCount += 1;
  if (state.harvestCount % 3 === 0) {
    state.compost += 1;
    addGardenLog(state, '收获满三次，攒出了一份堆肥！');
  }
  checkSeasonOrders(state, bed.crop, crop.yield);
  addGardenLog(state, '收获了 ' + crop.yield + ' 个' + crop.name + '。');
  bed.crop = null;
  bed.age = 0;
  return { ok: true };
}

/** 堆肥：肥力补 30，有堆肥才能用。 */
function compostBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.crop === null) return { ok: false, reason: 'empty' };
  if (state.compost <= 0) return { ok: false, reason: 'nocompost' };
  state.compost -= 1;
  bed.fertility = clampValue(bed.fertility + COMPOST_BONUS, 0, MAX_FERTILITY);
  addGardenLog(state, '给' + CROPS[bed.crop].name + '施了堆肥，土壤又肥了。');
  return { ok: true };
}

/** 买种子：叶币够才行。 */
function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedPrice) return { ok: false, reason: 'poor' };
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  return { ok: true };
}

/** 出售全部收成，按售价换叶币。 */
function sellAllHarvest(state) {
  let earned = 0;
  for (const id of CROP_ORDER) {
    earned += state.harvest[id] * CROPS[id].sellPrice;
    state.harvest[id] = 0;
  }
  if (earned > 0) {
    state.coins += earned;
    addGardenLog(state, '卖掉收成，赚了 ' + earned + ' 叶币。');
  }
  return earned;
}

/** 订单进度：按实际收到的个数算，满了发奖励叶币。 */
function checkSeasonOrders(state, cropId, amount) {
  for (const order of state.orders) {
    if (order.done || order.crop !== cropId) continue;
    order.progress += amount;
    if (order.progress >= order.count) {
      order.done = true;
      state.coins += order.bonus;
      addGardenLog(state, '完成订单：' + CROPS[cropId].name + ' ×' + order.count + '，奖励 ' + order.bonus + ' 叶币！');
    }
  }
}

/** 掷天气：按本季概率挑一种。 */
function rollWeather(seasonIndex) {
  const table = SEASONS[seasonIndex].weather;
  const r = Math.random();
  if (r < table.sunny) return 'sunny';
  if (r < table.sunny + table.cloudy) return 'cloudy';
  return 'rainy';
}

/** 结束一天：天气先生效，再算生长；满 8 天就换季。 */
function endGardenDay(state, forcedWeather) {
  const weather = forcedWeather || rollWeather(state.seasonIndex);
  state.weather = weather;
  const delta = WEATHERS[weather].water;
  for (const bed of state.beds) {
    if (bed.crop === null) continue;
    bed.water = clampValue(bed.water + delta, 0, MAX_WATER);
    if (bed.water > 0 && bed.fertility > 0) {
      bed.age += 1;
      bed.fertility = clampValue(bed.fertility - FERTILITY_PER_DAY, 0, MAX_FERTILITY);
    }
  }
  if (weather === 'rainy') addGardenLog(state, '下雨了，苗床都喝饱了水。');
  else if (weather === 'sunny') addGardenLog(state, '晴天，苗床的水分蒸发得快。');
  else addGardenLog(state, '阴天，水分消耗得慢一些。');

  state.day += 1;
  if (state.day > currentSeason(state).days) {
    state.day = 1;
    state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
    for (const bed of state.beds) {
      bed.fertility = clampValue(bed.fertility + SEASON_COMPOST_BONUS, 0, MAX_FERTILITY);
    }
    state.compost += 1;
    state.orders = makeSeasonOrders(state.seasonIndex);
    addGardenLog(state, '换季了！' + seasonName(state) + '天来了，土壤补了堆肥，又领到一份堆肥。');
  }
  return weather;
}

/** 日志只留最近 3 条，界面底部轮着显示。 */
function addGardenLog(state, text) {
  state.log.push(text);
  if (state.log.length > 3) state.log.shift();
}

/** 存档：写 localStorage，失败也不影响游戏。 */
function saveGarden(state) {
  try {
    const data = JSON.parse(JSON.stringify(state));
    delete data.log;
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (err) {
    /* 存档失败就跳过，游戏照常玩。 */
  }
}

/** 读档：校验形状，坏了就开新局。 */
function loadGarden() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.beds) || data.beds.length !== BED_COUNT) return null;
    const fresh = newGardenState();
    const merged = Object.assign(fresh, data);
    merged.log = ['欢迎回来，继续打理你的小花园吧。'];
    return merged;
  } catch (err) {
    return null;
  }
}
