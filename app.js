// 桐桐貓貓島：串起 3D 場景、跳臺大按鈕、表演區按鈕、貓貓日記、學習數學島改作業、排行榜與卡片。所有資料文字一律用 textContent。
import {
  LEVELS, LEVEL_KEYS, PERFECT, TRICKS, DIARY_MAX, makeCats, personality, sanitizeRecords, sanitizeDiaries, composeDiary, dateText,
  leaderboard, bestPerCat, topRecord, judgeJump, starsText, mulberry32,
  sanitizeRaceBoard, addRaceResult, raceLeaderboard, raceTopWinner, secondsText,
  ISLANDS, UNLOCK, newlyOpened, needBadge, CAT_ICON, LOCK_ICON,
} from './logic.js';
import {
  adoptionPrice, ADOPT_HOURS, ISLAND_MAX, OFFER_COUNT, newStarter, rerollStarter, sanitizeStarter, dailyOffer, sanitizePending, arrived, waitText, canAdopt,
} from './adopt-20h.js';
// 舊首頁也可能載到新版 app.js，直接指定數學模組版本，才能在啟動前更新首頁。
import { MATH_UNITS, HOMEWORK_MAX, BATCH_MAX, dayKey, homeworkBatch, sanitizeHomework, pendingHomework, writeHomework, nextSheetIn, takeBatch, sanitizeLearnStats } from './math.js?v=homework-1';
import { LESSONS } from './lessons.js';
import { drawFigure } from './figures.js';
import { zhuyin, plainText } from './zhuyin.js';
import {
  BADGES, BADGE_GROUPS, ISLAND_IDS, NAME_MAX, sanitizeProfile, sanitizeDeviceData, cleanName, playerName, stampChar, statValue, total, bestCm, seenCount, bump, addSeen, markDay, award, earnedDayText,
  normalizeCode, formatCode, ownData, mergeOwn, applyRemote, ownedCats, adoptCat,
  POWER_MAX, POWER_COST, SHOP_ITEMS, HOMEWORK_REWARD, coins, power, earnCoins, usePower, buyItem, jumpTop, noteJumpTop, jumpGrade, jumpReward, raceReward, sleepGain,
} from './profile.js';
import { composeNews, sanitizeNews, recordNews, recordJumpNews, recordRaceNews, chatGreeting, chatPet, chatDoing, chatBest, chatDiary, chatBusy } from './talk.js';
import { createScene } from './scene.js';
import { WIN_COINS, addMove, catMove, readMatch } from './go-match.js';
import { createBoardIsland } from './board-island.js';
import { initWeatherControls } from './weather-controls.js';

const LOCAL_HOST = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
const PREVIEW_CASE = ['rawcdn.githack.com', 'raw.githack.com'].includes(location.hostname) || LOCAL_HOST
  ? new URLSearchParams(location.search).get('go-preview') : null;
const PREVIEW_CATS = { '0': 0, '7': 7, '8': 8, '40': 40, win: 8 };
// Only the isolated static preview build enables the disposable choir fixture.
const CHOIR_TEST = false;
const PREVIEW = CHOIR_TEST || Object.hasOwn(PREVIEW_CATS, PREVIEW_CASE);
const testCount = CHOIR_TEST ? Number(new URLSearchParams(location.search).get('cats') ?? 8) : null;
const LEGACY_STORE_KEY = 'tong-cat-island-v1';
const STORE_KEY = CHOIR_TEST ? 'choir-sandbox' : PREVIEW ? 'tong-go-preview-v1:' + location.pathname + ':' + PREVIEW_CASE : 'tong-cat-island-v2';
const RING = 2 * Math.PI * 54;
const NAV = [
  { id: 'park1', label: '島主之家' },
  { id: 'owner', label: '跟著島主走' },
  { id: 'adopt', label: '貓貓領養島' },
  { id: 'shop', label: '貓貓商店' },
  { id: 'exam', label: '貓貓考試島' },
  { id: 'go', label: '圍棋島' },
  { id: 'home', label: '貓貓之家' },
  { id: 'low', label: '低階跳臺', level: 'low' },
  { id: 'mid', label: '中階跳臺', level: 'mid' },
  { id: 'high', label: '高階跳臺', level: 'high' },
  { id: 'stage', label: '表演區' },
  { id: 'track', label: '跑步田徑場島' },
  { id: 'diary', label: '日記區' },
  { id: 'learn', label: '學習數學島' },
  { id: 'boxes', label: '多多紙箱區' },
  { id: 'combo', label: '合體公園' },
  { id: 'park2', label: '魚池公園' },
  { id: 'rank', label: '排行榜' },
  { id: 'coach', label: '貓貓教練' },
  { id: 'overview', label: '看全島' },
];
const ISLAND_COPY = {
  home: { label: '島的中間', title: '貓貓之家', lede: '島上貓貓的家。屋頂上的招牌，是設計師桐桐的印章。', text: '跳累的貓會回來睡貓床、吃飯喝水，有時候還會躲進屋子裡。' },
  exam: { label: '施工中', title: '貓貓考試島', lede: '島上還在施工。', text: '要考什麼，設計師桐桐還在想。外圍的步道和橋可以走。' },
  boxes: { label: '躲貓貓的島', title: '多多紙箱區', lede: '滿地都是紙箱，貓貓最愛鑽進去躲起來。', text: '有的貓只露出耳朵，有的整隻躲起來，紙箱還會晃來晃去。點一下紙箱，看看誰躲在裡面！' },
  combo: { label: '休息的島', title: '合體公園', lede: '紙箱、魚池、水和飼料，全部合在一起的公園。', text: '貓貓可以躲紙箱、坐在池邊看魚，渴了喝水、餓了吃飼料。' },
  park2: { label: '休息的島', title: '魚池公園', lede: '跳累了就來這裡休息。', text: '池子裡有三條錦鯉游來游去，貓貓最愛坐在旁邊看。' },
};
// 新的島開放時，假扮成貓的人介紹這座島在做什麼（卡片上有注音）
const ISLAND_INTRO = {
  home: '這是貓貓們的家，屋頂上的招牌是桐桐的印章。貓貓累了會回來睡貓床、吃飯喝水，有時候還會躲進屋子裡。',
  park1: '這是你的家。回到島上會先來這裡，聽最近島上的新鮮事，還可以選島主的樣子、回家睡覺補電。',
  learn: '你在島上玩，貓貓才會寫作業。沒改的作業最多留 1000 張。點老師或講台，選你想先改的單元，一次最多改 10 張，改對了就有小魚金幣！點黑板，戴眼鏡的貓貓老師還會上課。',
  low: '按住大按鈕蓄力，能量滿了就放開，貓貓就會跳起來。完美跳的時候貓會在空中翻跟斗！玩一次要 3 個電。',
  shop: '可以用小魚金幣買水果、水和果汁，買了馬上吃掉、喝掉，就會補電。',
  go: '挑一隻你領養的貓貓下圍棋，先吃到 5 顆棋子就贏。每場用 5 個電，贏了拿 15 個小魚金幣。也可以跟小熊老師學圍棋！',
  combo: '紙箱、魚池、水和飼料全部合在一起的公園。貓貓可以躲紙箱、看魚，渴了喝水、餓了吃飼料。',
  mid: '能量條會上上下下，要在最滿的時候放開，貓貓才跳得高。玩一次要 5 個電。',
  diary: '貓貓會把今天做的事寫成日記。你可以幫日記蓋貓掌印，也可以按「唸給我聽」。',
  boxes: '滿地都是紙箱，貓貓最愛鑽進去躲起來。點一下紙箱，看看誰躲在裡面！',
  high: '這是最高的跳臺，能量條跑很快，看準最滿的時候再放開。玩一次要 10 個電。',
  rank: '看看哪隻貓跳最高、跑最快。跳最高的前三名，還會站上頒獎臺。',
  park2: '池子裡有錦鯉游來游去，貓貓最愛坐在池邊看魚，跳累了也會來這裡發呆。',
  stage: '可以叫臺上的貓轉圈圈、揮手、翻跟斗，也可以和全島的貓一起唱生日快樂歌！',
  track: '七隻貓各站一條跑道，到齊了按「開始比賽」就開跑。島主也可以一起跑！',
};
const ISLAND_NAME = Object.fromEntries(ISLANDS.map((island) => [island.id, island.name]));
const CONSTRUCTION = new Set(ISLANDS.filter((island) => island.construction).map((island) => island.id));

const LEVEL_HINT = {
  low: '一直按住，能量滿了就放開。',
  mid: '能量條會上上下下，最滿的時候放開！',
  high: '能量條跑很快，看準最滿的時候放開！',
};

const $ = (id) => document.getElementById(id);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// 島主卡的雲端存檔：本機預覽接 wrangler dev，其他都接正式的
const CLOUD_API = PREVIEW ? '' : LOCAL_HOST ? 'http://127.0.0.1:8787' : 'https://tong-api.xjack.tw';
const SYNC_DELAY = 20000;

// GA4 玩法事件：只有 tong.xjack.tw 會載 GA（ga.js），其他地方沒有 gtag 就什麼都不做
function track(name, params = {}) {
  if (!CHOIR_TEST && typeof window.gtag === 'function') window.gtag('event', name, params);
}

function readStore() {
  if (CHOIR_TEST) {
    const n = Number.isInteger(testCount) && testCount >= 0 && testCount <= 100 ? testCount : 8;
    return {
      adoptV: 1, storySeen: true, bridgeSeen: true,
      introduced: Object.keys(UNLOCK).filter(id => UNLOCK[id] <= n),
      profile: { asked: true, avatar: 'girl', counts: { coinsIn: 100 }, adopted: Array.from({ length: n }, (_, i) => (i * 37 + 7) % 100) },
    };
  }
  try {
    // 新版只讀取舊存檔來搬家。舊分頁繼續存舊版時，不會蓋掉新版的棋局和錢包。
    const current = localStorage.getItem(STORE_KEY);
    const raw = current === null && !PREVIEW ? localStorage.getItem(LEGACY_STORE_KEY) : current;
    const saved = JSON.parse(raw || 'null');
    if (saved) return saved;
  } catch {
    // 預覽在無法寫入存檔時仍可以看地圖、上課。
  }
  if (!PREVIEW) return {};
  if (PREVIEW_CASE === '0') return { sound: false };
  const cats = PREVIEW_CATS[PREVIEW_CASE];
  const win = PREVIEW_CASE === 'win';
  const fixture = {
    adoptV: 1, storySeen: true, bridgeSeen: true, sound: false,
    introduced: Object.keys(UNLOCK).filter((id) => UNLOCK[id] <= cats),
    profile: { asked: true, avatar: 'girl', adopted: Array.from({ length: cats }, (_, i) => i), counts: { powerOut: win ? 5 : 0 } },
  };
  // 末手是第九橫排第三直排，會從已吃三顆到五顆。
  if (win) fixture.goMatch = {
    id: 'preview-go-win', cat: 0,
    moves: [19, 18, 9, 27, 28, 0, 10, 29, 36, 37, 1, 30, 39, 27, 45, 21, 54, 31, 55, 46, 48, 32, 20, 12, 11, 13, 3, 38, 41, 33, 24, 47, 56, 40, 23, 63, 64, 72, 50, 65, 59, 73, 57, 68],
  };
  return fixture;
}

function writeStore(data) {
  if (CHOIR_TEST) return true;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    return true;
  } catch {
    // 私密視窗或封鎖網站資料時存不了，這一輪的成績就只留在畫面上
    return false;
  }
}

function matchRecord(chess) {
  return chess ? { id: chess.id, cat: chess.cat, moves: chess.moves } : null;
}

async function cardMatchKey(code) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// 音效全部用 Web Audio 現場合成，不載入任何檔案；要等使用者點過畫面才會出聲
function createSound(enabled) {
  let ctx = null;
  let on = enabled;
  let charge = null;
  let solo = false;
  function audio(force = false) {
    if (!on && !force) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(type, from, to, duration, gain = 0.18, delay = 0) {
    const c = audio();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }
  const effects = {
    boing() {
      tone('sine', 150, 620, 0.32, 0.2);
    },
    land() {
      tone('triangle', 240, 90, 0.2, 0.16);
    },
    record() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone('triangle', f, f * 1.01, 0.22, 0.14, i * 0.09));
    },
    spin() {
      tone('sine', 280, 940, 0.55, 0.12);
    },
    wave() {
      tone('triangle', 660, 700, 0.16, 0.13);
      tone('triangle', 880, 930, 0.22, 0.13, 0.18);
    },
    sing() {
      [783.99, 880, 987.77, 880, 783.99, 659.25].forEach((f, i) => tone('triangle', f, f * 1.015, 0.2, 0.12, i * 0.24));
    },
    whistle() {
      tone('sine', 2100, 2300, 0.12, 0.1);
      tone('sine', 2100, 2350, 0.16, 0.1, 0.19);
    },
    stamp() {
      tone('sine', 230, 110, 0.16, 0.26);
      tone('triangle', 900, 1350, 0.1, 0.07, 0.03);
    },
    pop() {
      tone('sine', 420, 900, 0.12, 0.14);
    },
    // 吃東西：咬三口
    munch() {
      [0, 0.32, 0.64].forEach((d) => {
        tone('square', 190, 120, 0.09, 0.07, d);
        tone('triangle', 300, 160, 0.1, 0.1, d + 0.03);
      });
    },
    // 喝東西：咕嚕三聲
    gulp() {
      [0, 0.34, 0.68].forEach((d) => tone('sine', 300, 560, 0.16, 0.16, d));
    },
    page() {
      tone('triangle', 520, 700, 0.08, 0.06);
    },
    // 拍手：幾段很短的雜音
    clap() {
      const c = audio();
      if (!c) return;
      const length = Math.floor(c.sampleRate * 0.08);
      const buffer = c.createBuffer(1, length, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      for (let k = 0; k < 6; k++) {
        const t = c.currentTime + k * 0.12 + Math.random() * 0.03;
        const src = c.createBufferSource();
        src.buffer = buffer;
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1500 + Math.random() * 600;
        filter.Q.value = 0.9;
        const g = c.createGain();
        g.gain.value = 0.45;
        src.connect(filter).connect(g).connect(c.destination);
        src.start(t);
      }
    },
    meow() {
      const c = audio();
      if (!c) return;
      const t = c.currentTime;
      const pitch = 0.9 + Math.random() * 0.25;
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(470 * pitch, t);
      osc.frequency.linearRampToValueAtTime(760 * pitch, t + 0.12);
      osc.frequency.linearRampToValueAtTime(520 * pitch, t + 0.42);
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 3;
      filter.frequency.setValueAtTime(900, t);
      filter.frequency.linearRampToValueAtTime(1800, t + 0.1);
      filter.frequency.linearRampToValueAtTime(800, t + 0.42);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
      osc.connect(filter).connect(g).connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    },
  };
  return {
    get on() {
      return on;
    },
    set(value) {
      on = value;
      if (!on) this.stopCharge();
    },
    solo(active) { solo = active; },
    unlock(force = false) {
      return audio(force);
    },
    play(name) {
      if (!solo && on && effects[name]) effects[name]();
    },
    startCharge() {
      const c = audio();
      if (!c) return;
      this.stopCharge();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = 180;
      gain.gain.value = 0.05;
      osc.connect(gain).connect(c.destination);
      osc.start();
      charge = { osc, gain };
    },
    updateCharge(level) {
      if (charge && ctx) charge.osc.frequency.setTargetAtTime(180 + level * 520, ctx.currentTime, 0.03);
    },
    stopCharge() {
      if (!charge || !ctx) return;
      const { osc, gain } = charge;
      gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
      osc.stop(ctx.currentTime + 0.15);
      charge = null;
    },
  };
}

function start(hotData = {}, ownsStore = false) {
  const cats = makeCats();
  const stored = readStore();
  // 貓貓領養島改版：玩過舊版的人（島上本來就有 50 隻貓）第一次打開新版，島上清空、重新領養。
  // 舊的跳高、跑步成績和日記不刪，收進 before 存著；小魚金幣、島主卡、徽章都不動
  const legacy = !!stored.storySeen && stored.adoptV !== 1 && !hotData.records;
  if (legacy) {
    stored.before = { records: stored.records || [], race: stored.race || null, diaries: stored.diaries || [], at: Date.now() };
    stored.records = [];
    stored.race = null;
    stored.diaries = [];
  }
  let bridgeSeen = !legacy && stored.bridgeSeen !== false;
  let records = sanitizeRecords(hotData.records || stored.records, cats.length);
  let jumpCount = records.reduce((max, r) => Math.max(max, r.at), 0);
  // 跑步比賽的成績：每隻貓跑最快的那一次、第一名幾次（「重新比一次」會跟跳高一起清掉）
  let raceBoard = sanitizeRaceBoard(hotData.raceBoard || stored.race, cats.length);
  const sound = createSound(stored.sound !== false);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let focus = 'overview';
  let rankLevel = 'all';
  let rankKind = 'jump';
  let openCatIndex = null;
  let openIslandId = null;
  let holding = false;
  let toastTimer = 0;
  let resultTimer = 0;
  let coachOpen = false;
  let followingCoach = false;
  let learnOpen = false;
  let cardAction = null;

  // 學習數學島：貓寫好放在講桌上的作業、正在改的那一疊
  let homework = sanitizeHomework(stored.hw, performance.now(), cats.length);

  // 貓貓日記：舊到新排。島上一開始沒有貓，所以不再先放介紹用的日記，等領養的貓自己寫
  let diaries = sanitizeDiaries(hotData.diaries || stored.diaries, cats.length);
  let diarySeq = Math.max(diaries.reduce((max, d) => Math.max(max, d.id), 0), ...((stored.before && stored.before.diaries) || []).map((d) => (Number.isInteger(d.id) ? d.id : 0)), 0);
  const memories = new Map();
  let diaryPage = 0;
  let diaryOpen = false;
  let seenId = diarySeq;
  let newAfter = diarySeq;
  let unread = 0;

  // 島主卡：名字、累積的數字、徽章。舊存檔第一次升級時，用還留著的成績、改作業張數、掌印當起點
  const hadProfile = !!(hotData.profile || stored.profile);
  const profile = sanitizeProfile(hotData.profile || stored.profile, cats.length, {
    jumps: records.filter((r) => r.tong).length,
    ...sanitizeLearnStats(stored.learn),
    stamps: diaries.reduce((sum, d) => sum + d.paws, 0),
  });
  let match = readMatch(stored.goMatch, cats.length);
  if (match && !match.result && match.moves.length % 2) match = null;
  let parkedMatches = { ...stored.goParked };
  // 升級前就達標的徽章直接給，不用一次跳一大串提示
  if (!hadProfile) award(profile, dayKey());
  // 上次來是哪一天，回到島主之家時才知道有哪些新公告；markDay 會把它換成今天，要先記下來
  const previousDay = hadProfile ? profile.lastDay : '';
  markDay(profile, dayKey());
  const who = () => playerName(profile);
  const ownerLabel = () => `${who()}島主`;
  // 島上真的發生的大事，邊玩邊記，回到島主之家時報給島主聽
  let newsLog = sanitizeNews(stored.news);

  window.claude?.hot?.snapshot?.(() => ({ records, raceBoard, diaries, profile }));
  // 島主正在做的事：站在跳臺軟墊上自己跳、站在表演區舞臺上
  let ownerJumping = false;
  let ownerOnStage = false;
  // 在家看島：島主待在家裡，玩法回到原本的樣子（點島飛過去看、點貓看資料、跳臺按鈕讓貓跳）。只存在這臺
  let atHome = stored.stayHome === true;

  // 回家睡覺：開始睡（或上次補電）的時間，0 是醒著。只存在這臺；關掉網頁也照算，下次打開一次補齊
  let sleepAt = Number.isFinite(stored.sleepAt) && stored.sleepAt > 0 ? stored.sleepAt : 0;
  const asleep = () => sleepAt > 0;
  // 排行榜留在這臺裝置，破紀錄獎勵跟著島主卡。只在升級沒有 tops 的舊存檔時回填一次。
  const savedProfile = hotData.profile || stored.profile;
  if (!savedProfile?.tops?.cat) {
    for (const level of LEVEL_KEYS) {
      const top = topRecord(records, level);
      if (top) noteJumpTop(profile, 'cat', level, top.cm);
    }
  }

  // 第一次來的人先看島的故事，看過就不再跳出來
  let storySeen = !!stored.storySeen;

  // ---------- 貓貓領養島：島上的貓、開放的島 ----------
  // owned 是島上的貓（這臺加別臺領養的）。starter 是第一批正在挑的 3 隻（還沒按確定），
  // pending 是假扮成貓的人正在帶回來的貓，offer 是今天的 3 隻候選，introduced 是介紹過的島。這四個只存在這臺
  const owned = () => ownedCats(profile);
  let starter = sanitizeStarter(stored.starter, cats.length);
  let pending = sanitizePending(stored.pending, cats.length);
  // 今天的候選：存檔壞了（編號不對、重複、太多隻）就不用，重新抽今天的 3 隻
  const offerOk = (o) => !!o && o.day === dayKey() && Array.isArray(o.cats) && o.cats.length >= 1 && o.cats.length <= OFFER_COUNT
    && o.cats.every((i) => Number.isInteger(i) && i >= 0 && i < cats.length) && new Set(o.cats).size === o.cats.length;
  let offer = offerOk(stored.offer) ? { day: stored.offer.day, cats: stored.offer.cats.slice() } : null;
  let introduced = Array.isArray(stored.introduced)
    ? stored.introduced.filter((id) => Object.hasOwn(UNLOCK, id) || CONSTRUCTION.has(id))
    : (owned().length ? Object.keys(UNLOCK).filter((id) => owned().length >= UNLOCK[id]) : []);
  const opened = (id) => !(id in UNLOCK) || owned().length >= UNLOCK[id];
  // 每座島還要幾隻貓才開
  function needMap() {
    const n = owned().length;
    return Object.fromEntries(Object.keys(UNLOCK).map((id) => [id, Math.max(0, UNLOCK[id] - n)]));
  }

  function save(chess = match, ownerProfile = profile, goParked = parkedMatches) {
    return writeStore({
      records, race: raceBoard, sound: sound.on, diaries, diarySeeded: true, storySeen,
      // at 只在這個分頁計時，不存進 JSON，避免舊版當成日期補寫大量作業。
      hw: { ...homework, at: undefined },
      profile: ownerProfile, news: newsLog, stayHome: atHome, sleepAt, goMatch: matchRecord(chess), goParked,
      adoptV: 1, bridgeSeen, before: stored.before, starter, pending, offer, introduced,
    });
  }
  save();

  // ---------- 搖桿：跟著島主走的時候出現在左下角，推哪邊島主就往哪邊走（點地上走路照樣可以） ----------
  const stickPad = $('stick');
  const stickKnob = $('stick-knob');
  const stickHold = { id: null };
  function releaseStick() {
    if (stickHold.id !== null && stickPad.hasPointerCapture(stickHold.id)) stickPad.releasePointerCapture(stickHold.id);
    stickHold.id = null;
    stickKnob.style.transform = '';
    stickPad.classList.remove('is-on');
    scene.ownerStick(0, 0);
  }
  function syncStick() {
    const show = focus === 'owner' && !!profile.avatar && !atHome;
    if (!show && stickHold.id !== null) releaseStick();
    stickPad.hidden = !show;
  }
  function moveStick(event) {
    const rect = stickPad.getBoundingClientRect();
    const r = rect.width / 2;
    let x = (event.clientX - (rect.left + r)) / r;
    let y = (event.clientY - (rect.top + r)) / r;
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    stickKnob.style.transform = `translate(${(x * r * 0.55).toFixed(1)}px, ${(y * r * 0.55).toFixed(1)}px)`;
    scene.ownerStick(x, y);
  }
  stickPad.addEventListener('pointerdown', (event) => {
    if (stickHold.id !== null) return;
    event.preventDefault();
    sound.unlock();
    stickHold.id = event.pointerId;
    stickPad.setPointerCapture(event.pointerId);
    stickPad.classList.add('is-on');
    moveStick(event);
  });
  stickPad.addEventListener('pointermove', (event) => {
    if (event.pointerId === stickHold.id) moveStick(event);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => stickPad.addEventListener(name, (event) => {
    if (event.pointerId === stickHold.id) releaseStick();
  }));

  // 成績太多時只留每隻貓在每座跳臺的最佳，加上最近 1000 跳
  function prune() {
    if (records.length <= 4000) return;
    const keep = new Set(records.slice(-1000));
    LEVEL_KEYS.forEach((level) => bestPerCat(records, level).forEach((r) => keep.add(r)));
    records = records.filter((r) => keep.has(r));
  }

  const scene = createScene($('scene'), {
    models,
    cats,
    present: owned(),
    open: ISLANDS.filter((island) => opened(island.id)).map((island) => island.id),
    reducedMotion,
    hooks: {
      onJump,
      sound(name, islandId) {
        if (name === 'meow' || islandId === focus || (name === 'whistle' && followingCoach)) sound.play(name);
      },
      // 貓今天做過的事先記著，等牠去日記區寫
      event(index, data) {
        const list = memories.get(index) || [];
        list.push(data);
        if (list.length > 10) list.shift();
        memories.set(index, list);
      },
      diary: writeDiary,
      raceEnd(order, times = []) {
        if (!order.length) return;
        const { ownerIndex } = scene.raceView();
        const nameOf = (i) => (i === ownerIndex ? ownerLabel() : cats[i].name);
        newsLog = recordNews(newsLog, dayKey(), recordRaceNews(nameOf(order[0])));
        // 排行榜島的跑步排行只比貓貓，島主跑的不算
        const results = order
          .map((cat, k) => ({ cat, place: k + 1, tenths: Math.round((times[k] || 0) * 10) }))
          .filter((r) => r.cat !== ownerIndex && r.cat >= 0 && r.cat < cats.length && r.tenths > 0);
        if (!CHOIR_TEST && results.length) raceBoard = addRaceResult(raceBoard, results);
        save();
        refreshBoards();
        const place = order.indexOf(ownerIndex);
        const won = place >= 0 ? raceReward(place + 1) : 0;
        if (place >= 0) {
          bump(profile, 'races');
          if (place < 3) bump(profile, 'raceTop3');
          track('race_finish', { result: place < 3 ? 'top3' : 'other' });
        }
        if (won) gotCoins(won);
        if (focus !== 'track') return;
        showToast('比賽結束！', place >= 0 ? `你跑了第 ${place + 1} 名，拿到 ${won} 個小魚金幣` : `第一名是${nameOf(order[0])}`);
      },
      ownerJump({ level, cm, perfect }) {
        // 跟島主自己在這座跳臺跳過最高的那一次比
        const grade = jumpGrade(jumpTop(profile, 'own', level), cm, perfect);
        noteJumpTop(profile, 'own', level, cm);
        const won = jumpReward(level, grade);
        showResult(`${ownerLabel()}跳了 ${cm} 公分${perfect ? '，完美跳！' : '！'}`, `${grade === 'record' ? '破了自己的紀錄！' : ''}${coinNote(won)}`);
        if (grade === 'record') sound.play('record');
        track('owner_jump', { level, cm, perfect: perfect ? 'yes' : 'no', record: grade === 'record' ? 'own' : 'none' });
        if (perfect) {
          bump(profile, 'perfect');
          if (level === 'high') bump(profile, 'perfectHigh');
        }
        if (won) gotCoins(won);
        else tallied();
      },
    },
  });

  scene.setOpen(needMap());
  scene.adoptAway(!!pending);

  // ---------- 一跳到最高點：記成績、更新排行榜、破紀錄就慶祝 ----------
  function onJump(info) {
    if (CHOIR_TEST) return;
    const judge = judgeJump(records, info);
    // 小魚金幣看的「破紀錄」：比這座跳臺以前最高的那一次還高（貓自己跳的也算進紀錄）
    const grade = jumpGrade(jumpTop(profile, 'cat', info.level), info.cm, info.perfect);
    noteJumpTop(profile, 'cat', info.level, info.cm);
    const won = info.tong ? jumpReward(info.level, grade) : 0;
    jumpCount += 1;
    records.push({ cat: info.cat, level: info.level, cm: info.cm, tong: !!info.tong, at: jumpCount });
    prune();
    save();
    refreshBoards();
    const name = cats[info.cat].name;
    const level = LEVELS[info.level];
    if (info.tong) {
      track('tong_jump', {
        level: info.level, cm: info.cm, perfect: info.perfect ? 'yes' : 'no',
        record: judge.island ? 'island' : judge.platform ? 'platform' : judge.personal ? 'personal' : 'none',
      });
      let note = '';
      if (judge.island && !judge.first) note = '全島新紀錄！';
      else if (judge.platform) note = `${level.short}跳臺新紀錄！`;
      else if (judge.personal) note = '牠自己的新紀錄！';
      showResult(`${name}跳了 ${info.cm} 公分${info.perfect ? '，完美跳！' : '！'}`, `${note}${coinNote(won)}`);
      if (judge.island || judge.platform) sound.play('record');
    }
    const islandRecord = judge.island && !judge.first && records.length > 3;
    if (islandRecord) {
      newsLog = recordNews(newsLog, dayKey(), recordJumpNews(name, level.name, info.cm));
      save();
      if (focus !== 'overview' && (!info.tong || info.platform !== focus) && !document.querySelector('.card:not([hidden])')) {
        showToast('全島新紀錄！', `${name}在${level.name}跳了 ${info.cm} 公分`);
      }
      if (!info.tong && info.platform === focus) sound.play('record');
    }
    if (info.tong) {
      bump(profile, 'jumps');
      if (info.perfect) bump(profile, 'perfect');
      if (info.perfect && info.level === 'high') bump(profile, 'perfectHigh');
      if (islandRecord) bump(profile, 'records');
      profile.bestCm = Math.max(profile.bestCm, info.cm);
      if (won) gotCoins(won);
      else tallied();
    }
    return judge;
  }

  // ---------- 島主卡：累積數字變了就看有沒有新徽章，存起來 ----------
  const badgeQueue = [];
  let badgeTimer = 0;
  let newBadges = 0;

  function tallied() {
    // 頁面開著過了半夜，下一次動作就算新的一天
    markDay(profile, dayKey());
    const fresh = award(profile, dayKey());
    save();
    if (fresh.length) announceBadges(fresh);
    if (!$('profile-card').hidden) renderProfile();
    renderWallet();
    scheduleSync();
  }

  function tally(key) {
    bump(profile, key);
    tallied();
  }

  // ---------- 島主的電和小魚金幣 ----------
  const wallet = $('wallet');
  function renderWallet() {
    const p = power(profile);
    $('wallet-power').textContent = String(p);
    $('wallet-coins').textContent = String(coins(profile));
    wallet.classList.toggle('is-low', p < POWER_COST.low);
    wallet.setAttribute('aria-label', `島主的電 ${p} 個，小魚金幣 ${coins(profile)} 個，按一下去貓貓商店`);
    if (!$('shop-card').hidden) renderShop();
    if (!$('home-card').hidden) renderSleep();
    if (!$('adopt-card').hidden && adoptAsk === null) renderAdopt();
    syncPlayable();
  }
  // 錢包下面冒一下「＋10」這種小字
  function walletPop(text, minus = false) {
    const pop = el('span', `wallet-pop${minus ? ' wallet-pop--minus' : ''}`, text);
    pop.setAttribute('aria-hidden', 'true');
    wallet.querySelectorAll('.wallet-pop').forEach((old) => old.remove());
    if ($('dock').hidden) wallet.append(pop);
    setTimeout(() => pop.remove(), 1900);
    wallet.classList.remove('is-bump');
    void wallet.offsetWidth;
    wallet.classList.add('is-bump');
  }
  const coinNote = (won) => (won ? `拿到 ${won} 個小魚金幣` : '');
  function gotCoins(amount) {
    earnCoins(profile, amount);
    walletPop(`小魚金幣 ＋${amount}`);
    tallied();
  }
  // 這座島玩一次要幾個電（不用電的島是 0）
  const costOf = (id) => POWER_COST[id] || 0;
  // 電不夠、或島主在睡覺：玩家按不了跳臺，貓就自己跳，不會一直排隊等
  function syncPlayable() {
    scene.setUserCanJump(!asleep() && power(profile) >= costOf(focus));
  }
  // 要用電的遊戲開始前先問：可以玩就回傳 true（還沒扣）；不行就跳提示
  function canPlay(id) {
    if (asleep()) {
      showToast('島主正在睡覺', '回島主之家按「起床」，才可以玩');
      return false;
    }
    const cost = costOf(id);
    const have = power(profile);
    if (have >= cost) return true;
    track('power_short', { what: id });
    showToast('電不夠了！', `要 ${cost} 個電，現在有 ${have} 個。去商店買吃的，或回家睡覺`);
    return false;
  }
  function spendPower(id) {
    const cost = costOf(id);
    if (!cost || !usePower(profile, cost)) return;
    walletPop(`⚡ −${cost}`, true);
    tallied();
  }

  function currentMatch() {
    return opened('go') && match && owned().includes(match.cat) ? match : null;
  }

  function commitMatch(next, { cost = 0, reward = 0 } = {}) {
    if (cardAction?.kind === 'restore') return '正在找島主卡，等一下再下棋。';
    // 棋局與錢包用同一份存檔。失敗時繼續顯示上一個成功存下來的盤面。
    const nextProfile = { ...profile, counts: { ...profile.counts }, earned: { ...profile.earned } };
    if (cost && !usePower(nextProfile, cost)) return '電不夠了，去商店買吃的，或回家睡覺。';
    if (reward) earnCoins(nextProfile, reward);
    const today = dayKey();
    markDay(nextProfile, today);
    const badges = award(nextProfile, today);
    if (!save(next, nextProfile)) return '這一步存不下來，請允許網站儲存資料後再試一次。';
    match = next;
    Object.assign(profile, nextProfile);
    if (cost) walletPop('⚡ −' + cost, true);
    if (reward) walletPop('小魚金幣 ＋' + reward);
    if (badges.length) announceBadges(badges);
    renderWallet();
    scheduleSync();
    return '';
  }

  function startBoardMatch(cat) {
    if (!opened('go') || !owned().includes(cat)) return '請選一隻你已領養的貓貓。';
    if (!ownsStore) return '這個瀏覽器目前不能安全儲存對局。圍棋課仍然可以上。';
    if (asleep()) return '島主正在睡覺，起床後再來下棋。';
    if (currentMatch() && !currentMatch().result) return '這一局還沒下完。';
    const next = readMatch({ id: crypto.randomUUID(), cat, moves: [] }, cats.length);
    return commitMatch(next, { cost: costOf('go') });
  }

  function playBoardMove(id, point) {
    const active = currentMatch();
    if (!ownsStore || !active || active.id !== id || active.result) return '這一局已經結束。';
    if (asleep()) return '島主正在睡覺，起床後可以繼續下棋。';
    let next = addMove(active, point);
    if (next.error) return {
      occupied: '這裡下不了，請選一個空點。',
      suicide: '這個位置沒有氣，也吃不到對手的棋子。',
      ko: '這一步會重現剛才的棋盤，請先下在其他地方。',
    }[next.error];
    // 島主和貓的回合同時存下，切到別的島也不會留下正在等待的動作。
    if (!next.result) next = addMove(next, catMove(next));
    return commitMatch(next, { reward: next.result === 'win' ? WIN_COINS : 0 });
  }
  wallet.addEventListener('click', () => {
    if (focus === 'shop' && $('shop-card').hidden) openShop();
    else if (focus !== 'shop') goIsland('shop');
    else closeCards();
  });

  // ---------- 貓貓商店：用小魚金幣買吃的、喝的，買了馬上補電 ----------
  function renderShop() {
    const have = coins(profile);
    $('shop-power').textContent = String(power(profile));
    $('shop-coins').textContent = String(have);
    document.querySelectorAll('#shop-list .shop-buy').forEach((button) => {
      const item = SHOP_ITEMS.find((i) => i.id === button.dataset.item);
      button.classList.toggle('is-short', have < item.price || power(profile) >= POWER_MAX);
    });
  }
  $('shop-list').replaceChildren(...SHOP_ITEMS.map((item) => {
    const li = el('li', 'shop-item');
    li.append($(`shop-icon-${item.id}`).content.cloneNode(true));
    const body = el('div');
    body.append(el('p', 'shop-item__name', item.name), el('p', 'shop-item__gain', `補 ${item.power} 個電`));
    const button = el('button', 'sticker sticker--solid shop-buy');
    button.type = 'button';
    button.dataset.item = item.id;
    button.setAttribute('aria-label', `買${item.name}，${item.price} 個小魚金幣，補 ${item.power} 個電`);
    button.append($('coin-icon').content.cloneNode(true), el('b', '', String(item.price)), '買');
    button.addEventListener('click', () => buy(item.id, button));
    li.append(body, button);
    return li;
  }));
  function shopSay(text) {
    $('shop-msg').textContent = text;
  }
  function buy(id, button) {
    sound.unlock();
    const before = power(profile);
    const result = buyItem(profile, id);
    const item = result.item;
    if (!result.ok) {
      button.classList.remove('is-nope');
      void button.offsetWidth;
      button.classList.add('is-nope');
      track('shop_buy', { what: id, result: result.reason === 'coins' ? 'no_coins' : 'full' });
      if (result.reason === 'coins') shopSay(`小魚金幣不夠。${item.name}要 ${item.price} 個金幣，現在有 ${coins(profile)} 個。`);
      else if (result.reason === 'full') shopSay('電是滿的，現在不用買東西。');
      return;
    }
    sound.play('pop');
    sound.play(item.verb === '吃' ? 'munch' : 'gulp');
    scene.shopSay(`${item.name}來了！`, true);
    // 島主當場吃掉、喝掉；商品的圖也被咬幾口
    scene.ownerEat(id);
    const icon = button.closest('.shop-item').querySelector('.shop-item__icon');
    icon.classList.remove('is-eaten', 'is-drunk');
    void icon.getBoundingClientRect();
    icon.classList.add(item.verb === '吃' ? 'is-eaten' : 'is-drunk');
    // 手機上卡片會蓋住島主：鏡頭讓出卡片的位置
    if (focus === 'shop') scene.focus('shop', insets());
    track('shop_buy', { what: id, result: 'ok' });
    walletPop(`⚡ ＋${result.gained}`);
    shopSay(result.gained < item.power
      ? `${item.verb}了${item.name}，電補滿了！（${before} 個變 ${power(profile)} 個）`
      : `${item.verb}了${item.name}，補了 ${result.gained} 個電！（${before} 個變 ${power(profile)} 個）`);
    tallied();
  }
  function openShop() {
    closeCards();
    shopSay('');
    renderShop();
    $('shop-card').hidden = false;
    $('shop-card').scrollTop = 0;
    scene.shopSay('歡迎光臨！');
    track('shop_open');
  }

  // ---------- 回家睡覺：每 1 分鐘補 1 個電，補到 30 個；睡覺的時候不能玩要用電的遊戲 ----------
  function renderSleep() {
    const sleeping = asleep();
    $('sleep-box').hidden = !sleeping;
    $('home-actions').hidden = sleeping;
    $('home-change').hidden = sleeping || !profile.avatar;
    if (!sleeping) return;
    const have = power(profile);
    $('sleep-power').textContent = String(have);
    $('sleep-title').textContent = have >= POWER_MAX ? '電補滿了！' : `${ownerLabel()}正在睡覺`;
    $('sleep-note').textContent = have >= POWER_MAX
      ? '可以起床出門玩了。'
      : `每 1 分鐘補 1 個電，再睡 ${POWER_MAX - have} 分鐘就滿了。關掉網頁也照算。`;
  }
  // 把睡著這段時間的電補上；回傳補了幾個
  function sleepTick() {
    if (!asleep()) return 0;
    const result = sleepGain(profile, sleepAt, Date.now());
    const moved = result.sleepAt !== sleepAt;
    sleepAt = result.sleepAt;
    if (result.gained) {
      walletPop(`⚡ ＋${result.gained}`);
      tallied();
      if (power(profile) >= POWER_MAX) showToast('電補滿了！', '回島主之家按「起床」，就可以出門玩');
    } else if (moved) {
      save();
    }
    return result.gained;
  }
  function goSleep() {
    if (asleep()) return;
    if (!scene.ownerSleep(true)) {
      showToast('等一下再睡', '島主正在比賽或跳到一半');
      return;
    }
    sleepAt = Date.now();
    atHome = true;
    ownerJumping = false;
    ownerOnStage = false;
    save();
    syncOwnerButtons();
    updateNav();
    renderWallet();
    track('owner_sleep');
  }
  function wakeUp() {
    if (!asleep()) return;
    sleepTick();
    track('owner_wake', { result: power(profile) >= POWER_MAX ? 'full' : 'early' });
    sleepAt = 0;
    scene.ownerSleep(false);
    save();
    renderWallet();
    showToast('起床了！', `現在有 ${power(profile)} 個電`);
  }
  $('home-sleep').addEventListener('click', () => {
    sound.unlock();
    firstVisit = false;
    goSleep();
    renderHome();
    $('home-card').scrollTop = 0;
  });
  $('home-wake').addEventListener('click', () => {
    sound.unlock();
    wakeUp();
    renderHome();
  });

  function see(key, value) {
    if (addSeen(profile, key, value)) tallied();
  }

  function announceBadges(list) {
    badgeQueue.push(...list);
    if ($('profile-card').hidden) newBadges += list.length;
    updateProfileBadge();
    nextBadge();
  }

  // 一次一個，正在顯示別的提示（例如全島新紀錄）就等它結束
  function nextBadge() {
    if (badgeTimer || !badgeQueue.length) return;
    const wait = (ms) => {
      badgeTimer = setTimeout(() => {
        badgeTimer = 0;
        nextBadge();
      }, ms);
    };
    if (!$('toast').hidden) {
      wait(500);
      return;
    }
    const badge = badgeQueue.shift();
    showToast(`拿到徽章：${badge.title}`, badge.text);
    // 還沒點過畫面就不出聲，不然聲音會排到第一次點擊才一起響
    if (!navigator.userActivation || navigator.userActivation.hasBeenActive) sound.play('record');
    wait(3600);
  }

  function updateProfileBadge() {
    const badge = $('profile-badge');
    badge.hidden = newBadges === 0;
    badge.textContent = String(newBadges);
    badge.setAttribute('aria-label', `${newBadges} 個新徽章`);
  }

  // 名字會出現在哪裡都由這裡換：工具列、招牌下面、改作業的標題、排行榜的說明
  function applyName() {
    $('profile-label').textContent = profile.name || '島主卡';
    $('plate-sub').textContent = CHOIR_TEST ? '試玩・' + owned().length + ' 隻貓' : PREVIEW ? '圍棋測試・' + PREVIEW_CATS[PREVIEW_CASE] + ' 隻貓'
      : profile.name ? `島主：${profile.name}` : '領養貓貓，一起玩的島';
    scene.setOwnerName(who());
    scene.setOwnerLook(profile.avatar);
    markLooks();
    $('learn-title').textContent = `${who()}老師改作業`;
    // 改好的作業蓋島主名字的第一個字（還沒取名字就是「桐」）
    $('sheet-seal').textContent = stampChar(profile);
    $('rank-note').textContent = rankNote();
    $('help-who').textContent = profile.name ? `島主${profile.name}` : '這座島的島主';
  }

  let profileEditing = false;
  // 第一次取完名字會留在島主卡（要看到島主暗號），關掉卡片才回到島主之家
  let homeAfterProfile = false;
  // 預留文字的字也要選對讀音（量詞「個」）
  $('profile-input').placeholder = zhuyin(`最多 ${NAME_MAX} 個字`);

  // asking：第一次問名字（問過一次就不再跳出來）
  function openProfile(asking = false) {
    closeCards();
    if (asking) {
      profile.asked = true;
      save();
    }
    profileEditing = asking;
    newBadges = 0;
    updateProfileBadge();
    renderProfile();
    $('profile-card').hidden = false;
    $('profile-card').scrollTop = 0;
  }

  const PROFILE_STATS = [
    ['島主的電', () => power(profile), '個'],
    ['小魚金幣', () => coins(profile), '個'],
    ['賺過的金幣', () => total(profile, 'coinsIn'), '個'],
    ['完美跳', () => total(profile, 'perfect'), '次'],
    ['幫貓貓跳', () => total(profile, 'jumps'), '次'],
    ['跳最高', () => bestCm(profile), '公分'],
    ['改作業', () => total(profile, 'graded'), '張'],
    ['點過的貓', () => seenCount(profile, 'cats'), '隻'],
    ['來島上', () => total(profile, 'days'), '天'],
  ];

  function renderProfile() {
    $('profile-go-home').hidden = !homeAfterProfile || profileEditing;
    $('profile-title').textContent = profileEditing && !profile.name ? '你的島主卡' : `${who()}的島主卡`;
    $('profile-form').hidden = !profileEditing;
    $('profile-rename').hidden = profileEditing;
    if (profileEditing) {
      const input = $('profile-input');
      if (document.activeElement !== input) input.value = profile.name;
      $('profile-save').disabled = !cleanName(input.value);
      $('profile-skip').textContent = profile.name ? '先不改' : '繼續當桐桐';
    }
    renderCloud();
    $('profile-stats').replaceChildren(...PROFILE_STATS.map(([label, value, unit]) => {
      const tile = el('div', 'stat-tile');
      const number = el('b', '', String(value()));
      number.append(el('small', '', unit));
      tile.append(el('span', '', label), number);
      return tile;
    }));
    const earnedCount = BADGES.filter((b) => profile.earned[b.id]).length;
    $('profile-count').textContent = `徽章 ${earnedCount}／${BADGES.length}`;
    $('profile-badges').replaceChildren(...BADGE_GROUPS.flatMap((group) => [
      el('h3', 'badge-group', group.title),
      ...BADGES.filter((b) => b.group === group.id).map(badgeRow),
    ]));
  }

  function badgeRow(badge) {
    const day = profile.earned[badge.id];
    const row = el('div', `badge${day ? ' is-earned' : ''}`);
    row.append($('badge-paw').content.cloneNode(true));
    const body = el('div', 'badge__body');
    body.append(el('p', 'badge__title', badge.title), el('p', 'badge__text', badge.text));
    if (day) {
      body.append(el('p', 'badge__day', `${earnedDayText(day)}拿到`));
    } else if (badge.goal > 1) {
      const value = Math.min(statValue(profile, badge.stat), badge.goal);
      const bar = el('div', 'badge__bar');
      const fill = el('i');
      fill.style.width = `${(value / badge.goal) * 100}%`;
      bar.append(fill);
      body.append(bar, el('p', 'badge__day', `${value}／${badge.goal}`));
    }
    row.append(body);
    return row;
  }

  $('profile-open').addEventListener('click', () => {
    if ($('profile-card').hidden) openProfile();
    else closeCards();
  });
  $('profile-rename').addEventListener('click', () => {
    profileEditing = true;
    renderProfile();
    $('profile-input').focus();
  });
  $('profile-input').addEventListener('input', () => {
    $('profile-save').disabled = !cleanName($('profile-input').value);
  });
  $('profile-skip').addEventListener('click', () => {
    profileEditing = false;
    renderProfile();
    sound.play('pop');
  });
  $('profile-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = cleanName($('profile-input').value);
    if (!name) return;
    profile.name = name;
    profile.nameAt = Date.now();
    profileEditing = false;
    $('profile-input').blur();
    save();
    applyName();
    renderProfile();
    if (!$('learn-card').hidden) renderLearn();
    sound.play('stamp');
    showToast(`${name}，歡迎來到貓貓島！`, '貓貓記住你的名字了');
    if (profile.cloud.code) scheduleSync(0);
    else linkCloud();
  });

  // ---------- 島主的樣子 ----------
  function markLooks() {
    document.querySelectorAll('.look-btn').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.look === profile.avatar)));
  }

  function setLook(look) {
    const first = !profile.avatar;
    profile.avatar = look;
    profile.avatarAt = Date.now();
    scene.setOwnerLook(look);
    markLooks();
    syncOwnerButtons();
    save();
    scheduleSync(0);
    sound.play('stamp');
    if (!$('home-card').hidden) renderHome();
    if (first) showToast('這就是你了！', '點地上就走過去，點貓貓可以聊天');
  }

  // 島主卡和島主之家都放一排按鈕，內容從同一份範本抄
  ['profile-looks', 'home-looks'].forEach((id) => {
    const box = $(id);
    box.append($('look-template').content.cloneNode(true));
    box.querySelectorAll('.look-btn').forEach((button) => button.addEventListener('click', () => setLook(button.dataset.look)));
  });
  $('profile-looks').querySelectorAll('.look-btn').forEach((button) => button.setAttribute('tabindex', '0'));

  // ---------- 島主暗號：存到雲端，換裝置或資料不見都找得回來 ----------
  // 平常只存在這臺裝置；有暗號之後，動作停下來 20 秒、或離開頁面時送一次。連不上就先記在本機，等一下再試
  let cloudState = 'idle';
  let syncTimer = 0;
  let syncFlight = null;
  let lastSent = '';
  $('cloud-input').placeholder = zhuyin('例如 K7MP-3XQ2');

  function newDeviceId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // 用 text/plain 送，瀏覽器不用先問一次 CORS，關分頁時也送得出去。連不上回 status 0
  async function cloudPost(path, body, keepalive = false) {
    if (!CLOUD_API) return { status: 0, body: {} };
    try {
      const res = await fetch(`${CLOUD_API}${path}`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), keepalive });
      return { status: res.status, body: await res.json().catch(() => ({})) };
    } catch {
      return { status: 0, body: {} };
    }
  }

  function setCloudState(state) {
    cloudState = state;
    if (!$('profile-card').hidden) renderCloud();
  }

  // 收到別臺裝置合起來的資料：畫面上的數字、名字、徽章跟著更新
  function receiveOthers(others) {
    const before = owned().length;
    const renamed = applyRemote(profile, sanitizeDeviceData(others, cats.length));
    const fresh = award(profile, dayKey());
    save();
    renderCloudProgress(before, renamed, fresh);
  }

  function renderCloudProgress(before, renamed, fresh) {
    // 別臺裝置領養的貓也搬來這臺的島上
    if (owned().length > before) setTimeout(() => catsChanged(before), 0);
    if (renamed) applyName();
    renderWallet();
    if (fresh.length) announceBadges(fresh);
    if (!$('profile-card').hidden) renderProfile();
    if (!$('learn-card').hidden) renderLearn();
  }

  function scheduleSync(delay = SYNC_DELAY) {
    if (!profile.cloud.code) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncNow(), delay);
  }

  function syncNow({ keepalive = false, force = false, action = null } = {}) {
    const owner = profile.cloud;
    if (!owner.code || syncFlight || (cardAction?.kind === 'restore' && action !== cardAction)) return;
    if (!owner.deviceId) owner.deviceId = newDeviceId();
    const { code, deviceId } = owner;
    const data = ownData(profile);
    const sent = JSON.stringify(data);
    if (sent === lastSent && !force) return;
    clearTimeout(syncTimer);
    const flight = cloudPost('/sync', { code, deviceId, data }, keepalive).then((res) => {
      if (profile.cloud !== owner) return false;
      if (res.status === 200 && res.body?.others?.counts) {
        lastSent = sent;
        receiveOthers(res.body.others);
        setCloudState('saved');
        if (JSON.stringify(ownData(profile)) !== lastSent) scheduleSync();
        return true;
      }
      setCloudState(res.status === 404 ? 'missing' : 'offline');
      if (res.status !== 404) scheduleSync(60000);
      return false;
    }).finally(() => {
      syncFlight = null;
    });
    syncFlight = flight;
    return flight;
  }

  // 開一張新卡：這臺裝置到現在累積的都帶上去
  async function linkCloud() {
    if (profile.cloud.code || cardAction) return;
    const owner = profile.cloud;
    const action = { kind: 'link' };
    cardAction = action;
    setCloudState('saving');
    const deviceId = owner.deviceId || newDeviceId();
    const sent = JSON.stringify(ownData(profile));
    const res = await cloudPost('/players', { deviceId, data: JSON.parse(sent) });
    if (cardAction !== action) return;
    cardAction = null;
    if (profile.cloud !== owner) return;
    const code = res.status === 200 ? normalizeCode(res.body.code) : '';
    if (!code) {
      setCloudState('offline');
      return;
    }
    const next = { ...profile, cloud: { code, deviceId } };
    if (!save(match, next)) {
      setCloudState('storage');
      return;
    }
    Object.assign(profile, next);
    lastSent = sent;
    setCloudState('saved');
    if (!$('profile-card').hidden) renderProfile();
    if (JSON.stringify(ownData(profile)) !== lastSent) scheduleSync();
  }

  const CLOUD_STATUS = {
    idle: '',
    saving: '正在存到島上的資料庫…',
    saved: '已經存好了。',
    offline: '現在連不上，數字還記在這臺裝置上，等一下會再試。',
    missing: '島上的資料庫找不到這組暗號，數字還記在這臺裝置上。',
    storage: '這臺裝置存不下島主卡，請允許網站儲存資料後再試一次。',
  };

  function renderCloud() {
    const code = profile.cloud.code;
    $('cloud-has').hidden = !code;
    $('cloud-none').hidden = !!code || profileEditing;
    $('cloud-code').textContent = formatCode(code);
    const status = code || cloudState !== 'saved' ? CLOUD_STATUS[cloudState] : '';
    $('cloud-status').hidden = !status;
    $('cloud-status').textContent = status;
    $('cloud-switch-note').hidden = !code;
    $('cloud-switch-note').textContent = code
      ? `這臺裝置現在是${who()}的卡。換過去之後，輸入原本的暗號 ${formatCode(code)} 還能換回來，先記下來喔。`
      : '';
  }

  function closeRestore() {
    if (cardAction?.kind === 'restore') {
      cardAction = null;
      scheduleSync();
    }
    $('cloud-restore').hidden = true;
    $('cloud-restore-open').hidden = false;
    $('cloud-error').hidden = true;
    $('cloud-input').value = '';
    $('cloud-find').disabled = false;
  }

  function restoreError(text) {
    $('cloud-error').textContent = text;
    $('cloud-error').hidden = false;
    $('cloud-find').disabled = false;
  }

  // 輸入暗號找回卡：先不帶資料問一次，暗號對了才動這臺裝置的存檔
  async function restoreCard(raw) {
    if (cardAction?.kind === 'restore') return;
    if (cardAction) {
      restoreError('正在存新的島主卡，等一下再試一次。');
      return;
    }
    const code = normalizeCode(raw);
    if (!code) {
      restoreError('暗號是 8 碼英文字母和數字，再看一次有沒有打錯。');
      return;
    }
    if (code === profile.cloud.code) {
      closeRestore();
      showToast('這就是你現在的卡', '不用再找一次');
      return;
    }
    const action = { kind: 'restore' };
    cardAction = action;
    $('cloud-find').disabled = true;
    const owner = profile.cloud;
    const switching = !!owner.code;
    const deviceId = owner.deviceId || newDeviceId();
    try {
      if (!owner.deviceId) {
        owner.deviceId = deviceId;
        if (!save()) {
          owner.deviceId = '';
          restoreError('這臺裝置存不下島主卡，請允許網站儲存資料後再試一次。');
          return;
        }
      }
      const res = await cloudPost('/sync', { code, deviceId });
      if (cardAction !== action || profile.cloud !== owner) return;
      if (res.status === 404) {
        restoreError('找不到這組暗號，再看一次有沒有打錯。');
        return;
      }
      if (res.status !== 200 || !res.body?.others?.counts) {
        restoreError('現在連不上，等一下再試一次。');
        return;
      }
      let nextMatch = match;
      let nextParked = parkedMatches;
      if (switching) {
        nextMatch = null;
        // 棋盤只存本機。換回原本的卡時，繼續同一局。
        const unfinished = match && !match.result;
        if (unfinished || Object.keys(parkedMatches).length) {
          if (!crypto.subtle) {
            restoreError('這臺裝置暫時無法保存棋局，請稍後再換卡。');
            return;
          }
          const [from, to] = await Promise.all([cardMatchKey(owner.code), cardMatchKey(code)]);
          if (cardAction !== action || profile.cloud !== owner) return;
          nextParked = { ...parkedMatches };
          nextMatch = readMatch(nextParked[to], cats.length);
          if (nextMatch && (nextMatch.result || nextMatch.moves.length % 2)) nextMatch = null;
          delete nextParked[to];
          if (unfinished) nextParked[from] = matchRecord(match);
        }
        if (syncFlight) await syncFlight;
        if (cardAction !== action || profile.cloud !== owner) return;
        // 舊卡有新進度時補送一次。必須等雲端確認最新的進度才換卡。
        let saved = await syncNow({ force: true, action });
        if (cardAction !== action || profile.cloud !== owner) return;
        if (saved && JSON.stringify(ownData(profile)) !== lastSent) {
          saved = await syncNow({ force: true, action });
          if (cardAction !== action || profile.cloud !== owner) return;
        }
        if (!saved || JSON.stringify(ownData(profile)) !== lastSent) {
          restoreError('原本的島主卡還沒存好，這臺的進度還在，等一下再試一次。');
          return;
        }
      }

      // 先確認新卡接受這臺裝置。只登記裝置，舊卡的進度不會送到新卡。
      const target = await cloudPost('/sync', { code, deviceId, restore: true, data: {} });
      if (cardAction !== action || profile.cloud !== owner) return;
      if (target.status === 409) {
        restoreError('這張島主卡的裝置名額已滿，這臺的進度還在。');
        return;
      }
      if (target.status !== 200 || !target.body?.mine?.counts || !target.body?.others?.counts) {
        restoreError('新卡還沒存好，這臺的進度還在，等一下再試一次。');
        return;
      }
      if (switching && JSON.stringify(ownData(profile)) !== lastSent) {
        restoreError('原本的島主卡還沒存好，這臺的進度還在，等一下再試一次。');
        scheduleSync();
        return;
      }
      const today = dayKey();
      const mine = sanitizeDeviceData(target.body.mine, cats.length);
      const next = switching
        ? sanitizeProfile({ ...mine, firstDay: today, lastDay: today }, cats.length)
        : { ...profile, ...mergeOwn(ownData(profile), mine) };
      next.asked = true;
      next.cloud = { code, deviceId };
      const previousCats = owned();
      const before = switching ? 0 : previousCats.length;
      applyRemote(next, sanitizeDeviceData(target.body.others, cats.length));
      const fresh = award(next, today);
      if (!save(nextMatch, next, nextParked)) {
        restoreError('這臺裝置存不下島主卡，請允許網站儲存資料後再試一次。');
        return;
      }
      Object.assign(profile, next);
      match = nextMatch;
      parkedMatches = nextParked;
      lastSent = '';
      profileEditing = false;
      cardAction = null;
      closeRestore();
      // 換卡已成功存入本機。舊卡的貓可能仍在排隊、比賽或被跟隨，不能只藏起模型。
      // 只有新卡少了原有島民時才重建場景。重新開島會用新卡做首次同步。
      if (switching) {
        const current = new Set(owned());
        if (previousCats.some((index) => !current.has(index))) {
          location.reload();
          return;
        }
      }
      if (!$('board-card').hidden) closeCards();
      renderCloudProgress(before, true, fresh);
      if (switching) {
        scene.setOpen(needMap());
        updateNav();
      }
      syncOwnerButtons();
      setCloudState('saving');
      renderProfile();
      sound.play('stamp');
      showToast('找回來了！', `${who()}，歡迎回來`);
      syncNow({ force: true });
    } finally {
      if (cardAction === action) {
        cardAction = null;
        $('cloud-find').disabled = false;
      }
    }
  }

  $('cloud-get').addEventListener('click', () => {
    sound.unlock();
    linkCloud();
  });
  $('cloud-restore-open').addEventListener('click', () => {
    $('cloud-restore').hidden = false;
    $('cloud-restore-open').hidden = true;
    $('cloud-input').focus();
  });
  $('cloud-cancel').addEventListener('click', closeRestore);
  $('cloud-restore').addEventListener('submit', (event) => {
    event.preventDefault();
    $('cloud-error').hidden = true;
    restoreCard($('cloud-input').value);
  });
  $('cloud-copy').addEventListener('click', async () => {
    const label = $('cloud-copy');
    try {
      await navigator.clipboard.writeText(formatCode(profile.cloud.code));
      label.textContent = '複製好了';
    } catch {
      label.textContent = '請手抄下來';
    }
    setTimeout(() => {
      label.textContent = '複製';
    }, 2500);
  });
  // 離開頁面時把還沒送的補送出去
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) syncNow({ keepalive: true });
  });
  window.addEventListener('pagehide', () => syncNow({ keepalive: true }));

  function refreshBoards() {
    if (CHOIR_TEST) return;
    const top = leaderboard(records, 'all', 10);
    const best = {};
    LEVEL_KEYS.forEach((key) => {
      const r = topRecord(records, key);
      if (r) best[key] = { cm: r.cm, name: cats[r.cat].name };
    });
    scene.updateBoard({
      // 排行榜島還沒開，貓就不會去站頒獎臺
      champions: opened('rank') ? top.slice(0, 3).map((r) => r.cat) : [],
      best,
      top: top.slice(0, 5).map((r) => ({ name: cats[r.cat].name, cm: r.cm, level: r.level })),
      raceTop: raceLeaderboard(raceBoard, 5).map((r) => ({ name: cats[r.cat].name, sec: secondsText(r.best) })),
    });
    renderMini(top);
    if (!$('rank-card').hidden) renderRank();
    if (openCatIndex !== null) renderCat();
    renderDockBest();
  }

  function renderMini(top) {
    const list = $('mini-list');
    list.replaceChildren();
    top.slice(0, 3).forEach((r) => {
      const li = el('li', 'mini-row');
      li.append(el('span', `medal medal--${r.rank}`, String(r.rank)), el('span', 'mini-row__name', cats[r.cat].name));
      const cm = el('span', 'mini-row__cm', String(r.cm));
      cm.append(el('small', '', '公分'));
      li.append(cm);
      list.append(li);
    });
    $('mini-empty').hidden = top.length > 0;
  }

  // ---------- 導覽 ----------
  const nav = $('island-nav');
  const navButtons = NAV.map((item) => {
    const button = el('button', `sticker nav-chip${item.level ? ` nav-chip--${item.level}` : ''}`);
    button.type = 'button';
    button.dataset.island = item.id;
    button.setAttribute('aria-pressed', 'false');
    if (item.level) button.append(el('span', 'nav-chip__stars', starsText(item.level)));
    button.append(el('span', 'nav-chip__name', item.label));
    // 還沒開放的島：鈕上加一個鎖和還要幾隻貓
    if (item.id in UNLOCK || CONSTRUCTION.has(item.id)) {
      const need = el('small', 'nav-chip__need');
      need.hidden = true;
      button.append(need);
    }
    if (item.id === 'diary') {
      const badge = el('span', 'nav-chip__badge');
      badge.id = 'diary-badge';
      badge.hidden = true;
      button.append(badge);
    }
    button.addEventListener('click', () => {
      if (item.id === 'coach') findCoach();
      else if (item.id === 'owner') followOwner();
      else goIsland(item.id);
    });
    return button;
  });
  nav.append(...navButtons);

  // 還沒看過的新日記數量，標在日記區的導覽鈕上
  function updateBadge() {
    const badge = $('diary-badge');
    badge.hidden = unread === 0;
    badge.textContent = unread > 9 ? '9+' : String(unread);
    badge.setAttribute('aria-label', `${unread} 篇新日記`);
  }

  function updateNav() {
    const need = needMap();
    const available = [];
    const locked = [];
    navButtons.forEach((button, index) => {
      const { id, label } = NAV[index];
      const left = need[id === 'owner' ? 'park1' : id] || 0;
      const group = left > 0 ? locked : available;
      group.push(button);
      button.setAttribute('aria-pressed', String(id === focus));
      button.classList.toggle('is-locked', left > 0);
      const small = button.querySelector('.nav-chip__need');
      if (!small) return;
      // 還沒開的島不給看名字，開了才知道是什麼島
      const construction = CONSTRUCTION.has(id);
      button.querySelector('.nav-chip__name').textContent = left ? '？？？' : construction ? label + '・施工中' : label;
      const stars = button.querySelector('.nav-chip__stars');
      if (stars) stars.textContent = left ? '' : starsText(id);
      small.hidden = !left;
      // 不用字：鎖頭、貓臉、現在幾隻／要幾隻
      const goal = UNLOCK[id];
      const html = left ? `${LOCK_ICON}${CAT_ICON}<b>${goal - left}</b>/${goal}` : '';
      if (small.dataset.html !== html) {
        small.dataset.html = html;
        small.innerHTML = html;
      }
      if (left) button.setAttribute('aria-label', `施工中的島，島上有 ${goal - left} 隻貓` + (construction ? `，${goal} 隻可以到外圍看看` : `，要 ${goal} 隻才開放`));
      else button.removeAttribute('aria-label');
    });
    const active = document.activeElement;
    [...available, ...locked].forEach((button, index) => {
      const current = nav.children[index];
      if (current !== button) nav.insertBefore(button, current);
    });
    if (nav.contains(active) && document.activeElement !== active) active.focus({ preventScroll: true });
    syncStick();
  }

  const bottom = $('bottom');
  function measureBottom() {
    $('app').style.setProperty('--bottom-h', `${Math.ceil(bottom.getBoundingClientRect().height) + 12}px`);
  }
  if ('ResizeObserver' in window) new ResizeObserver(measureBottom).observe(bottom);
  measureBottom();

  // 介面浮層佔掉的範圍，讓鏡頭把目標放在看得到的地方
  function insets() {
    const stage = $('app').getBoundingClientRect();
    const hud = document.querySelector('.hud').getBoundingClientRect();
    const result = {
      bottom: Math.max(0, stage.bottom - bottom.getBoundingClientRect().top),
      top: Math.max(70, hud.bottom - stage.top),
      left: 0,
    };
    const jump = $('dock');
    // Include the expanded result and badge in the initial framing.
    if (!jump.hidden && stage.height >= stage.width && stage.height <= 680 && stage.width <= 430)
      result.bottom = Math.max(result.bottom, 237);
    if (!jump.hidden && getComputedStyle(jump).position === 'fixed') {
      result.left =
        Math.max(
          hud.right - stage.left,
          ...Array.from(document.querySelectorAll('.hud button'), (b) => b.getBoundingClientRect().right - stage.left),
        ) + 6;
      result.right = stage.right - jump.getBoundingClientRect().left + 6;
      result.top = 10;
      result.bottom += 6;
    }
    const card = [...document.querySelectorAll('.card')].find((c) => !c.hidden);
    if (card) {
      const rect = card.getBoundingClientRect();
      if (window.innerWidth >= 900) result.left = rect.right - stage.left;
      else result.bottom = Math.max(result.bottom, stage.bottom - rect.top);
    }
    return result;
  }

  // quiet：從島上的東西點過來的（例如點黑板），不用再跳學習數學島的提示
  // auto：程式自己帶過來的（重新打開網站回到島主之家），不算玩家按的，不送 GA

  let birthday = null;
  function leaveBirthday() {
    birthday?.abort();
  }
  $('birthday').onclick = async () => {
    if (birthday || focus !== 'stage' || !opened('stage')) return;
    closeCards();
    const pending = new AbortController();
    birthday = pending;
    const finish = () => pending.abort();
    const loading = el('button', 'sticker', '貓貓準備中… 點我取消');
    loading.id = 'cancel-birthday';
    loading.onclick = finish;
    document.body.append(loading);
    $('app').inert = true;
    const style = el('link');
    style.rel = 'stylesheet';
    style.href = new URL('./choir/show.css', location.href);
    const styled = new Promise((ok, fail) => {
      style.onload = ok;
      style.onerror = fail;
      document.head.append(style);
    });
    pending.signal.addEventListener('abort', () => {
      loading.remove();
      style.remove();
      birthday = null;
      sound.solo(false);
      $('app').inert = false;
      $('app').classList.remove('concert');
      $('birthday').focus({ preventScroll: true });
    }, { once: true });
    try {
      const [{ openChoir }] = await Promise.all([import('./choir/show.js'), styled]);
      if (pending.signal.aborted) return;
      if (focus !== 'stage' || !opened('stage') || $('stage-dock').hidden) return finish();
      loading.remove();
      sound.solo(true);
      $('app').classList.add('concert');
      openChoir({ scene, sound, cats,
        // 每首歌排隊前再查一次，包含背景計時器暫停後直接按重唱的情況。
        owned: () => {
          checkArrival();
          return owned();
        },
        avatar: () => profile.avatar || 'girl',
        signal: pending.signal, finish, toggle: () => $('sound-toggle').click() });
    } catch (error) {
      if (!pending.signal.aborted) {
        finish();
        showToast('貓貓還在準備', '請再點一次生日快樂歌');
      }
    }
  };
  function goIsland(id, quiet = false, auto = false) {
    if (CHOIR_TEST && id === 'rank') return;
    leaveBirthday();
    closeCards();
    focus = id;
    if (!auto) track('island_view', { island: id });
    // 還沒開放的島：鏡頭飛過去看，跳出「還要幾隻貓」的卡片，不能玩
    if (!opened(id)) {
      followingCoach = false;
      ownerJumping = false;
      ownerOnStage = false;
      syncOwnerButtons();
      setJumpDock(false);
      $('stage-dock').hidden = true;
      $('race-dock').hidden = true;
      openLocked(id);
      measureBottom();
      scene.focus(id, insets());
      updateNav();
      syncPlayable();
      return;
    }
    if (ISLAND_IDS.includes(id)) see('islands', id);
    followingCoach = false;
    ownerJumping = false;
    ownerOnStage = false;
    syncOwnerButtons();
    // 在家看島的時候島主不跟出門；還在外面的話先回家
    scene.ownerGoIsland(atHome ? 'park1' : id);
    const level = LEVELS[id];
    const dock = $('dock');
    setJumpDock(!!level);
    $('stage-dock').hidden = id !== 'stage';
    $('race-dock').hidden = id !== 'track';
    if (level) {
      dock.className = `dock dock--${id}`;
      $('dock-level').textContent = `${starsText(id)} ${level.name}  ⚡${costOf(id)}`;
      $('dock-hint').textContent = LEVEL_HINT[id];
      $('dock-result').textContent = '';
      renderDockBest();
      lastDock = {};
    } else if (id === 'stage') {
      lastDock = {};
    } else if (id === 'track') {
      lastDock = {};
      showToast('跑步田徑場島', '七隻貓到齊，按「開始比賽」就開跑');
    } else if (id === 'park1') {
      openHome();
    } else if (id === 'shop') {
      openShop();
    } else if (id === 'adopt') {
      openAdopt();
    } else if (id === 'go' && !quiet) {
      boardIsland.open();
    } else if (id === 'rank') {
      openRank();
    } else if (id === 'diary') {
      openDiary(0);
    } else if (id === 'learn') {
      // 讓桐桐自己選：點黑板上課，點老師或講台改作業
      if (!quiet) showToast('學習數學島', '點黑板聽貓貓老師上課，點老師或講台改作業');
    } else if (ISLAND_COPY[id]) {
      openIsland(id);
    }
    measureBottom();
    scene.focus(id, insets());
    updateNav();
    syncPlayable();
  }

  // ---------- 島主也來玩：跳臺、舞臺、跑道上的按鈕 ----------
  function syncOwnerButtons() {
    const can = !!profile.avatar && !atHome;
    $('dock-owner').hidden = !can;
    $('dock-owner').textContent = ownerJumping ? '換貓貓跳' : '換我跳';
    $('stage-owner').hidden = !can;
    $('stage-owner').textContent = ownerOnStage ? '我要下臺' : '我也要上臺';
  }

  // ---------- 跳臺大按鈕 ----------
  const jumpBtn = $('jump-btn');
  const jumpFill = $('jump-fill');
  let lastDock = {};

  function setText(id, text) {
    if (lastDock[id] === text) return;
    lastDock[id] = text;
    $(id).textContent = text;
  }

  function renderDockBest() {
    if (!LEVELS[focus]) return;
    const r = topRecord(records, focus);
    const node = $('dock-best');
    node.replaceChildren();
    if (!r) {
      node.textContent = '這座跳臺還沒有紀錄';
      return;
    }
    node.append('這座最高：', el('b', '', String(r.cm)), ` 公分（${cats[r.cat].name}）`);
  }

  function showResult(text, note) {
    const node = $('dock-result');
    node.textContent = note ? `${text}${note}` : text;
    clearTimeout(resultTimer);
    resultTimer = setTimeout(() => {
      node.textContent = '';
    }, 4500);
  }

  function pressJump() {
    if (holding || !LEVELS[focus]) return;
    sound.unlock();
    if (!canPlay(focus)) return;
    if (ownerJumping ? !scene.ownerJumpPress() : !scene.press()) return;
    spendPower(focus);
    holding = true;
    jumpBtn.classList.add('is-holding');
    sound.startCharge();
  }

  // 現在不能跳的原因（可以跳就是空字串）
  function jumpBlocked() {
    if (asleep()) return '睡覺中';
    return power(profile) < costOf(focus) ? '電不夠' : '';
  }

  function releaseJump() {
    if (!holding) return;
    holding = false;
    jumpBtn.classList.remove('is-holding', 'is-perfect');
    sound.stopCharge();
    if (ownerJumping) scene.ownerJumpRelease();
    else scene.release();
  }

  jumpBtn.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    pressJump();
    if (holding) {
      try {
        jumpBtn.setPointerCapture(event.pointerId);
      } catch {
        // 有些瀏覽器不支援，放開時仍會收到 pointerup
      }
    }
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => jumpBtn.addEventListener(type, releaseJump));
  jumpBtn.addEventListener('contextmenu', (event) => event.preventDefault());
  document.addEventListener('keydown', (event) => {
    if ((event.code === 'Space' || event.code === 'Enter') && !$('dock').hidden && !event.repeat) {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      if (event.code === 'Enter' && tag === 'BUTTON' && document.activeElement !== jumpBtn) return;
      event.preventDefault();
      pressJump();
    }
  });
  document.addEventListener('keyup', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') releaseJump();
  });
  window.addEventListener('blur', releaseJump);

  function tick() {
    requestAnimationFrame(tick);
    if (birthday) return;
    if (!$('stage-dock').hidden) tickStage();
    if (!$('race-dock').hidden) tickRace();
    if ($('dock').hidden || !LEVELS[focus]) return;
    if (ownerJumping) {
      const own = scene.ownerJumpView();
      if (!own.charging && holding) releaseJump();
      const stuck = !own.charging && jumpBlocked();
      jumpBtn.disabled = !stuck && !(own.charging || own.ready);
      setText('jump-label', stuck || (own.charging ? '放開！' : own.ready ? '按住' : '等一下'));
      jumpFill.style.strokeDashoffset = String(RING * (1 - own.meter));
      jumpBtn.classList.toggle('is-perfect', own.charging && own.meter >= PERFECT);
      if (own.charging) sound.updateCharge(own.meter);
      setText('dock-who', own.ready || own.charging ? `換${ownerLabel()}跳！` : `${ownerLabel()}走過去了…`);
      setText('dock-next', '站在軟墊上，能量條和貓貓一樣');
      return;
    }
    const view = scene.platformView(focus);
    if (!view) return;
    const charging = view.charging !== null;
    if (!charging && holding) releaseJump();
    const stuck = !charging && jumpBlocked();
    jumpBtn.disabled = !stuck && !(charging || view.ready !== null);
    setText('jump-label', stuck || (charging ? '放開！' : view.ready !== null ? '按住' : '等一下'));
    jumpFill.style.strokeDashoffset = String(RING * (1 - (charging ? view.meter : 0)));
    jumpBtn.classList.toggle('is-perfect', charging && view.meter >= PERFECT);
    if (charging) sound.updateCharge(view.meter);
    const who = charging ? view.charging : view.ready;
    let line;
    if (who !== null) line = `輪到${cats[who].name}了！`;
    else if (view.climber !== null) line = `${cats[view.climber].name}正在爬上去`;
    else if (view.queue.length) line = `${cats[view.queue[0]].name}準備上去`;
    else line = view.incoming ? '貓貓跑過來了…' : '正在叫貓貓過來…';
    setText('dock-who', line);
    const waiting = view.queue.slice(who === null && view.climber === null ? 1 : 0, 4).map((i) => cats[i].name);
    setText('dock-next', waiting.length ? `排隊中：${waiting.join('、')}` : '');
  }
  requestAnimationFrame(tick);

  // ---------- 跑步比賽的按鈕和戰況 ----------
  function tickRace() {
    const view = scene.raceView();
    const name = (k) => {
      const i = view.standing[k];
      if (i === undefined) return '';
      return i === view.ownerIndex ? ownerLabel() : cats[i].name;
    };
    let who = '';
    let next = '';
    if (view.phase === 'idle') {
      who = '下一場比賽快開始了';
      next = '貓貓正在休息';
    } else if (view.phase === 'gather') {
      who = `貓貓跑去起跑線（${view.arrived}／${view.lanes}）`;
      next = '到齊就可以比賽';
    } else if (view.phase === 'ready') {
      who = view.ownerIn ? '大家都就位了！' : `${view.total} 隻貓都就位了！`;
      next = '按「開始比賽」就開跑';
    } else if (view.phase === 'countdown') {
      who = `預備…${Math.max(1, view.count)}`;
      next = '看哪一隻跑最快';
    } else if (view.phase === 'running') {
      who = `領先：${name(0)}`;
      next = `第二 ${name(1)}、第三 ${name(2)}`;
    } else {
      who = `第一名是${name(0)}！`;
      next = `第二名 ${name(1)}、第三名 ${name(2)}`;
    }
    setText('race-who', who);
    setText('race-next', next);
    const running = view.phase === 'running' && view.ownerIn;
    setText('race-go', running ? '加速！' : '開始比賽');
    $('race-go').disabled = !(view.phase === 'ready' || running);
    $('race-owner').hidden = !profile.avatar || atHome || view.ownerIn || !['gather', 'ready'].includes(view.phase);
    setText('race-owner', `我也要跑 ⚡${POWER_COST.track}`);
  }
  $('race-go').addEventListener('click', () => {
    sound.unlock();
    if (scene.raceView().phase === 'running') scene.raceBoost();
    else scene.raceStart();
  });
  $('race-owner').addEventListener('click', () => {
    sound.unlock();
    if (!canPlay('track') || !scene.raceJoin()) return;
    spendPower('track');
    track('race_join');
    showToast('島主也要跑！', '開跑後連按「加速！」，跑得更快');
  });

  // ---------- 表演區按鈕：點動作，臺上的貓就表演；拍手，臺下的貓一起拍 ----------
  const trickButtons = [...document.querySelectorAll('[data-trick]')];
  function tickStage() {
    const view = scene.stageView();
    let who;
    if (view.performer !== null) who = view.ready ? `臺上是${cats[view.performer].name}！` : `${cats[view.performer].name}正在走上舞臺`;
    else if (view.waiting !== null) who = `${cats[view.waiting].name}準備上臺`;
    else who = '正在叫貓貓上臺…';
    setText('stage-who', who);
    const next = view.performer !== null && view.waiting !== null ? `，下一個是${cats[view.waiting].name}` : '';
    setText('stage-next', `臺下有 ${view.audience} 隻貓在看${next}`);
    const key = `${view.ready}|${view.trick}|${ownerOnStage}`;
    if (lastDock.trickKey === key) return;
    lastDock.trickKey = key;
    trickButtons.forEach((button) => {
      button.disabled = !view.ready && !ownerOnStage;
      button.classList.toggle('is-on', button.dataset.trick === view.trick);
    });
  }
  trickButtons.forEach((button) => button.addEventListener('click', () => {
    sound.unlock();
    const mine = ownerOnStage && scene.ownerTrick(button.dataset.trick);
    if (scene.stageTrick(button.dataset.trick)) {
      track('stage_trick', { trick: button.dataset.trick });
      tally('tricks');
      return;
    }
    if (mine) return;
    // 上一個動作還沒做完：鈕抖一下
    button.classList.remove('is-nope');
    void button.offsetWidth;
    button.classList.add('is-nope');
  }));
  $('clap-btn').addEventListener('click', () => {
    sound.unlock();
    scene.stageClap();
    sound.play('clap');
    track('stage_clap');
    tally('claps');
    scene.ownerCheer();
  });
  $('stage-owner').addEventListener('click', () => {
    sound.unlock();
    if (!scene.ownerStage(!ownerOnStage)) return;
    ownerOnStage = !ownerOnStage;
    syncOwnerButtons();
  });
  $('dock-owner').addEventListener('click', () => {
    sound.unlock();
    if (!scene.ownerCushion(!ownerJumping, focus)) return;
    ownerJumping = !ownerJumping;
    syncOwnerButtons();
    lastDock = {};
    renderDockBest();
  });

  // ---------- 注音：日記區、學習數學島卡片上的字都加注音 ----------
  // 字型本身就帶注音，這裡只替破音字選讀音；卡片上的字一換就自動補上（題目圖裡的字也一樣）
  function markZhuyin(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = zhuyin(node.nodeValue);
      if (text !== node.nodeValue) node.nodeValue = text;
      return;
    }
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) markZhuyin(t);
  }
  const zhuyinWatch = new MutationObserver((changes) => changes.forEach((c) => {
    if (c.type === 'characterData') markZhuyin(c.target);
    else c.addedNodes.forEach(markZhuyin);
  }));
  ['diary-card', 'learn-card', 'lesson-card', 'story-card', 'report-card', 'profile-card', 'home-card', 'chat-card', 'shop-card', 'adopt-card', 'unlock-card', 'bridge-card', 'board-card'].forEach((id) => {
    markZhuyin($(id));
    zhuyinWatch.observe($(id), { childList: true, characterData: true, subtree: true });
  });

  // ---------- 貓貓日記 ----------
  function writeDiary(index) {
    const lines = composeDiary(cats[index], memories.get(index) || [], Math.random(), who());
    memories.delete(index);
    diaries.push({ id: ++diarySeq, cat: index, date: dateText(Date.now()), lines, paws: 0 });
    if (diaries.length > DIARY_MAX) diaries = diaries.slice(-DIARY_MAX);
    save();
    if (diaryOpen) {
      // 正在看舊的那一篇或正在唸的時候，頁碼跟著往後挪，畫面上還是同一篇
      if (diaryPage > 0 || speaking === diaryReader) {
        diaryPage += 1;
        renderDiary(false);
        showToast(`${cats[index].name}寫好日記了！`, '翻回第一頁就看得到');
      } else {
        renderDiary();
      }
    } else {
      unread += 1;
      updateBadge();
      if (focus === 'diary') showToast(`${cats[index].name}寫好日記了！`, '點日記區看看牠寫了什麼');
    }
  }

  function openDiary(page = 0) {
    closeCards();
    diaryOpen = true;
    diaryPage = page;
    newAfter = seenId;
    seenId = diarySeq;
    unread = 0;
    updateBadge();
    renderDiary();
    $('diary-card').hidden = false;
    $('diary-card').scrollTop = 0;
  }

  function currentDiary() {
    return diaries[diaries.length - 1 - diaryPage] || null;
  }

  function renderWriters() {
    const writing = scene.writers();
    $('diary-writers').textContent = writing.length
      ? `現在有 ${writing.length} 隻貓在書桌前寫日記：${writing.map((i) => cats[i].name).join('、')}`
      : '貓貓坐到書桌前寫好日記，就會收進這本日記本。';
  }

  function renderDiary(stop = true) {
    renderWriters();
    const total = diaries.length;
    $('diary-empty').hidden = total > 0;
    $('diary-page').hidden = total === 0;
    $('diary-controls').hidden = total === 0;
    if (!total) return;
    diaryPage = Math.max(0, Math.min(total - 1, diaryPage));
    const diary = currentDiary();
    const cat = cats[diary.cat];
    $('diary-dot').style.background = cat.coat.body;
    $('diary-cat').textContent = cat.name;
    $('diary-date').textContent = diary.date;
    $('diary-new').hidden = diary.id <= newAfter;
    const lines = $('diary-lines');
    lines.replaceChildren(...diary.lines.map((line) => el('p', '', line)));
    renderPaws(diary, false);
    $('diary-index').textContent = `第 ${diaryPage + 1} 篇，共 ${total} 篇`;
    $('diary-prev').disabled = diaryPage === 0;
    $('diary-next').disabled = diaryPage >= total - 1;
    if (stop && speaking === diaryReader) stopSpeaking();
  }

  // 貓掌印蓋在日記右下角，位置跟著這篇日記固定，重新打開也一樣
  function renderPaws(diary, fresh) {
    const box = $('diary-paws');
    box.replaceChildren();
    const shown = Math.min(diary.paws, 16);
    for (let k = 0; k < shown; k++) {
      const r = mulberry32(diary.id * 131 + k);
      const paw = el('span', `paw-print${fresh && k === shown - 1 ? ' paw-print--new' : ''}`);
      paw.style.left = `${6 + r() * 88}%`;
      paw.style.top = `${30 + r() * 46}%`;
      paw.style.setProperty('--turn', `${Math.round(r() * 70 - 35)}deg`);
      box.append(paw);
    }
    $('diary-paw-count').textContent = diary.paws ? `已經蓋了 ${diary.paws} 個貓掌印` : '還沒有貓掌印，蓋一個給牠吧！';
  }

  $('diary-stamp').addEventListener('click', () => {
    const diary = currentDiary();
    if (!diary) return;
    sound.unlock();
    diary.paws += 1;
    tally('stamps');
    renderPaws(diary, true);
    // 掌印蓋在日記最下面，可能被按鈕列擋住：捲過去讓她看到
    $('diary-paw-count').scrollIntoView({ block: 'nearest' });
    sound.play('stamp');
    scene.meow(diary.cat);
    track('diary_stamp');
  });
  $('diary-prev').addEventListener('click', () => {
    diaryPage -= 1;
    sound.play('page');
    renderDiary();
    $('diary-card').scrollTop = 0;
  });
  $('diary-next').addEventListener('click', () => {
    diaryPage += 1;
    sound.play('page');
    renderDiary();
    $('diary-card').scrollTop = 0;
  });

  // ---------- 唸出來：用裝置內建的中文語音（日記、作業題目、老師的話共用） ----------
  // owner 是按下去的那顆鈕，唸的時候鈕上的字換成「停下來」
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let speaking = null;
  let speechToken = 0;
  function pickVoice() {
    const voices = synth.getVoices();
    return voices.find((v) => /zh[-_]TW/i.test(v.lang))
      || voices.find((v) => /zh[-_](HK|Hant)/i.test(v.lang))
      || voices.find((v) => /^zh/i.test(v.lang))
      || null;
  }
  function markReader(owner, on) {
    if (!owner) return;
    owner.button.setAttribute('aria-pressed', String(on));
    owner.label.textContent = on ? '停下來' : owner.idle;
  }
  function stopSpeaking() {
    speechToken += 1;
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
    markReader(speaking, false);
    speaking = null;
  }
  function speak(text, owner = null) {
    if (!synth) return;
    stopSpeaking();
    const token = speechToken;
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = 'zh-TW';
    const voice = pickVoice();
    if (voice) speech.voice = voice;
    speech.rate = 0.9;
    speech.pitch = 1.1;
    const done = () => {
      if (token !== speechToken) return;
      markReader(speaking, false);
      speaking = null;
    };
    speech.onend = done;
    speech.onerror = done;
    synth.speak(speech);
    speaking = owner;
    markReader(owner, true);
  }
  const diaryReader = { button: $('diary-read'), label: $('diary-read-label'), idle: '唸給我聽' };
  const learnReader = { button: $('learn-read'), label: $('learn-read-label'), idle: '唸題目' };
  if (!synth) {
    $('diary-read').hidden = true;
    $('learn-read').hidden = true;
  }
  $('diary-read').addEventListener('click', () => {
    const diary = currentDiary();
    if (!diary) return;
    if (speaking === diaryReader) {
      stopSpeaking();
      return;
    }
    speak(`${cats[diary.cat].name}的日記。${diary.date}。${diary.lines.join('')}`, diaryReader);
    track('read_aloud', { what: 'diary' });
  });

  // ---------- 貓貓教練卡 ----------
  function openCoach() {
    sound.unlock();
    closeCards();
    coachOpen = true;
    renderCoach();
    $('coach-card').hidden = false;
    sound.play('whistle');
  }

  function renderCoach() {
    const info = scene.coachInfo();
    $('coach-doing').textContent = info.doing;
    $('coach-sent').textContent = info.sent ? `這次已經叫了 ${info.sent} 隻貓去跳` : '還沒有，正在找晃來晃去的貓';
    $('coach-follow').textContent = followingCoach ? '停止跟著' : '跟著教練走';
  }

  function followCoach() {
    focus = 'coach';
    setJumpDock(false);
    $('stage-dock').hidden = true;
    $('race-dock').hidden = true;
    measureBottom();
    scene.follow('coach', insets());
    followingCoach = true;
    updateNav();
    renderCoach();
  }

  // 導覽列的「貓貓教練」：打開教練卡，鏡頭跟著教練走
  function findCoach() {
    track('island_view', { island: 'coach' });
    openCoach();
    followCoach();
  }

  $('coach-follow').addEventListener('click', () => {
    if (followingCoach) {
      scene.clearFollow();
      followingCoach = false;
      focus = 'free';
      updateNav();
      renderCoach();
    } else {
      followCoach();
      track('cat_follow', { what: 'coach' });
    }
  });

  // ---------- 學習數學島：玩家當老師改作業 ----------
  // 島主在前景玩時才寫。每疊最多 10 張，改完再選單元。
  // 按「寫對了／寫錯了」，改錯第一次老師給提示，第二次老師直接講解
  let stack = [];
  let sheetIndex = 0;

  // 字一樣就不換（有注音的字換了會整段重畫、閃一下）
  function setText(id, text) {
    if (plainText($(id).textContent) !== text) $(id).textContent = text;
  }

  let present = !document.hidden;
  function updateDesk() {
    const pending = pendingHomework(homework);
    scene.setClass(present && pending < HOMEWORK_MAX ? owned() : []);
    scene.setPile(pending);
  }

  function writeSheets(pausing = false) {
    if (!present) return;
    const { written, ...next } = writeHomework(homework, owned().length, performance.now());
    homework = next;
    if (written || (pausing && homework.progress)) save();
    if (written) {
      updateDesk();
      if (learnOpen && sheetIndex >= stack.length) renderLearn();
    }
  }

  // 切到背景前結算前景時間，回來重新起算，保留還沒寫完的部分。
  function setPresent(visible) {
    if (present === visible) return;
    if (visible) homework.at = performance.now();
    else writeSheets(true);
    present = visible;
    updateDesk();
  }
  document.addEventListener('visibilitychange', () => setPresent(!document.hidden));
  window.addEventListener('pagehide', () => setPresent(false));
  window.addEventListener('pageshow', () => setPresent(!document.hidden));

  // 正在改的這一疊：改到哪裡記在 homework.batch，重新整理也接得下去
  function loadBatch() {
    const b = homework.batch;
    stack = b ? homeworkBatch(b.start, b.results.length, b.units).map((p, i) => ({ p, cat: b.cats[i], tries: 0, done: b.results[i] !== null, result: b.results[i] })) : [];
    sheetIndex = stack.findIndex((s) => !s.done);
    if (sheetIndex < 0) sheetIndex = stack.length;
  }
  updateDesk();
  if (homework.batch?.results.includes(null)) loadBatch();

  const unitButtons = MATH_UNITS.map(({ n, name }) => {
    const button = el('button', 'unit-chip');
    button.type = 'button';
    const count = el('span', 'unit-count');
    button.append(el('b', '', String(n)), el('span', '', name), count);
    button.addEventListener('click', () => takeSheets(n));
    $('learn-units').insertBefore(button, $('learn-more'));
    return { button, count };
  });

  function renderUnits() {
    const counts = MATH_UNITS.map(() => 0);
    for (const unit of homework.queue) counts[unit - 1]++;
    unitButtons.forEach(({ button, count }, i) => {
      button.disabled = !counts[i];
      const label = `${counts[i]} 張`;
      if (plainText(count.textContent) !== label) count.textContent = label;
    });
  }

  function openLearn() {
    sound.unlock();
    closeCards();
    track('class_open', { what: 'homework' });
    writeSheets();
    learnOpen = true;
    if (!homework.batch?.results.includes(null)) {
      stack = [];
      sheetIndex = 0;
      setTip('', '');
    }
    renderLearn();
    $('learn-card').hidden = false;
    showSheetTop();
  }

  // 字有注音、卡片比較長：換一張作業紙就從頭看起，但貓寫的答案一定要看得到，不能被按鈕列擋住
  function showSheetTop() {
    $('learn-card').scrollTop = 0;
    if (!$('sheet-body').hidden) $('sheet-ans').scrollIntoView({ block: 'nearest' });
  }

  function setTip(kind, text) {
    const tip = $('learn-tip');
    tip.hidden = !text;
    if (!text) return;
    tip.className = `tip tip--${kind}`;
    $('learn-tip-text').textContent = text;
    tip.style.animation = 'none';
    void tip.offsetWidth;
    tip.style.animation = '';
    // 字有注音、卡片比較長，老師的話可能在下面：捲過去
    tip.scrollIntoView({ block: 'nearest' });
  }

  // 講桌上沒有作業的時候：說貓貓還在寫、下一張大約多久
  function waitLine() {
    const n = owned().length;
    if (!n) return '島上還沒有貓，沒有人寫作業。';
    const minutes = Math.max(1, Math.ceil(nextSheetIn(homework, n, performance.now()) / 60000));
    return `貓貓正在寫作業，大約 ${minutes} 分鐘會寫好一張，等一下再來改喔！`;
  }

  function renderLearn() {
    const dots = $('learn-dots');
    dots.replaceChildren(...stack.map((s, i) => {
      const dot = el('li', s.result === 'good' ? 'is-good' : s.result === 'help' ? 'is-help' : i === sheetIndex ? 'is-now' : '');
      dot.setAttribute('aria-label', `第 ${i + 1} 張${s.result === 'good' ? '，一次就改對' : s.result === 'help' ? '，老師幫忙' : ''}`);
      return dot;
    }));
    dots.hidden = !stack.length;
    const finished = sheetIndex >= stack.length;
    setText('learn-stats', total(profile, 'graded')
      ? `${who()}老師一共改了 ${total(profile, 'graded')} 張，一次就改對 ${total(profile, 'right')} 張。`
      : '點「寫對了」或「寫錯了」幫貓貓改作業。');
    const choosing = finished && homework.pile > 0;
    $('learn-card').classList.toggle('choosing', choosing);
    $('learn-units').hidden = !choosing;
    $('learn-main').hidden = choosing && !stack.length;
    $('learn-prompt').hidden = !choosing || !!stack.length;
    $('learn-dock').hidden = finished;
    $('sheet-body').hidden = finished;
    $('sheet-done').hidden = !finished;
    $('learn-unit').hidden = finished;
    $('learn-read').hidden = !synth;
    if (finished) {
      const pile = homework.pile;
      if (pile) {
        renderUnits();
        setText('learn-total', `共 ${pile} 張`);
        setText('learn-more', `混合改 ${Math.min(BATCH_MAX, pile)} 張`);
        if (!stack.length) return;
      }
      const left = pile ? `講桌上還有 ${pile} 張作業。` : waitLine();
      if (!stack.length) {
        setText('sheet-done-title', '講桌上還沒有作業');
        setText('sheet-done-text', left);
      } else {
        const good = stack.filter((s) => s.result === 'good').length;
        setText('sheet-done-title', '這一疊改完了！');
        setText('sheet-done-text', `${good === stack.length ? `${stack.length} 張全部一次就改對，好棒喔！` : `一次就改對 ${good} 張，其他幾張是貓貓老師陪你一起改好的。`}${left}`);
      }
      setTip('', '');
      return;
    }
    const s = stack[sheetIndex];
    const cat = cats[s.cat];
    $('sheet-dot').style.background = cat.coat.body;
    $('sheet-cat').textContent = cat.name;
    $('sheet-unit').textContent = `第 ${s.p.unit} 單元 ${MATH_UNITS[s.p.unit - 1].name}`;
    $('sheet-q').textContent = s.p.text;
    const fig = $('sheet-fig');
    fig.replaceChildren();
    if (s.p.fig) fig.append(drawFigure(s.p.fig));
    fig.hidden = !s.p.fig;
    $('sheet-ans-label').textContent = `${cat.name}寫：`;
    const ans = $('sheet-ans');
    ans.textContent = s.p.catAnswer;
    ans.className = `pencil${s.done ? (s.p.right ? ' is-right' : ' is-wrong') : ''}`;
    $('sheet-fix').hidden = !s.done || s.p.right;
    $('sheet-fix').textContent = `正確答案：${s.p.answer}`;
    $('sheet-seal').hidden = !s.done;
    // 改完這一張：兩顆批改鈕換成「下一張」
    $('grade-ok').hidden = s.done;
    $('grade-no').hidden = s.done;
    $('learn-next').hidden = !s.done;
    $('learn-next').textContent = sheetIndex === stack.length - 1 ? '看結果' : '下一張';
  }

  // 改好一張：累積張數；一疊 10 張都改好了再算一次，10 張全部一次就改對的另外記
  function tallyGrade(firstTry) {
    updateDesk();
    bump(profile, 'graded');
    if (firstTry) bump(profile, 'right');
    const results = homework.batch.results;
    if (results.length === BATCH_MAX && results.every((r) => r !== null)) {
      bump(profile, 'daysDone');
      if (results.every((r) => r === 'good')) bump(profile, 'daysAllRight');
    }
    if (firstTry) gotCoins(HOMEWORK_REWARD);
    else tallied();
  }

  function grade(saysRight, button) {
    const s = stack[sheetIndex];
    if (!s || s.done) return;
    // 滿額時，從真正改完一張的時刻才有空位。
    if (pendingHomework(homework) === HOMEWORK_MAX) homework.at = performance.now();
    sound.unlock();
    const name = cats[s.cat].name;
    if (saysRight === s.p.right) {
      s.done = true;
      s.result = s.tries === 0 ? 'good' : 'help';
      homework.batch.results[sheetIndex] = s.result;
      tallyGrade(s.tries === 0);
      track('homework_grade', { unit: s.p.unit, result: s.tries === 0 ? 'first_try' : 'after_hint', cat_right: s.p.right ? 'yes' : 'no' });
      // 先畫好紅筆批改（作業紙會變高），再出現老師的話，捲動位置才算得準
      renderLearn();
      const coin = s.tries === 0 ? `拿到 ${HOMEWORK_REWARD} 個小魚金幣！` : '';
      setTip('good', s.p.right ? `改對了！${name}寫對了。${coin}` : `改對了！${name}寫錯了，答案應該是 ${s.p.answer}。${coin}`);
      sound.play('stamp');
      scene.meow(s.cat);
      scene.note(s.cat, { type: 'homework', right: s.p.right });
      if (s.tries === 0 && Math.random() < 0.4) scene.teacherSay('改得好！', 1.8);
      if (speaking === learnReader) stopSpeaking();
      return;
    }
    button.classList.remove('is-nope');
    void button.offsetWidth;
    button.classList.add('is-nope');
    track('homework_miss', { unit: s.p.unit });
    if (s.tries === 0) {
      s.tries = 1;
      const text = `再看一次喔！${s.p.hint}`;
      setTip('warn', text);
      scene.teacherSay('再看一次喔！');
      speak(`貓貓老師說：${text}`);
      return;
    }
    s.tries = 2;
    s.done = true;
    s.result = 'help';
    homework.batch.results[sheetIndex] = s.result;
    tallyGrade(false);
    track('homework_grade', { unit: s.p.unit, result: 'explained', cat_right: s.p.right ? 'yes' : 'no' });
    const text = `${s.p.why}${name}寫「${s.p.catAnswer}」，${s.p.right ? '是寫對的' : '是寫錯的'}。`;
    renderLearn();
    setTip('explain', text);
    scene.teacherSay('沒關係，我們一起看！');
    scene.note(s.cat, { type: 'homework', right: s.p.right });
    speak(`貓貓老師說：${text}`);
  }
  $('grade-ok').addEventListener('click', (event) => grade(true, event.currentTarget));
  $('grade-no').addEventListener('click', (event) => grade(false, event.currentTarget));

  $('learn-next').addEventListener('click', () => {
    if (sheetIndex >= stack.length) return;
    const next = stack.findIndex((s, i) => i > sheetIndex && !s.done);
    sheetIndex = next < 0 ? stack.length : next;
    if (sheetIndex >= stack.length) track('homework_batch_done', { first_try: stack.filter((s) => s.result === 'good').length, size: stack.length });
    stopSpeaking();
    setTip('', '');
    sound.play('page');
    renderLearn();
    showSheetTop();
  });

  function takeSheets(unit) {
    writeSheets();
    const next = takeBatch(homework, owned(), unit);
    if (next === homework) return;
    homework = next;
    save();
    loadBatch();
    stopSpeaking();
    setTip('', '');
    sound.play('page');
    renderLearn();
    showSheetTop();
  }
  $('learn-more').addEventListener('click', () => takeSheets(null));

  $('learn-read').addEventListener('click', () => {
    const s = stack[sheetIndex];
    if (!s) return;
    if (speaking === learnReader) {
      stopSpeaking();
      return;
    }
    const name = cats[s.cat].name;
    speak(`${name}的作業。${s.p.speak}${name}寫：${s.p.catAnswer}。`, learnReader);
    track('read_aloud', { what: 'homework' });
  });

  // 點學習數學島上的東西：鏡頭還沒飛過去就先飛過去，再打開卡片
  function atLearn(open) {
    if (focus !== 'learn') goIsland('learn', true);
    open();
  }

  // ---------- 學習數學島：點黑板，貓貓老師上課 ----------
  // 這次考試的範圍是一上 9 個單元：先選單元，老師一頁一頁講（重點、圖、例題），翻到哪一頁就唸哪一頁
  let lessonUnit = null;
  let lessonPage = 0;
  const lessonReader = { button: $('lesson-read'), label: $('lesson-read-label'), idle: '唸給我聽' };
  if (!synth) $('lesson-read').hidden = true;
  // 唸的時候把算式的符號換成字
  const spoken = (text) => text.replace(/＋/g, '加').replace(/−/g, '減').replace(/＝/g, '等於').replace(/□/g, '框框');

  const lessonUnits = $('lesson-units');
  MATH_UNITS.forEach((u) => {
    const chip = el('button', 'unit-chip');
    chip.type = 'button';
    chip.append(el('b', '', String(u.n)), u.name);
    chip.addEventListener('click', () => {
      track('lesson_open', { unit: u.n });
      showLessonPage(u.n, 0);
    });
    lessonUnits.append(chip);
  });

  function openLesson() {
    sound.unlock();
    closeCards();
    track('class_open', { what: 'lesson' });
    lessonUnit = null;
    renderLesson();
    $('lesson-card').hidden = false;
    $('lesson-card').scrollTop = 0;
    scene.teacherSay('我們來上課！', 2.2);
  }

  function showLessonPage(unit, page) {
    lessonUnit = unit;
    lessonPage = page;
    // 翻到最後一頁就算這個單元上完了
    if (page === LESSONS[unit].length - 1) {
      track('lesson_done', { unit });
      see('units', unit);
    }
    renderLesson();
    $('lesson-card').scrollTop = 0;
    sound.play('page');
    readLesson();
  }

  function backToUnits() {
    stopSpeaking();
    lessonUnit = null;
    renderLesson();
    $('lesson-card').scrollTop = 0;
  }

  function renderLesson() {
    const picking = lessonUnit === null;
    $('lesson-intro').hidden = !picking;
    lessonUnits.hidden = !picking;
    $('lesson-board').hidden = picking;
    $('lesson-dock').hidden = picking;
    if (picking) return;
    const pages = LESSONS[lessonUnit];
    const page = pages[lessonPage];
    $('lesson-unit').textContent = `第 ${lessonUnit} 單元 ${MATH_UNITS[lessonUnit - 1].name}`;
    $('lesson-dots').replaceChildren(...pages.map((_, i) => el('li', i === lessonPage ? 'is-now' : i < lessonPage ? 'is-good' : '')));
    $('lesson-page-title').textContent = page.title;
    $('lesson-lines').replaceChildren(...page.lines.map((line) => el('p', '', line)));
    const fig = $('lesson-fig');
    fig.replaceChildren();
    if (page.fig) fig.append(drawFigure(page.fig));
    fig.hidden = !page.fig;
    $('lesson-ask').textContent = page.ask;
    $('lesson-answer').textContent = page.answer;
    $('lesson-answer').hidden = true;
    $('lesson-reveal').hidden = false;
    $('lesson-prev').disabled = lessonPage === 0;
    $('lesson-next-label').textContent = lessonPage === pages.length - 1 ? '換單元' : '下一頁';
  }

  function readLesson() {
    const page = LESSONS[lessonUnit][lessonPage];
    speak(spoken(`${page.title}。${page.lines.join('')}考考你：${page.ask}`), lessonReader);
  }

  $('lesson-reveal').addEventListener('click', () => {
    const page = LESSONS[lessonUnit][lessonPage];
    $('lesson-answer').hidden = false;
    $('lesson-reveal').hidden = true;
    track('lesson_reveal', { unit: lessonUnit });
    sound.play('pop');
    speak(spoken(`答案是：${page.answer}`), lessonReader);
    $('lesson-answer').scrollIntoView({ block: 'nearest' });
  });
  $('lesson-prev').addEventListener('click', () => {
    if (lessonPage === 0) return;
    track('lesson_page', { unit: lessonUnit, what: 'prev' });
    showLessonPage(lessonUnit, lessonPage - 1);
  });
  $('lesson-next').addEventListener('click', () => {
    if (lessonPage === LESSONS[lessonUnit].length - 1) {
      backToUnits();
      return;
    }
    track('lesson_page', { unit: lessonUnit, what: 'next' });
    showLessonPage(lessonUnit, lessonPage + 1);
  });
  $('lesson-back').addEventListener('click', backToUnits);
  $('lesson-read').addEventListener('click', () => {
    if (speaking === lessonReader) {
      stopSpeaking();
      return;
    }
    readLesson();
    track('read_aloud', { what: 'lesson' });
  });

  // ---------- 島的故事：第一次來的時候跳出歡迎卡（字有注音，可以唸出來） ----------
  const storyReader = { button: $('story-read'), label: $('story-read-label'), idle: '唸給我聽' };
  if (!synth) $('story-read').hidden = true;
  function openStory() {
    closeCards();
    $('story-card').hidden = false;
    $('story-card').scrollTop = 0;
    storySeen = true;
    save();
  }
  $('story-read').addEventListener('click', () => {
    if (speaking === storyReader) {
      stopSpeaking();
      return;
    }
    const text = ['story-title', 'story-sketch-credit', 'story-text'].map((id) => $(id).textContent).join('');
    speak(plainText(text).replace(/\s+/g, ''), storyReader);
    track('read_aloud', { what: 'story' });
  });

  // ---------- 貓貓領養島：假扮成貓的人幫島主找貓 ----------
  const adoptReader = { button: $('adopt-read'), label: $('adopt-read-label'), idle: '唸給我聽' };
  const unlockReader = { button: $('unlock-read'), label: $('unlock-read-label'), idle: '唸給我聽' };
  const bridgeReader = { button: $('bridge-read'), label: $('bridge-read-label'), idle: '唸給我聽' };
  if (!synth) ['adopt-read', 'unlock-read', 'bridge-read'].forEach((id) => { $(id).hidden = true; });
  const PAW = '<svg viewBox="0 0 48 48" fill="rgba(34,37,58,0.55)" aria-hidden="true"><ellipse cx="24" cy="31" rx="10" ry="8.5"/><ellipse cx="11.5" cy="20" rx="4.3" ry="5.3"/><ellipse cx="19.5" cy="12.5" rx="4.3" ry="5.5"/><ellipse cx="28.5" cy="12.5" rx="4.3" ry="5.5"/><ellipse cx="36.5" cy="20" rx="4.3" ry="5.3"/></svg>';
  const COIN = '<svg class="coin" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#F7C531" stroke="#C99000" stroke-width="3"/><g fill="none" stroke="#8A5A00" stroke-width="2.6" stroke-linejoin="round"><ellipse cx="21" cy="24" rx="11" ry="7.5"/><path d="M32 24l8-6.5v13z"/></g><circle cx="16.5" cy="22.5" r="1.8" fill="#8A5A00"/></svg>';
  let adoptAsk = null;
  // 剛領完第一批貓：看完開島介紹，接著問名字、選樣子
  let afterStarter = false;

  const starterMode = () => owned().length === 0;

  // 今天的 3 隻候選：同一天固定，已經在島上的貓拿掉
  function ensureOffer() {
    const day = dayKey();
    if (!offer || offer.day !== day) {
      offer = { day, cats: dailyOffer(day, cats.length, owned(), profile.cloud.deviceId || profile.firstDay) };
      save();
    }
    const have = new Set(owned());
    return offer.cats.filter((i) => !have.has(i));
  }

  // 用同一套 3D 模型的縮圖，選貓、看資料與聊天時才認得出花色。
  function setCatPortrait(face, cat) {
    if (face.dataset.catIndex === String(cat.index)) return;
    face.dataset.catIndex = String(cat.index);
    face.style.background = cat.coat.body;
    const img = new Image();
    img.alt = '';
    img.onerror = () => { if (img.parentNode === face) face.innerHTML = PAW; };
    face.replaceChildren(img);
    img.src = `portraits/${cat.index}.webp`;
  }

  function adoptItem(index, button) {
    const cat = cats[index];
    const li = el('li', 'shop-item adopt-item');
    const face = el('span', 'cat-swatch adopt-face');
    setCatPortrait(face, cat);
    const info = el('div');
    info.append(el('p', 'adopt-item__name', cat.name), el('p', 'adopt-item__about', `${cat.coat.label}，${personality(cat)}`));
    li.append(face, info);
    if (button) li.append(button);
    return li;
  }

  function renderAdopt() {
    const list = $('adopt-list');
    list.replaceChildren();
    $('adopt-count').textContent = String(owned().length);
    $('adopt-coins').textContent = String(coins(profile));
    $('adopt-done').hidden = !starterMode();
    $('adopt-confirm').hidden = adoptAsk === null;
    if (starterMode()) {
      if (!starter) {
        starter = newStarter(cats.length);
        save();
      }
      $('adopt-say').textContent = '歡迎來到貓貓領養島！我先幫你找了 3 隻貓。每隻有一顆骰子，想換的話可以骰一次。選好了就按「就是牠們了！」';
      starter.cats.forEach((index, slot) => {
        const roll = el('button', 'sticker adopt-btn', starter.rolled[slot] ? '骰過了' : '🎲 換一隻');
        roll.type = 'button';
        roll.disabled = starter.rolled[slot];
        roll.addEventListener('click', () => rollStarter(slot, roll));
        list.append(adoptItem(index, roll));
      });
      return;
    }
    if (pending) {
      $('adopt-say').textContent = `我出門去帶${cats[pending.cat].name}回來了，還要 ${waitText(pending, Date.now())}才會到。等牠到了，才可以再領養下一隻喔！`;
      list.append(adoptItem(pending.cat, null));
      return;
    }
    if (owned().length >= ISLAND_MAX) {
      $('adopt-say').textContent = `島上已經住滿 ${ISLAND_MAX} 隻貓了！要好好照顧牠們喔。`;
      return;
    }
    const today = ensureOffer();
    const price = adoptionPrice(owned().length);
    $('adopt-say').textContent = today.length
      ? `今天有這 ${today.length} 隻貓在等新家。一次可以領養 1 隻，要 ${price} 個小魚金幣，我要花 ${ADOPT_HOURS} 小時才會把牠帶回來喔。`
      : '今天的貓都找到家了，明天再來看看吧！';
    today.forEach((index) => {
      const buy = el('button', 'sticker sticker--solid adopt-btn');
      buy.type = 'button';
      buy.innerHTML = COIN;
      buy.append(el('b', '', String(price)), el('span', '', '領養'));
      buy.setAttribute('aria-label', `領養${cats[index].name}，要 ${price} 個小魚金幣`);
      if (coins(profile) < price) buy.classList.add('is-short');
      const item = adoptItem(index, buy);
      const hint = el('p', 'shop-msg adopt-short');
      hint.setAttribute('role', 'status');
      item.append(hint);
      buy.addEventListener('click', () => askAdopt(index, hint));
      list.append(item);
    });
  }

  function openAdopt() {
    closeCards();
    stopSpeaking();
    adoptAsk = null;
    renderAdopt();
    $('adopt-card').hidden = false;
    $('adopt-card').scrollTop = 0;
    scene.adoptSay(starterMode() ? '歡迎！' : pending ? '' : '來領養貓貓嗎？');
    track('adopt_open', { what: starterMode() ? 'starter' : pending ? 'pending' : 'offer' });
  }

  function rollStarter(slot, button) {
    const next = rerollStarter(starter, slot, cats.length);
    if (next === starter) return;
    starter = next;
    save();
    sound.play('pop');
    scene.adoptSay('骰子轉轉轉～');
    renderAdopt();
    const fresh = $('adopt-list').children[slot];
    if (fresh) fresh.classList.add('is-picked');
    track('adopt_roll', { what: cats[starter.cats[slot]].name });
  }

  $('adopt-done').addEventListener('click', () => {
    if (!starterMode() || !starter) return;
    const before = owned().length;
    starter.cats.forEach((index) => adoptCat(profile, index));
    const names = starter.cats.map((i) => cats[i].name);
    starter.cats.forEach((index) => scene.arrive(index));
    starter = null;
    afterStarter = true;
    newsLog = recordNews(newsLog, dayKey(), `${names.join('、')}搬來島上了，是島上的第一批貓貓！`);
    sound.play('record');
    scene.adoptSay('好好照顧牠們喔！', true);
    track('adopt_start', { what: names.join('、') });
    tallied();
    catsChanged(before);
  });

  function askAdopt(index, hint) {
    const list = owned();
    if (list.includes(index)) return renderAdopt();
    const previous = $('adopt-list').querySelector('.adopt-short:not(:empty)');
    if (previous) previous.textContent = '';
    const balance = coins(profile);
    const check = canAdopt({ owned: list, pending, coins: balance });
    const { price } = check;
    if (!check.ok) {
      if (check.reason === 'coins') {
        adoptAsk = null;
        $('adopt-confirm').hidden = true;
        hint.append(el('strong', '', `還差 ${price - balance} 個金幣！`), '跳臺、改作業都能賺喔！');
        hint.scrollIntoView({ block: 'nearest' });
        track('adopt_short', { what: 'coins' });
      }
      sound.play('pop');
      return;
    }
    adoptAsk = { index, price };
    $('adopt-confirm-text').textContent = `要領養${cats[index].name}嗎？要 ${price} 個小魚金幣。領養了就不能換，要照顧牠一輩子喔！`;
    $('adopt-confirm').hidden = false;
    $('adopt-confirm').scrollIntoView({ block: 'nearest' });
  }
  $('adopt-no').addEventListener('click', () => {
    adoptAsk = null;
    $('adopt-confirm').hidden = true;
  });
  $('adopt-yes').addEventListener('click', () => {
    if (!adoptAsk) return;
    const { index, price } = adoptAsk;
    adoptAsk = null;
    // 等待確認時可能收到其他裝置的領養資料，不可按舊的報價直接扣款。
    const list = owned();
    const check = canAdopt({ owned: list, pending, coins: coins(profile) });
    if (!check.ok || list.includes(index) || check.price !== price || !ensureOffer().includes(index)) {
      renderAdopt();
      showToast('領養資料更新了', '請再選一次貓貓');
      return;
    }
    bump(profile, 'coinsOut', price);
    pending = { cat: index, at: Date.now() };
    walletPop(`小魚金幣 －${price}`, true);
    sound.play('stamp');
    scene.adoptSay(`我去帶${cats[index].name}回來！`, true);
    track('adopt', { what: cats[index].name });
    tallied();
    renderAdopt();
    showToast('出發去帶貓了！', `${cats[index].name} ${ADOPT_HOURS} 小時後會搬來島上`);
    // 說完話才出門
    setTimeout(() => scene.adoptAway(!!pending), 2600);
  });
  $('adopt-read').addEventListener('click', () => {
    if (speaking === adoptReader) {
      stopSpeaking();
      return;
    }
    const names = [...$('adopt-list').querySelectorAll('.adopt-item__name')].map((n) => n.textContent).join('、');
    const hint = $('adopt-list').querySelector('.adopt-short:not(:empty)');
    speak(plainText(`${(hint || $('adopt-say')).textContent}${names}`), adoptReader);
    track('read_aloud', { what: 'adopt' });
  });

  // 帶貓回來了沒（每秒看一次；關掉網頁的時間也算）
  function checkArrival() {
    if (!pending || !arrived(pending, Date.now())) return;
    const index = pending.cat;
    const before = owned().length;
    adoptCat(profile, index);
    pending = null;
    scene.adoptAway(false);
    scene.arrive(index);
    newsLog = recordNews(newsLog, dayKey(), `${cats[index].name}搬來島上了，現在島上有 ${owned().length} 隻貓。`);
    const announce = () => {
      sound.play('record');
      showToast(`${cats[index].name}搬來島上了！`, '假扮成貓的人把牠帶回來了');
    };
    if (birthday) birthday.signal.addEventListener('abort', announce, { once: true });
    else announce();
    tallied();
    catsChanged(before);
  }

  // 島上的貓變多了：開新的島、重新排作業、更新導覽，再介紹新開的島
  function catsChanged(before) {
    owned().forEach((index) => scene.arrive(index));
    scene.setOpen(needMap());
    updateNav();
    writeSheets();
    updateDesk();
    refreshBoards();
    if (!$('adopt-card').hidden) renderAdopt();
    const introduce = () => introduceIslands(owned().length > before ? 1400 : 0);
    if (birthday) birthday.signal.addEventListener('abort', introduce, { once: true });
    else introduce();
  }

  function introduceIslands(delay) {
    const fresh = Object.keys(UNLOCK).filter((id) => UNLOCK[id] > 0 && opened(id) && !introduced.includes(id) && !CONSTRUCTION.has(id))
      .sort((a, b) => UNLOCK[a] - UNLOCK[b]);
    if (!fresh.length) return;
    introduced.push(...fresh);
    save();
    // 先讓新來的貓走出來，再跳出介紹
    setTimeout(() => {
      const available = fresh.filter(opened);
      if (available.length) openUnlock(available);
    }, delay);
  }

  let unlockIds = [];
  function openUnlock(ids) {
    closeCards();
    unlockIds = ids;
    const names = ids.map((id) => ISLAND_NAME[id]);
    $('unlock-title').textContent = ids.length === 1 ? `${names[0]}開放了！` : `一次開了 ${ids.length} 座島！`;
    $('unlock-lede').textContent = `施工完成，柵欄拆掉了！島上現在有 ${owned().length} 隻貓。假扮成貓的人說：`;
    $('unlock-list').replaceChildren(...ids.map((id) => {
      const box = el('section', 'unlock-item');
      box.append(el('p', 'unlock-item__name', ISLAND_NAME[id]), el('p', 'unlock-item__text', ISLAND_INTRO[id] || ''));
      return box;
    }));
    $('unlock-card').hidden = false;
    $('unlock-card').scrollTop = 0;
    track('island_unlock', { island: ids.join(',') });
  }
  $('unlock-go').addEventListener('click', () => {
    if (afterStarter) {
      afterStarter = false;
      if (!profile.asked) {
        openProfile(true);
        homeAfterProfile = true;
      } else {
        goIsland('park1');
      }
      return;
    }
    goIsland(unlockIds[0]);
  });
  $('unlock-read').addEventListener('click', () => {
    if (speaking === unlockReader) {
      stopSpeaking();
      return;
    }
    const parts = [...$('unlock-list').querySelectorAll('.unlock-item')].map((box) => box.textContent);
    speak(plainText(`${$('unlock-title').textContent}${$('unlock-lede').textContent}${parts.join('')}`), unlockReader);
    track('read_aloud', { what: 'unlock' });
  });

  // 還沒開放的島：圍著柵欄在施工，不說是什麼島，只用圖示說要幾隻貓
  function openLocked(id) {
    closeCards();
    const left = Math.max(0, UNLOCK[id] - owned().length);
    $('island-label').textContent = '還沒開放';
    $('island-title').textContent = '施工中的島';
    $('island-lede').textContent = CONSTRUCTION.has(id)
      ? `柵欄裡還在施工。島上有 ${UNLOCK[id]} 隻貓時，可以到外圍看看。`
      : `柵欄圍起來了，裡面還在施工，看不出來是什麼島。島上要有 ${UNLOCK[id]} 隻貓才會開放。`;
    $('island-text').textContent = `現在島上有 ${owned().length} 隻貓，還差 ${left} 隻。`;
    $('island-count').textContent = '到貓貓領養島領養更多貓吧！';
    // 跟名牌一樣的圖示，放大一點
    $('island-cats').innerHTML = `<span class="need-big">${needBadge(owned().length, UNLOCK[id])}</span>`;
    $('island-cats').dataset.key = '';
    $('island-sit').hidden = true;
    $('island-card').hidden = false;
  }

  // 玩過舊版的島主：先講貓貓們去哪裡了
  function openBridge() {
    closeCards();
    bridgeSeen = true;
    save();
    $('bridge-card').hidden = false;
    $('bridge-card').scrollTop = 0;
  }
  $('bridge-go').addEventListener('click', () => goIsland('adopt'));
  $('bridge-read').addEventListener('click', () => {
    if (speaking === bridgeReader) {
      stopSpeaking();
      return;
    }
    speak(plainText(`${$('bridge-title').textContent}${$('bridge-text').textContent}`).replace(/\s+/g, ''), bridgeReader);
    track('read_aloud', { what: 'bridge' });
  });

  // ---------- 問題回報：送到桐爸的 Google 表單（不用登入，回報不公開） ----------
  // 回報卡疊在正在看的卡片上面，自動附上看到哪裡：黑板課哪一頁、哪一張作業、哪一篇日記。
  // 畫面上的字有注音，送出去的是不帶選擇子的原文
  const REPORT_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdOJtSk4mTgL5d_P8hrdcaBHFs1EMEMRwvMbjmfVhGza_CUuw';
  const REPORT_FIELDS = { kind: 'entry.2056357624', where: 'entry.1964930136', text: 'entry.1806888704', device: 'entry.754595705' };
  const reportReader = { button: $('report-read'), label: $('report-read-label'), idle: '唸給我聽' };
  if (!synth) $('report-read').hidden = true;
  const reportKinds = [...document.querySelectorAll('.report-kind')];
  let reportKind = null;
  let reportWhere = null;
  if (PREVIEW) {
    $('report-instructions').textContent = '選一個最像的，複製回報後貼到聊天裡。';
    $('report-where-tag').textContent = '會一起複製';
    $('report-device-note').textContent = '；還有畫面大小';
    $('report-send').textContent = '複製回報';
    $('report-done-title').textContent = '已複製回報！';
    $('report-done-text').textContent = '可以把回報貼到聊天裡。';
  }

  function reportContext() {
    if (!$('lesson-card').hidden) {
      if (lessonUnit === null) return { from: 'lesson', show: '黑板課的單元選單', detail: '黑板課的單元選單' };
      const page = LESSONS[lessonUnit][lessonPage];
      const show = `黑板課：第 ${lessonUnit} 單元 ${MATH_UNITS[lessonUnit - 1].name}，第 ${lessonPage + 1} 頁`;
      return { from: 'lesson', show, detail: `${show}「${page.title}」｜考考你：${page.ask}｜答案：${page.answer}` };
    }
    if (!$('learn-card').hidden) {
      const s = stack[sheetIndex];
      if (!s) return { from: 'learn', show: '改作業：講桌上的作業', detail: '改作業：講桌上的作業' };
      const name = cats[s.cat].name;
      const show = `改作業：第 ${s.p.unit} 單元 ${MATH_UNITS[s.p.unit - 1].name}，${name}的作業`;
      return { from: 'learn', show, detail: `${show}｜題目：${s.p.text}｜${name}寫：${s.p.catAnswer}｜正確答案：${s.p.answer}` };
    }
    if (!$('diary-card').hidden) {
      const diary = currentDiary();
      if (!diary) return { from: 'diary', show: '日記：還沒有日記', detail: '日記：還沒有日記' };
      const show = `日記：${cats[diary.cat].name}的日記，${diary.date}`;
      // 日記裡可能寫著玩家取的名字，回報時換掉
      const lines = diary.lines.join('');
      return { from: 'diary', show, detail: `${show}｜${profile.name ? lines.replaceAll(profile.name, '玩家') : lines}` };
    }
    const place = NAV.find((n) => n.id === focus);
    const show = `島上：${place ? place.label : '桐桐貓貓島'}`;
    return { from: 'island', show, detail: show };
  }

  function openReport() {
    sound.unlock();
    stopSpeaking();
    reportWhere = reportContext();
    reportKind = null;
    reportKinds.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    $('report-where').textContent = reportWhere.show;
    $('report-text').value = '';
    $('report-form').hidden = false;
    $('report-error').hidden = true;
    $('report-copy-fallback').hidden = true;
    $('report-copy-text').value = '';
    $('report-done').hidden = true;
    $('report-send').hidden = false;
    $('report-send').disabled = true;
    $('report-ok').hidden = true;
    $('report-card').hidden = false;
    $('report-card').scrollTop = 0;
    track('report_open', { what: reportWhere.from });
  }

  function closeReport() {
    if (speaking === reportReader) stopSpeaking();
    $('report-card').hidden = true;
  }

  $('report-open').addEventListener('click', () => {
    if ($('report-card').hidden) openReport();
    else closeReport();
  });
  $('report-close').addEventListener('click', closeReport);
  $('report-ok').addEventListener('click', closeReport);
  reportKinds.forEach((button) => button.addEventListener('click', () => {
    reportKind = button;
    reportKinds.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    $('report-send').disabled = false;
    sound.play('pop');
  }));
  $('report-read').addEventListener('click', () => {
    if (speaking === reportReader) {
      stopSpeaking();
      return;
    }
    const text = $('report-done').hidden
      ? `回報問題。${plainText($('report-instructions').textContent)}可以選：${reportKinds.map((b) => plainText(b.textContent)).join('、')}。${plainText($('report-note').textContent)}`
      : plainText($('report-done').textContent).replace(/\s+/g, '');
    speak(text, reportReader);
    track('read_aloud', { what: 'report' });
  });

  $('report-send').addEventListener('click', async () => {
    if (!reportKind || !reportWhere) return;
    const kind = plainText(reportKind.textContent);
    const description = $('report-text').value.trim();
    const button = $('report-send');
    button.disabled = true;
    const where = reportWhere;
    if (PREVIEW) {
      const draft = ['桐桐貓貓島試玩回報', kind, where.show, `畫面：${innerWidth}×${innerHeight}`, description].filter(Boolean).join('\n');
      try {
        await navigator.clipboard.writeText(draft);
      } catch {
        if (reportWhere !== where || $('report-card').hidden) return;
        const field = $('report-copy-text');
        field.value = draft;
        $('report-copy-fallback').hidden = false;
        field.focus();
        field.select();
        button.disabled = false;
        return;
      }
      if (reportWhere !== where || $('report-card').hidden) return;
    } else {
      const fields = {
        [REPORT_FIELDS.kind]: kind,
        [REPORT_FIELDS.where]: where.detail,
        [REPORT_FIELDS.text]: description,
        [REPORT_FIELDS.device]: `${location.host || '本機檔案'}｜${innerWidth}×${innerHeight}｜${navigator.userAgent}`,
      };
      $('report-error').hidden = true;
      try {
        // Google 表單不回 CORS 標頭，只能用 no-cors 送：送得出去就算成功，看不到表單的回覆
        await fetch(`${REPORT_FORM}/formResponse`, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(fields) });
      } catch {
        // 小朋友打的字不放進網址（會留在瀏覽紀錄），到表單上再打一次
        const link = new URL(`${REPORT_FORM}/viewform`);
        link.searchParams.set('usp', 'pp_url');
        Object.entries(fields).forEach(([key, value]) => {
          if (key !== REPORT_FIELDS.text) link.searchParams.set(key, value);
        });
        $('report-link').href = link.href;
        $('report-error').hidden = false;
        $('report-error').scrollIntoView({ block: 'nearest' });
        button.disabled = false;
        return;
      }
      track('report_send', { what: reportKind.dataset.kind });
    }
    if (speaking === reportReader) stopSpeaking();
    sound.play('stamp');
    $('report-form').hidden = true;
    $('report-done').hidden = false;
    button.hidden = true;
    $('report-ok').hidden = false;
  });

  // ---------- 破紀錄橫幅 ----------
  function setJumpDock(active) {
    const dock = $('dock'),
      notice = $('toast');
    dock.hidden = !active;
    $('app').classList.toggle('jumping', active);
    if (active) {
      notice.hidden = true;
    }
    if (active) dock.querySelector('.dock__side').appendChild(notice);
    else if (dock.contains(notice)) $('bottom').before(notice);
  }

  function showToast(title, text) {
    const toast = $('toast');
    // 開著島主卡時，跳臺控制列可能在卡片下面。
    const dock = $('dock');
    if (!dock.hidden && !document.querySelector('.card:not([hidden])')) dock.querySelector('.dock__side').appendChild(toast);
    else if (dock.contains(toast)) $('bottom').before(toast);
    $('toast-title').textContent = title;
    $('toast-text').textContent = text;
    toast.hidden = false;
    toast.style.animation = 'none';
    void toast.offsetWidth;
    toast.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3400);
  }

  // ---------- 卡片 ----------
  function closeCards() {
    if (!$('cloud-restore').hidden) closeRestore();
    document.querySelectorAll('.card').forEach((card) => {
      card.hidden = true;
    });
    $('weather-open').setAttribute('aria-expanded', 'false');
    // 卡片打開時搖桿會被蓋住，先放開，島主才不會一直走
    if (stickHold.id !== null) releaseStick();
    stopSpeaking();
    diaryOpen = false;
    coachOpen = false;
    learnOpen = false;
    openCatIndex = null;
    openIslandId = null;
    const wasChat = chatIndex !== null;
    chatIndex = null;
    homeAfterProfile = false;
    scene.chatEnd();
    // 聊完鏡頭回到島主身上（卡片都收起來才算得準，所以等這一輪結束）
    if (wasChat && focus === 'owner') requestAnimationFrame(() => { if (focus === 'owner' && chatIndex === null) scene.follow('owner', insets()); });
    $('reset-confirm').hidden = true;
    $('reset-ask').hidden = false;
  }
  function closeToHome() {
    const goHome = homeAfterProfile;
    closeCards();
    if (goHome) goIsland('park1', true, true);
  }
  document.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', closeToHome));
  $('profile-go-home').addEventListener('click', closeToHome);
  // 看完島的故事，接著問要叫什麼名字
  $('story-start').addEventListener('click', () => {
    // 島上還沒有貓：先去貓貓領養島領第一批貓，領完再問名字
    if (starterMode()) {
      goIsland('adopt');
      return;
    }
    if (profile.asked) {
      goIsland('park1', true, true);
      return;
    }
    openProfile(true);
    homeAfterProfile = true;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (birthday) return leaveBirthday();
    if ($('report-card').hidden) closeCards();
    else closeReport();
  });

  $('help-open').addEventListener('click', () => {
    const open = !$('help-card').hidden;
    closeCards();
    if (!open) renderHelp();
    $('help-card').hidden = open;
    if (!open) $('help-card').scrollTop = 0;
  });

  // 「怎麼玩」只介紹已經開放的島：data-need 列的島有一座開了才顯示，data-hide 的島開了就藏起來
  function renderHelp() {
    for (const node of $('help-card').querySelectorAll('[data-need], [data-hide]')) {
      const need = node.dataset.need ? node.dataset.need.split(' ').some((id) => opened(id)) : true;
      const hide = node.dataset.hide ? node.dataset.hide.split(' ').some((id) => opened(id)) : false;
      node.hidden = !need || hide;
    }
  }

  function soundUi() {
    $('sound-toggle').setAttribute('aria-pressed', String(sound.on));
    $('sound-label').textContent = sound.on ? '聲音開' : '聲音關';
    $('sound-wave').style.display = sound.on ? '' : 'none';
  }
  $('sound-toggle').addEventListener('click', () => {
    sound.set(!sound.on);
    if (sound.on) sound.unlock();
    soundUi();
    save();
  });
  soundUi();

  // 島嶼卡：現在誰在這座島上
  function openIsland(id) {
    const copy = ISLAND_COPY[id];
    closeCards();
    openIslandId = id;
    $('island-label').textContent = copy.label;
    $('island-title').textContent = copy.title;
    $('island-lede').textContent = copy.lede;
    $('island-text').textContent = copy.text;
    renderIsland();
    $('island-sit').hidden = atHome || !scene.ownerCanSit(id);
    $('island-card').hidden = false;
  }
  $('island-sit').addEventListener('click', () => {
    if (openIslandId && scene.ownerSit(openIslandId)) showToast('坐下來休息', `${ownerLabel()}走過去坐下了`);
  });

  function renderIsland() {
    if (!openIslandId) return;
    const here = scene.islandCats(openIslandId);
    $('island-count').textContent = here.length ? `現在有 ${here.length} 隻貓在這裡` : '現在沒有貓在這裡，等等就會有貓來';
    const box = $('island-cats');
    const key = here.join(',');
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.replaceChildren();
    here.forEach((index) => {
      const info = scene.catInfo(index);
      const chip = el('button', 'chip');
      chip.type = 'button';
      const dot = el('i', 'dot');
      dot.style.background = cats[index].coat.body;
      chip.append(dot, cats[index].name);
      if (info && info.sleeping) chip.append(el('small', '', '睡覺中'));
      if (info && info.inside) chip.append(el('small', '', '在屋裡'));
      if (info && info.hiding) chip.append(el('small', '', '躲紙箱'));
      if (info && info.writing) chip.append(el('small', '', '寫日記'));
      if (info && info.performing) chip.append(el('small', '', '表演中'));
      if (info && info.lost) chip.append(el('small', '', '迷路了'));
      chip.addEventListener('click', () => meetCat(index, 'island_card'));
      box.append(chip);
    });
  }

  // ---------- 島主之家：回到島上先到這裡，報告最近的新鮮事 ----------
  const homeReader = { button: $('home-read'), label: $('home-read-label'), idle: '唸給我聽' };
  if (!synth) $('home-read').hidden = true;
  let homeItems = [];
  // 第一次打開網站看到的是歡迎，之後才是歡迎回來
  let firstVisit = !stored.storySeen;

  function buildHomeItems() {
    const latest = diaries[diaries.length - 1];
    homeItems = composeNews({
      today: dayKey(),
      previousDay,
      events: newsLog,
      diary: latest ? { name: cats[latest.cat].name, line: latest.lines[0] } : null,
      names: owned().map((i) => cats[i].name),
      // 第一次來還要選樣子，新鮮事少一點，不用捲那麼遠
      limit: firstVisit ? 3 : 5,
    });
    if (!homeItems.length && starterMode()) {
      homeItems.push({ tag: '島上公告', text: '歡迎回家！想找貓貓作伴時，可以去貓貓領養島看看喔。' });
    }
  }

  function renderHome() {
    $('home-title').textContent = firstVisit ? '這裡是你的家！' : `${ownerLabel()}，歡迎回來！`;
    $('home-news').replaceChildren(...homeItems.map((item) => {
      const li = el('li', 'news-item');
      li.append(el('span', 'news-item__tag', item.tag), el('span', 'news-item__text', item.text));
      return li;
    }));
    const noLook = !profile.avatar;
    $('home-pick').hidden = !noLook;
    $('home-change').hidden = noLook;
    $('home-go').textContent = noLook ? '先選島主的樣子' : '出門逛島';
    $('home-go').disabled = noLook;
    renderSleep();
  }

  function openHome() {
    closeCards();
    stopSpeaking();
    buildHomeItems();
    renderHome();
    $('home-card').hidden = false;
    $('home-card').scrollTop = 0;
  }

  $('home-read').addEventListener('click', () => {
    if (speaking === homeReader) {
      stopSpeaking();
      return;
    }
    speak(`${plainText($('home-title').textContent)}最近島上的新鮮事：${homeItems.map((item) => item.text).join('')}`, homeReader);
    track('read_aloud', { what: 'home' });
  });
  $('home-change').addEventListener('click', () => openProfile());
  $('home-go').addEventListener('click', () => {
    sound.unlock();
    firstVisit = false;
    followOwner();
  });
  // 在家看島：島主待在家，玩法回到原本的樣子；要出門再按「出門逛島」或「跟著島主走」
  $('home-stay').addEventListener('click', () => {
    sound.unlock();
    firstVisit = false;
    atHome = true;
    save();
    closeCards();
    syncOwnerButtons();
    scene.ownerGoIsland('park1');
    updateNav();
    showToast('島主在家休息', '點島就飛過去看，點貓貓看牠的資料');
  });

  // 在家看島：點貓看貓卡（原本的玩法）；出門逛島：跟貓聊天
  function meetCat(index, via) {
    if (atHome) openCat(index, via);
    else openChat(index, via);
  }

  // 鏡頭跟著島主走：點地上或推搖桿就走、點貓貓就聊天
  function followOwner() {
    if (asleep()) {
      goIsland('park1', true, true);
      showToast('島主正在睡覺', '按「起床」才可以出門逛島');
      return;
    }
    if (!profile.avatar) {
      goIsland('park1');
      showToast('先選島主的樣子', '選好就可以出門逛島');
      return;
    }
    if (atHome) {
      atHome = false;
      save();
    }
    closeCards();
    focus = 'owner';
    followingCoach = false;
    ownerJumping = false;
    ownerOnStage = false;
    syncOwnerButtons();
    setJumpDock(false);
    $('stage-dock').hidden = true;
    $('race-dock').hidden = true;
    measureBottom();
    scene.follow('owner', insets());
    track('island_view', { island: 'owner' });
    updateNav();
    showToast('出門逛島', '點地上或推搖桿走路，點貓貓可以聊天');
  }

  // ---------- 跟貓聊天 ----------
  let chatIndex = null;

  function chatSay(text) {
    $('chat-line').textContent = text;
    speak(text);
  }

  function openChat(index, via) {
    sound.unlock();
    closeCards();
    chatIndex = index;
    track('cat_open', { what: via });
    see('cats', index);
    const { busy } = scene.chatStart(index);
    scene.meow(index);
    const cat = cats[index];
    setCatPortrait($('chat-swatch'), cat);
    $('chat-coat').textContent = cat.coat.label;
    $('chat-name').textContent = cat.name;
    const info = scene.catInfo(index);
    $('chat-card').hidden = false;
    $('chat-card').scrollTop = 0;
    // 跟著島主走的時候，鏡頭讓出卡片的位置，才看得到島主和貓
    if (focus === 'owner') scene.follow('owner', insets());
    chatSay(busy ? chatBusy(info && info.doing) : chatGreeting(cat, who(), Math.random()));
  }

  $('chat-pet').addEventListener('click', () => {
    if (chatIndex === null) return;
    scene.chatPet();
    chatSay(chatPet(Math.random()));
  });
  $('chat-doing').addEventListener('click', () => {
    if (chatIndex === null) return;
    const info = scene.catInfo(chatIndex);
    chatSay(chatDoing(info && info.doing));
  });
  $('chat-best').addEventListener('click', () => {
    if (chatIndex === null) return;
    const best = bestPerCat(records).get(chatIndex);
    chatSay(chatBest(best && best.cm, best && LEVELS[best.level].name));
  });
  $('chat-diary').addEventListener('click', () => {
    if (chatIndex === null) return;
    const mine = diaries.filter((d) => d.cat === chatIndex).pop();
    chatSay(chatDiary(mine && mine.lines[0]));
  });
  $('chat-info').addEventListener('click', () => {
    if (chatIndex !== null) openCat(chatIndex, 'chat');
  });

  // 貓卡
  // via：從哪裡點進來的（3d、island_card、box），給 GA 看大家怎麼找到貓
  function openCat(index, via) {
    sound.unlock();
    closeCards();
    openCatIndex = index;
    track('cat_open', { what: via });
    see('cats', index);
    scene.meow(index);
    renderCat();
    $('cat-card').hidden = false;
  }

  function renderCat() {
    const index = openCatIndex;
    if (index === null) return;
    const cat = cats[index];
    setCatPortrait($('cat-swatch'), cat);
    $('cat-coat').textContent = cat.coat.label;
    $('cat-name').textContent = cat.name;
    $('cat-personality').textContent = personality(cat);
    const info = scene.catInfo(index);
    $('cat-doing').textContent = info ? info.doing : '';
    const best = bestPerCat(records).get(index);
    const bestNode = $('cat-best');
    bestNode.replaceChildren();
    if (best) {
      bestNode.append(el('b', '', String(best.cm)), ` 公分（${LEVELS[best.level].name}）`);
      const rank = leaderboard(records, 'all', cats.length).find((r) => r.cat === index);
      if (rank) bestNode.append(`，全島第 ${rank.rank} 名`);
    } else {
      bestNode.textContent = '還沒跳過';
    }
    // 跑步：跑最快的那一次、在跑步排行第幾名、拿過幾次第一名
    const runNode = $('cat-run');
    runNode.replaceChildren();
    const run = raceLeaderboard(raceBoard, cats.length).find((r) => r.cat === index);
    if (run) {
      runNode.append(el('b', '', secondsText(run.best)), ` 秒，全島第 ${run.rank} 名`);
      if (run.wins) {
        // 手機上放不下一行時，整段「拿過幾次第一名」一起換行，不要把「第一名」拆開
        const wins = el('span', '', `拿過 ${run.wins} 次第一名`);
        wins.style.whiteSpace = 'nowrap';
        runNode.append('，', wins);
      }
    } else {
      runNode.textContent = '還沒比過賽';
    }
    const levels = $('cat-levels');
    levels.replaceChildren();
    LEVEL_KEYS.forEach((key) => {
      const r = bestPerCat(records, key).get(index);
      const box = el('div', `level-best level-best--${key}`);
      box.append(el('span', '', LEVELS[key].short), el('b', '', r ? String(r.cm) : '—'));
      levels.append(box);
    });
    const following = scene.focusId === 'follow' && !followingCoach;
    $('cat-follow').textContent = following ? '停止跟著' : '跟著牠走';
    const written = diaries.filter((d) => d.cat === index).length;
    $('cat-diary').hidden = written === 0;
    $('cat-diary').textContent = `看牠的日記（${written} 篇）`;
  }

  $('cat-follow').addEventListener('click', () => {
    if (openCatIndex === null) return;
    if (scene.focusId === 'follow' && !followingCoach) {
      scene.clearFollow();
      focus = 'free';
    } else {
      focus = 'follow';
      followingCoach = false;
      setJumpDock(false);
      $('stage-dock').hidden = true;
      $('race-dock').hidden = true;
      measureBottom();
      scene.follow(openCatIndex, insets());
      track('cat_follow', { what: 'cat' });
    }
    updateNav();
    renderCat();
  });

  // 打開這隻貓最新的那一篇日記
  $('cat-diary').addEventListener('click', () => {
    if (openCatIndex === null) return;
    const latest = diaries.map((d, i) => [d, i]).filter(([d]) => d.cat === openCatIndex).pop();
    if (latest) openDiary(diaries.length - 1 - latest[1]);
  });

  // 排行榜卡
  function openRank() {
    closeCards();
    renderRank();
    $('rank-card').hidden = false;
  }

  function rankNote() {
    return rankKind === 'race'
      ? '每隻貓只算牠跑最快的那一次，跑一圈用的秒數越少越快。島主一起跑的不算，這裡只比貓貓。'
      : `每隻貓只算牠跳最高的那一次。名字旁邊蓋了「${stampChar(profile)}」字章的，是${who()}幫忙按的。`;
  }

  function renderRank() {
    const racing = rankKind === 'race';
    document.querySelectorAll('#rank-kinds .tab').forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.kind === rankKind)));
    document.querySelectorAll('#rank-levels .tab').forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.level === rankLevel)));
    $('rank-levels').hidden = racing;
    $('rank-title').textContent = racing ? '這次誰跑最快？' : '這次誰跳最高？';
    $('rank-note').textContent = rankNote();
    if (racing) {
      renderRaceRank();
      return;
    }
    const rows = leaderboard(records, rankLevel, 10);
    const list = $('rank-list');
    list.replaceChildren();
    rows.forEach((r) => {
      const li = el('li', 'rank-row');
      li.append(el('span', `medal medal--${r.rank}`, String(r.rank)));
      const dot = el('i', 'dot');
      dot.style.background = cats[r.cat].coat.body;
      li.append(dot);
      const name = el('span', 'rank-row__name', cats[r.cat].name);
      if (r.tong) {
        const badge = el('span', 'tong-badge', stampChar(profile));
        badge.title = `${who()}幫忙按的`;
        name.append(badge);
      }
      li.append(name);
      li.append(el('span', `level-tag level-tag--${r.level}`, LEVELS[r.level].short));
      const cm = el('span', 'rank-row__cm', String(r.cm));
      cm.append(el('small', '', '公分'));
      li.append(cm);
      list.append(li);
    });
    $('rank-empty').hidden = rows.length > 0;
    $('rank-empty').textContent = rankLevel === 'all' ? '還沒有成績，貓貓正在暖身。' : '這座跳臺還沒有成績，貓貓正在排隊。';
    const tongJumps = records.filter((r) => r.tong).length;
    $('rank-summary').textContent = records.length
      ? `這次一共跳了 ${records.length} 次，${who()}幫忙按了 ${tongJumps} 次。`
      : '這次還沒有人跳。';
  }

  // 跑步排行：秒數越少越前面；跑過第一名的貓旁邊寫第一名幾次
  function renderRaceRank() {
    const rows = raceLeaderboard(raceBoard, 10);
    const list = $('rank-list');
    list.replaceChildren();
    rows.forEach((r) => {
      const li = el('li', 'rank-row');
      li.append(el('span', `medal medal--${r.rank}`, String(r.rank)));
      const dot = el('i', 'dot');
      dot.style.background = cats[r.cat].coat.body;
      li.append(dot);
      li.append(el('span', 'rank-row__name', cats[r.cat].name));
      li.append(r.wins ? el('span', 'level-tag level-tag--win', `第一名 ${r.wins} 次`) : el('span'));
      const sec = el('span', 'rank-row__cm', secondsText(r.best));
      sec.append(el('small', '', '秒'));
      li.append(sec);
      list.append(li);
    });
    $('rank-empty').hidden = rows.length > 0;
    $('rank-empty').textContent = '還沒有比賽成績，貓貓正在田徑場暖身。';
    const champ = raceTopWinner(raceBoard);
    $('rank-summary').textContent = raceBoard.races
      ? `這次一共比了 ${raceBoard.races} 場${champ ? `，最常跑第一名的是${cats[champ.cat].name}（${champ.wins} 次）` : ''}。`
      : '這次還沒有比賽。';
  }

  document.querySelectorAll('#rank-kinds .tab').forEach((tab) => tab.addEventListener('click', () => {
    rankKind = tab.dataset.kind;
    renderRank();
  }));
  document.querySelectorAll('#rank-levels .tab').forEach((tab) => tab.addEventListener('click', () => {
    rankLevel = tab.dataset.level;
    renderRank();
  }));
  $('mini-board').addEventListener('click', () => goIsland('rank'));
  $('reset-open').addEventListener('click', () => {
    $('reset-ask').hidden = true;
    $('reset-confirm').hidden = false;
  });
  $('reset-no').addEventListener('click', () => {
    $('reset-confirm').hidden = true;
    $('reset-ask').hidden = false;
  });
  $('reset-yes').addEventListener('click', () => {
    records = [];
    jumpCount = 0;
    raceBoard = sanitizeRaceBoard(null);
    save();
    refreshBoards();
    $('reset-confirm').hidden = true;
    $('reset-ask').hidden = false;
    showToast('新的一輪開始！', '大家重新比，看這次誰跳最高、誰跑最快');
  });

  const foundInBox = new Map();
  const boardIsland = createBoardIsland({
    $, el, cats, owned, catIcon: CAT_ICON,
    getMatch: currentMatch, startMatch: startBoardMatch, playMove: playBoardMove,
  });

  // 3D 場景裡點到的東西
  scene.onPick((pick) => {
    sound.unlock();
    if (pick.type === 'facility') {
      goIsland(pick.id);
    } else if (pick.type === 'island') {
      // 已經在這座島上（或正跟著島主逛）：點地上就是島主走過去；在家看島就跟原本一樣飛過去看
      if (pick.point && profile.avatar && !atHome && (focus === pick.id || focus === 'owner')) scene.ownerWalkTo(pick.point, pick.id);
      else goIsland(pick.id);
    } else if (pick.type === 'owner') openProfile();
    else if (pick.type === 'ownerHome') {
      if (focus === 'park1' && opened('park1')) openHome();
      else goIsland('park1');
    } else if (pick.type === 'shop') {
      if (focus === 'shop' && opened('shop')) openShop();
      else goIsland('shop');
    } else if (pick.type === 'adopt') {
      if (focus === 'adopt') openAdopt();
      else goIsland('adopt');
    } else if (pick.type === 'goMatch' || pick.type === 'goTeacher') {
      if (!opened('go')) return goIsland('go');
      goIsland('go', true);
      boardIsland.open(pick.type === 'goTeacher' ? 'go' : 'play');
    } else if (pick.type === 'cat') meetCat(pick.index, '3d');
    else if (pick.type === 'coach') openCoach();
    else if (!opened('learn') && ['teacher', 'podium', 'board'].includes(pick.type)) goIsland('learn');
    else if (pick.type === 'teacher' || pick.type === 'podium') atLearn(openLearn);
    else if (pick.type === 'board') atLearn(openLesson);
    else if (pick.type === 'box') {
      const hiding = scene.peekBox(pick.spot);
      track('box_peek', { result: hiding !== null ? 'found' : 'empty' });
      if (hiding !== null) {
        // 同一隻貓一分鐘內再點只算一次，連點同一個紙箱不會一直累積
        if (Date.now() - (foundInBox.get(hiding) || 0) > 60000) tally('boxes');
        foundInBox.set(hiding, Date.now());
        meetCat(hiding, 'box');
      } else {
        sound.play('pop');
      }
    }
  });

  // 打開的卡片每秒更新一次（貓會走來走去）
  setInterval(() => {
    // 演出只暫停場景互動。到期照常入島，通知和新島介紹等回到島上再顯示。
    checkArrival();
    writeSheets();
    if (birthday) return;
    if (openIslandId) renderIsland();
    if (openCatIndex !== null) {
      const info = scene.catInfo(openCatIndex);
      if (info) $('cat-doing').textContent = info.doing;
    }
    if (diaryOpen) renderWriters();
    if (coachOpen) renderCoach();
    sleepTick();
    if (asleep() && !$('home-card').hidden) renderSleep();
    // 還沒有作業時更新等待時間，新作業到了由 writeSheets 顯示選單。
    if (present && learnOpen && sheetIndex >= stack.length && !homework.pile) renderLearn();
    // 帶貓中的倒數（字一樣就不換，注音才不會一直重畫）
    if (pending && !$('adopt-card').hidden) {
      const line = `我出門去帶${cats[pending.cat].name}回來了，還要 ${waitText(pending, Date.now())}才會到。等牠到了，才可以再領養下一隻喔！`;
      if (plainText($('adopt-say').textContent) !== line) $('adopt-say').textContent = line;
    }
  }, 1000);

  window.addEventListener('resize', () => {
    scene.resize();
    measureBottom();
    if(LEVELS[focus]&&!$('dock').hidden)scene.focus(focus,insets());
  });
  document.addEventListener('pointerdown', () => sound.unlock(), { once: true });

  refreshBoards();
  updateNav();
  applyName();
  syncOwnerButtons();
  if (asleep()) {
    atHome = true;
    scene.ownerSleep(true);
    const before = power(profile);
    const gained = sleepTick();
    if (gained) setTimeout(() => showToast('睡得好飽！', `睡覺的時候補了 ${gained} 個電（${before} 個變 ${power(profile)} 個）`), 600);
  }
  renderWallet();
  // 第一次來先看故事，看完問名字和樣子；再來就直接回到島主之家，先聽最近的新鮮事
  // 關掉網頁的時候貓已經帶回來了，打開就先搬上島
  checkArrival();
  if (CHOIR_TEST) {
    const picker = $('choir-count');
    picker.hidden = false;
    const count = owned().length;
    const choices = new Set([0, ...Array.from({ length: 12 }, (_, i) => i + 3), 34, 35, 50, 100, count]);
    for (const n of [...choices].sort((a, b) => a - b)) picker.add(new Option(n + ' 隻', n));
    picker.value = count;
    picker.onchange = () => location.search = '?cats=' + picker.value;
    const tryAdopt = new URLSearchParams(location.search).get('island') === 'adopt';
    const startIsland = tryAdopt || !opened('stage') ? 'adopt' : count === UNLOCK.track ? 'track' : 'stage';
    goIsland(startIsland, true, true);
  } else if (!storySeen) {
    openStory();
  } else if (!bridgeSeen) {
    // 玩過舊版的島主：先講貓貓們去夏令營了，再去領養
    openBridge();
  } else if (starterMode()) {
    goIsland(asleep() ? 'park1' : 'adopt', true, true);
  } else if (!profile.asked) {
    openProfile(true);
    homeAfterProfile = true;
  } else {
    goIsland('park1', true, true);
    if (opened('go') && !introduced.includes('go')) introduceIslands(0);
  }
  tallied();
  if (!CHOIR_TEST) initWeatherControls({ $, scene, closeCards, preview: PREVIEW, storeKey: STORE_KEY + ':weather-city' });
  // 有暗號就先對一次雲端；有名字還沒有暗號（連不上或舊版取的名字）就補開一張
  if (profile.cloud.code) syncNow({ force: true });
  else if (profile.name) linkCloud();
}

// 一個存檔只有一個遊戲分頁寫入。第二個分頁等待，取得鎖後才讀取當下的存檔。
function boot(hotData) {
  if (CHOIR_TEST || !navigator.locks) {
    start(hotData);
    return;
  }
  const wait = $('island-other-tab');
  const controller = new AbortController();
  const ended = new Promise((resolve) => window.addEventListener('pagehide', () => {
    controller.abort();
    resolve();
  }, { once: true }));
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload();
  });
  wait.hidden = false;
  let granted = false;
  navigator.locks.request(STORE_KEY, { signal: controller.signal }, async () => {
    granted = true;
    wait.hidden = true;
    start(hotData, true);
    await ended;
  }).catch((error) => {
    if (error.name === 'AbortError') return;
    if (granted) throw error;
    wait.hidden = true;
    start(hotData);
  });
}

// 美術檔載入失敗時仍可使用原本的貓咪和小屋，存檔與同步照常啟動。
let models;
async function prepareIsland() {
  let timer;
  try {
    models = await Promise.race([
      import('./village.js').then(({ loadModels }) => loadModels()),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('模型下載逾時')), 15000);
      }),
    ]);
  } catch (error) {
    console.warn('使用備用模型', error);
  } finally {
    clearTimeout(timer);
    $('gather').remove();
  }
  const hot = window.claude?.hot;
  if (hot?.ready) hot.ready(boot);
  else boot(hot?.data ?? {});
}
// 舊首頁若載入新版主程式，先更新頁面再啟動，避免讀寫存檔後才發現缺少新介面。
if ($('birthday') && $('learn-units')) {
  prepareIsland();
} else {
  const url = new URL(location.href);
  if (url.searchParams.get('island-version') !== 'homework-1') {
    url.searchParams.set('island-version', 'homework-1');
    location.replace(url.href);
  } else {
    $('gather').textContent = '貓貓島更新中，請稍後重新整理';
  }
}
