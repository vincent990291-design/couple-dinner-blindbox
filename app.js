const MODE_LABELS = {
  all: "都可以听你的",
  delivery: "🛵 窝家点外卖",
  dineout: "🥢 牵手出去吃",
  cook: "🍳 一起自己做"
};

const FLAVOR_LABELS = {
  all: "随便交给命运",
  spicy: "🌶️ 过瘾香辣",
  light: "🥬 温柔清淡",
  indulgent: "🍔 快乐放纵餐"
};

const AVATARS = ["🐻", "🐰", "🐱", "🦊", "🌸", "🎀", "🍓", "🌙", "✨", "🧁", "☕️", "🍒"];

function escapeHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeSetItem(key, val) {
  try {
    localStorage.setItem(key, val);
    return true;
  } catch (err) {
    if (err && (err.name === "QuotaExceededError" || err.code === 22 || err.code === 1014)) {
      try {
        if (Array.isArray(appState.diary)) {
          appState.diary = appState.diary.slice(0, 15).map((item, idx) =>
            idx >= 5 && item.photo ? { ...item, photo: "" } : item
          );
          localStorage.setItem("bb_diary", JSON.stringify(appState.diary));
        }
        if (key !== "bb_diary") localStorage.setItem(key, val);
        showToast("💡 本地存储接近上限，已自动清理较早的日记配图");
        return true;
      } catch (_) {}
    }
    showToast("💡 浏览器存储已满或处于无痕模式，本次修改仅在当前页生效");
    return false;
  }
}

function safeRemoveItem(key) {
  try { localStorage.removeItem(key); } catch (_) {}
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function safeGetItem(key, fallback = "") {
  try {
    return localStorage.getItem(key) || fallback;
  } catch (_) {
    return fallback;
  }
}

function todayDateKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function loadDailyVeto() {
  const key = todayDateKey();
  const saved = loadJSON("bb_veto_daily", null);
  if (saved && saved.date === key && saved.left) {
    return saved.left;
  }
  const fresh = { A: 1, B: 1 };
  safeSetItem("bb_veto_daily", JSON.stringify({ date: key, left: fresh }));
  return fresh;
}

function saveDailyVeto(left) {
  safeSetItem("bb_veto_daily", JSON.stringify({ date: todayDateKey(), left }));
}

const appState = {
  activeTab: "draw",
  step: "cover", // cover | q1 | q2 | box | result
  mode: "all",
  flavor: "all",
  budget: "all",
  eggFilter: "ALL",
  musicMode: "sfx", // "bgm" | "sfx" | "mute"
  isAnimating: false,
  playerA: safeGetItem("bb_name_a", "我"),
  playerB: safeGetItem("bb_name_b", "对象"),
  avatarA: safeGetItem("bb_avatar_a", "🐻"),
  avatarB: safeGetItem("bb_avatar_b", "🐰"),
  avatarImgA: safeGetItem("bb_avatar_img_a", ""),
  avatarImgB: safeGetItem("bb_avatar_img_b", ""),
  taboos: loadJSON("bb_taboos", []),
  favIds: loadJSON("bb_fav_ids", []),
  blackIds: loadJSON("bb_black_ids", []),
  customDishes: loadJSON("bb_custom_dishes", []),
  customEggs: loadJSON("bb_custom_eggs", []),
  diary: loadJSON("bb_diary", []),
  menuFilter: "all",
  menuSearch: "",
  pendingDiaryPhoto: "",
  vetoLeft: loadDailyVeto(),
  rejectedDishes: [],
  seenDishIds: new Set(),
  currentDish: null,
  currentEgg: null,
  currentVerdict: "",
  lastCardDataUrl: "",
  lastShareDish: null,
  lastShareEgg: null,
  lastSharePhoto: "",
  lastShareVerdict: "",
  motionState: "unknown"
};

function allDishes() { return [...appState.customDishes, ...DISHES]; }
function allEggs() { return [...appState.customEggs, ...EGGS]; }

// Web Audio API 轻量合成音效 + 樱花八音盒轻音乐
let audioCtx = null;
let bgmTimer = null;
let bgmStep = 0;
const BGM_NOTES = [523.25, 659.25, 783.99, 987.77, 880.0, 659.25, 587.33, 698.46, 523.25, 587.33, 659.25, 783.99];

function ensureAudioCtx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!audioCtx && AudioCtx) audioCtx = new AudioCtx();
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

function startBgm() {
  stopBgm();
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  bgmTimer = setInterval(() => {
    if (appState.musicMode !== "bgm") return;
    try {
      const now = ctx.currentTime;
      const freq = BGM_NOTES[bgmStep % BGM_NOTES.length];
      bgmStep += 1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.72);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.75);
    } catch (_) {}
  }, 560);
}

function stopBgm() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function renderMusicButtons() {
  const fab = document.getElementById("musicToggleBtn");
  const fabIcon = document.getElementById("musicFabIcon");
  const sb = document.getElementById("sidebarMusicBtn");
  if (appState.musicMode === "bgm") {
    fabIcon.textContent = "🎵";
    fab.classList.add("playing");
    sb.textContent = "🎵 轻音乐+音效：开启";
  } else if (appState.musicMode === "sfx") {
    fabIcon.textContent = "🔊";
    fab.classList.remove("playing");
    sb.textContent = "🔊 仅音效（点开轻音乐）";
  } else {
    fabIcon.textContent = "🔇";
    fab.classList.remove("playing");
    sb.textContent = "🔇 已静音（点此开启）";
  }
}

function cycleMusicMode() {
  if (appState.musicMode === "sfx") {
    appState.musicMode = "bgm";
    startBgm();
    showToast("🎵 已开启樱花八音盒轻音乐 + 音效");
  } else if (appState.musicMode === "bgm") {
    appState.musicMode = "mute";
    stopBgm();
    showToast("🔇 已静音");
  } else {
    appState.musicMode = "sfx";
    stopBgm();
    showToast("🔊 已开启拆盒音效");
  }
  renderMusicButtons();
}

function playTone(type) {
  if (appState.musicMode === "mute") return;
  try {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (type === "rattle") {
      [0, 0.12, 0.24, 0.36, 0.48].forEach((offset, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220 + i * 35, now + offset);
        gain.gain.setValueAtTime(0.08, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.09);
      });
    } else if (type === "pop") {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.11, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.22);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.24);
      });
    } else if (type === "roast") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.32);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  } catch (_) {}
}

function fireConfetti() {
  const canvas = document.getElementById("confettiCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ["#E85D88", "#FF85AB", "#E5B576", "#FFD1E1", "#8E54E9"];
  const particles = Array.from({ length: 46 }, () => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * 60,
    y: canvas.height * 0.45,
    vx: (Math.random() - 0.5) * 12,
    vy: -Math.random() * 11 - 3,
    size: 6 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * 360,
    life: 65
  }));
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of particles) {
      if (p.life <= 0) continue;
      alive = true;
      p.x += p.vx; p.y += p.vy; p.vy += 0.38; p.rot += 8; p.life -= 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
    if (alive) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(tick);
}

// ==========================================
// 导航与分步控制
// ==========================================
function switchTab(tabName) {
  appState.activeTab = tabName;
  const map = { draw: "tabDraw", eggs: "tabEggs", diary: "tabDiary", profile: "tabProfile" };
  Object.entries(map).forEach(([key, id]) => {
    document.getElementById(id).classList.toggle("hidden", key !== tabName);
  });
  document.querySelectorAll(".bottom-tab, .sidebar-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  if (tabName === "draw" && appState.step === "cover") renderCoverMeta();
  if (tabName === "eggs") renderEggsTab();
  if (tabName === "diary") renderDiaryTab();
  if (tabName === "profile") renderProfileTab();
}

function setStep(stepName) {
  appState.step = stepName;
  const map = { cover: "stepCover", q1: "stepQ1", q2: "stepQ2", box: "stepBox", result: "stepResult" };
  Object.entries(map).forEach(([key, id]) => {
    document.getElementById(id).classList.toggle("hidden", key !== stepName);
  });
  if (stepName === "cover") renderCoverMeta();
  if (stepName === "box") renderBoxSummary();
  if (stepName === "result") renderResultView();
}

function avatarHTML(who) {
  const img = who === "A" ? appState.avatarImgA : appState.avatarImgB;
  const emoji = who === "A" ? appState.avatarA : appState.avatarB;
  return img ? `<img src="${img}" class="inline-avatar-img" alt="" />` : escapeHTML(emoji);
}

function renderCoverMeta() {
  const pairHTML = `${avatarHTML("A")} ${escapeHTML(appState.playerA)} ♥ ${avatarHTML("B")} ${escapeHTML(appState.playerB)}`;
  document.getElementById("coverCoupleBadge").innerHTML = pairHTML;
  document.getElementById("sidebarCoupleCard").innerHTML = pairHTML;
  document.getElementById("coverDishCount").textContent = `${allDishes().length} 道必吃`;
  document.getElementById("coverEggCount").textContent = `${allEggs().length} 条彩蛋`;
}

function rotateCoverTeasers() {
  const dishes = allDishes();
  const d1 = dishes[Math.floor(Math.random() * dishes.length)];
  let d2 = dishes[Math.floor(Math.random() * dishes.length)];
  if (d2.id === d1.id) d2 = dishes[(dishes.indexOf(d1) + 1) % dishes.length];
  const eggSnippets = ["💸 对象买单！", "😈 先看手机洗碗", "🫶 喂对方第一口", "🥤 饮料加料归TA", "🪨 剪刀石头布拿外卖"];
  const ePick = eggSnippets[Math.floor(Math.random() * eggSnippets.length)];

  const shortName = (d) => `${d.emoji} ${d.name.split(/[+（配]/)[0].trim().slice(0, 8)}？`;
  document.getElementById("teaser1").textContent = shortName(d1);
  document.getElementById("teaser2").textContent = ePick;
  document.getElementById("teaser3").textContent = shortName(d2);
}

function getMealPeriodLabel() {
  const h = new Date().getHours();
  if (h >= 21 || h < 4) return "🌙 深夜宵夜";
  if (h >= 10 && h < 15) return "☀️ 午间干饭";
  return "🌆 晚间约会";
}

function getFilteredPool(ignoreBudget = false) {
  return allDishes().filter((d) => {
    if (appState.blackIds.includes(d.id)) return false;
    const dishTaboos = d.taboos || [];
    if (appState.taboos.some((t) => dishTaboos.includes(t))) return false;
    const modeOk = appState.mode === "all" || d.mode === appState.mode;
    const flavorOk = appState.flavor === "all" || d.flavor === appState.flavor;
    const budgetOk = ignoreBudget || appState.budget === "all" || (d.budget || "mid") === appState.budget;
    return modeOk && flavorOk && budgetOk;
  });
}

function renderBoxSummary() {
  const pool = getFilteredPool(false);
  const period = getMealPeriodLabel();
  const countText = pool.length ? `${pool.length} 道可抽` : "0 道（开盒将自动放宽预算）";
  document.getElementById("selectedSummary").textContent =
    `${period} · ${MODE_LABELS[appState.mode]} · ${FLAVOR_LABELS[appState.flavor]} · ${countText}`;

  document.querySelectorAll("#boxBudgetRow .chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.budget === appState.budget);
  });

  const hintEl = document.getElementById("boxTabooHint");
  if (appState.taboos.length) {
    const names = appState.taboos
      .map((k) => (TABOO_OPTIONS.find((o) => o.key === k) || {}).label || k)
      .join("、");
    hintEl.innerHTML = `🚫 已避雷：${escapeHTML(names)} · <span>去修改</span>`;
  } else {
    hintEl.innerHTML = `✨ 未设忌口 · <span>点此设置永久避雷</span>`;
  }

  const needsPerm = typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function";
  document.getElementById("enableShakeBtn").classList.toggle("hidden", !needsPerm || appState.motionState === "granted");
}

function pickRandomDish() {
  let pool = getFilteredPool(false);
  if (!pool.length) {
    pool = getFilteredPool(true);
    if (pool.length) showToast("💡 当前预算下无匹配菜品，已自动放宽预算~");
  }
  if (!pool.length) {
    pool = allDishes().filter((d) => !appState.taboos.some((t) => (d.taboos || []).includes(t)));
  }
  if (!pool.length) pool = allDishes();

  let candidates = pool.filter((d) => !appState.seenDishIds.has(d.id));
  if (!candidates.length) {
    appState.seenDishIds.clear();
    candidates = pool.filter((d) => !appState.currentDish || d.id !== appState.currentDish.id);
    if (!candidates.length) candidates = pool;
  }

  const hour = new Date().getHours();
  const isLate = hour >= 21 || hour < 4;
  const weighted = [];
  candidates.forEach((d) => {
    weighted.push(d);
    if (appState.favIds.includes(d.id)) weighted.push(d);
    if (isLate && appState.mode === "all" && (d.mode === "delivery" || d.mode === "cook")) weighted.push(d);
  });

  const chosen = weighted[Math.floor(Math.random() * weighted.length)];
  appState.seenDishIds.add(chosen.id);
  return chosen;
}

function pickRandomEgg() {
  const eggs = allEggs();
  return eggs[Math.floor(Math.random() * eggs.length)];
}

function buildCoupleVerdict(dish, vetoes) {
  const a = appState.playerA;
  const b = appState.playerB;
  const hour = new Date().getHours();
  if (vetoes.length >= 2) {
    return `📜 今日判词：${a}和${b}双双把反悔卡捏碎，兜兜转转还是命中注定吃「${dish.name}」，不许再挑！`;
  }
  if (vetoes.length === 1) {
    return `📜 今日判词：${vetoes[0].who}嫌弃了「${vetoes[0].dish}」果断改命，抽中「${dish.name}」，建议今晚主动给对方夹第一口菜！`;
  }
  if (appState.favIds.includes(dish.id)) {
    return `📜 今日判词：直接命中你们的红榜心头好「${dish.name}」！默契值拉满，今晚加杯奶茶庆祝~`;
  }
  if (hour >= 21 || hour < 4) {
    return `📜 今日判词：深夜罪恶感由${a}和${b}平摊，热量归零，快乐翻倍！`;
  }
  if (dish.mode === "cook") {
    return `📜 今日判词：今晚宜双人下厨做「${dish.name}」，一人掌勺一人夸，洗碗交给猜拳输家！`;
  }
  const lines = [
    `📜 今日判词：${a}和${b}一次开盒就锁定，属于「不用纠结、直接开炫」的绝配夜！`,
    `📜 今日判词：今晚这顿「${dish.name.split(/[+（(配]/)[0].trim()}」氛围拉满，吃饱记得给对象一个抱抱~`,
    `📜 今日判词：盲盒认证！今天谁胃口最好，谁就多吃两口最精华的肉！`,
    `📜 今日判词：世界上最甜的事，就是和${b}一起把「${dish.name.split(/[+（(配]/)[0].trim()}」吃光光 💗`
  ];
  return lines[(Number(dish.id) || 0) % lines.length];
}

function saveDiaryEntry(dish, egg, opts = {}) {
  const now = new Date();
  const dateStr = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const entry = {
    id: Date.now(),
    dateStr,
    dish,
    egg,
    verdict: opts.verdict || "",
    vetoes: [...appState.rejectedDishes],
    isAutoDraw: Boolean(opts.isAutoDraw)
  };
  if (opts.replaceLatestAuto && appState.diary.length > 0 && appState.diary[0].isAutoDraw) {
    appState.diary[0] = entry;
  } else {
    appState.diary.unshift(entry);
  }
  appState.diary = appState.diary.slice(0, 30);
  safeSetItem("bb_diary", JSON.stringify(appState.diary));
}

function drawBlindBox(isVetoRedraw = false) {
  if (appState.isAnimating) return;
  appState.isAnimating = true;
  setStep("box");

  const box = document.getElementById("blindBox");
  box.classList.remove("shaking", "opening");
  void box.offsetWidth;
  box.classList.add("shaking");
  playTone("rattle");

  setTimeout(() => {
    box.classList.add("opening");
    playTone("pop");
    fireConfetti();
  }, 560);

  setTimeout(() => {
    appState.currentDish = pickRandomDish();
    appState.currentEgg = pickRandomEgg();
    appState.currentVerdict = buildCoupleVerdict(appState.currentDish, appState.rejectedDishes);
    saveDiaryEntry(appState.currentDish, appState.currentEgg, {
      isAutoDraw: true,
      replaceLatestAuto: isVetoRedraw,
      verdict: appState.currentVerdict
    });
    box.classList.remove("shaking", "opening");
    appState.isAnimating = false;
    setStep("result");
  }, 920);
}

function renderVetoCards() {
  document.getElementById("vetoNameA").innerHTML = `${avatarHTML("A")} ${escapeHTML(appState.playerA)} 的反悔卡`;
  document.getElementById("vetoNameB").innerHTML = `${avatarHTML("B")} ${escapeHTML(appState.playerB)} 的反悔卡`;

  ["A", "B"].forEach((key) => {
    const left = appState.vetoLeft[key];
    const btn = document.getElementById(`vetoBtn${key}`);
    const status = document.getElementById(`vetoStatus${key}`);
    const stamp = document.getElementById(`vetoStamp${key}`);
    if (left > 0) {
      btn.classList.remove("used");
      status.textContent = "今日剩 1 次 · 点我换菜";
      stamp.classList.add("hidden");
    } else {
      btn.classList.add("used");
      status.textContent = "今日额度已用完（明早恢复）";
      stamp.classList.remove("hidden");
    }
  });

  const anyUsed = appState.vetoLeft.A === 0 || appState.vetoLeft.B === 0;
  document.getElementById("inlineResetVetoBtn").classList.toggle("hidden", !anyUsed);
  document.getElementById("vetoHistoryText").textContent = appState.rejectedDishes.length
    ? `已达咩 ${appState.rejectedDishes.length} 道`
    : "一次锁定";
  document.getElementById("sidebarVetoPill").textContent =
    `今日反悔：${appState.playerA} ${appState.vetoLeft.A} / ${appState.playerB} ${appState.vetoLeft.B}`;
}

function renderResultTasteActions() {
  const d = appState.currentDish;
  if (!d) return;
  const isFav = appState.favIds.includes(d.id);
  const isBlack = appState.blackIds.includes(d.id);
  const favBtn = document.getElementById("favDishBtn");
  const blackBtn = document.getElementById("blackDishBtn");
  favBtn.classList.toggle("active-fav", isFav);
  favBtn.textContent = isFav ? "💗 已在红榜常吃" : "💗 列入红榜常吃";
  blackBtn.classList.toggle("active-black", isBlack);
  blackBtn.textContent = isBlack ? "💣 已拉黑（下次不抽）" : "💣 踩雷拉黑";

  const coreKw = d.name.split(/[+（(配]/)[0].trim();
  const link = document.getElementById("externalSearchLink");
  if (d.mode === "cook") {
    link.textContent = "📕 看小红书神仙做法";
    link.href = `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(coreKw + " 做法")}`;
  } else {
    link.textContent = "📍 搜附近餐厅";
    link.href = `https://uri.amap.com/search?keyword=${encodeURIComponent(coreKw)}`;
  }
}

function renderResultView() {
  const d = appState.currentDish;
  const e = appState.currentEgg;
  if (!d || !e) return;

  document.getElementById("resModeTag").textContent = MODE_LABELS[d.mode];
  document.getElementById("resFlavorTag").textContent = FLAVOR_LABELS[d.flavor];
  document.getElementById("resBudgetTag").textContent = BUDGET_LABELS[d.budget || "mid"];
  document.getElementById("resDishTag").textContent = d.tag || "自定义菜品";
  document.getElementById("resEmoji").textContent = d.emoji;
  document.getElementById("resName").textContent = d.name;
  document.getElementById("resDesc").textContent = d.desc;
  document.getElementById("resEggBadge").textContent = e.badge;
  document.getElementById("resEggText").textContent = e.text;
  document.getElementById("resVerdictText").textContent = appState.currentVerdict || buildCoupleVerdict(d, appState.rejectedDishes);
  renderResultTasteActions();
  renderVetoCards();
}

function handleVeto(playerKey) {
  if (appState.isAnimating || !appState.currentDish) return;
  appState.vetoLeft = loadDailyVeto();
  if (appState.vetoLeft[playerKey] > 0) {
    appState.vetoLeft[playerKey] = 0;
    saveDailyVeto(appState.vetoLeft);
    const who = playerKey === "A" ? appState.playerA : appState.playerB;
    appState.rejectedDishes.push({ who, dish: appState.currentDish.name });
    showToast(`🙅 ${who} 用掉了今天的达咩反悔卡！正在重抽...`);
    drawBlindBox(true);
  } else {
    playTone("roast");
    const shell = document.getElementById("phoneShell");
    shell.classList.remove("screen-shake");
    void shell.offsetWidth;
    shell.classList.add("screen-shake");
    const roast = VETO_ROASTS[Math.floor(Math.random() * VETO_ROASTS.length)];
    document.getElementById("roastText").textContent = roast;
    document.getElementById("roastModal").classList.remove("hidden");
  }
}

function resetDailyVeto() {
  appState.vetoLeft = { A: 1, B: 1 };
  saveDailyVeto(appState.vetoLeft);
  appState.rejectedDishes = [];
  renderVetoCards();
  showToast("🔄 已手动重置今日两人的反悔卡！");
}

// ==========================================
// 彩蛋库 / 日记 / 我们 分支页面渲染
// ==========================================
function renderEggsTab() {
  const customIdSet = new Set(appState.customEggs.map((x) => x.id));
  const list = allEggs().filter((e) => appState.eggFilter === "ALL" || e.rarity === appState.eggFilter);
  document.getElementById("eggListContainer").innerHTML = list.map((e) => `
    <div class="egg-item">
      <div class="egg-item-head">
        <div class="egg-item-badge">${escapeHTML(e.badge)}</div>
        ${customIdSet.has(e.id) ? `<button class="item-del-btn" data-del-egg="${e.id}" type="button" aria-label="删除专属彩蛋">✕</button>` : ""}
      </div>
      <div class="egg-item-text">${escapeHTML(e.text)}</div>
    </div>
  `).join("");
}

function renderDiaryTab() {
  const el = document.getElementById("diaryListContainer");
  if (!appState.diary.length) {
    el.innerHTML = `
      <div class="diary-empty">
        <div>🍓 还没有干饭记录，快去拆今晚第一盒，或点右上角「＋ 记一顿」手动打卡吧！</div>
        <button class="cta-secondary" style="padding:9px 18px;border-radius:99px;" onclick="switchTab('draw')">🎀 去拆今晚第一盒</button>
      </div>`;
    return;
  }
  el.innerHTML = appState.diary.map((item, idx) => `
    <div class="diary-item">
      <div class="diary-top">
        <span>${escapeHTML(item.dateStr)}</span>
        <div class="diary-top-right">
          <span>${escapeHTML(item.egg.badge)}</span>
          <button class="item-del-btn" data-del-diary="${item.id}" type="button" aria-label="删除干饭记录">🗑️</button>
        </div>
      </div>
      <div class="diary-dish">${escapeHTML(item.dish.emoji)} ${escapeHTML(item.dish.name)}</div>
      <div class="diary-egg">${escapeHTML(item.egg.text)}</div>
      ${item.photo ? `<img src="${item.photo}" class="diary-card-photo" alt="干饭照片" />` : ""}
      <button class="cta-secondary" style="width:100%;padding:8px;font-size:12px;margin-top:8px;" data-share-diary="${idx}" type="button">
        📸 重出 3:4 晒图卡
      </button>
    </div>
  `).join("");
}

function renderMenuModal() {
  const dishes = allDishes();
  const customIdSet = new Set(appState.customDishes.map((x) => x.id));
  document.getElementById("menuTotalCount").textContent = dishes.length;
  const q = appState.menuSearch.trim().toLowerCase();
  const f = appState.menuFilter;
  const filtered = dishes.filter((d) => {
    const filterOk = f === "all"
      || d.mode === f
      || d.flavor === f
      || (f === "fav" && appState.favIds.includes(d.id))
      || (f === "black" && appState.blackIds.includes(d.id));
    const searchOk = !q || d.name.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q) || (d.tag || "").toLowerCase().includes(q);
    return filterOk && searchOk;
  });
  document.getElementById("menuListContainer").innerHTML = filtered.length
    ? filtered.map((d) => {
      const isFav = appState.favIds.includes(d.id);
      const isBlack = appState.blackIds.includes(d.id);
      const badge = isFav ? " 💗" : (isBlack ? " 💣" : "");
      return `
      <div class="menu-item">
        <div class="menu-item-emoji">${escapeHTML(d.emoji)}</div>
        <div class="menu-item-info">
          <div class="menu-item-name">${escapeHTML(d.name)}${badge}</div>
          <div class="menu-item-desc">${escapeHTML(d.desc)}</div>
        </div>
        <div class="menu-item-actions">
          ${isBlack ? `<button class="item-del-btn" data-unblack-dish="${d.id}" type="button">移出黑榜</button>` : ""}
          ${customIdSet.has(d.id) ? `<button class="item-del-btn" data-del-dish="${d.id}" type="button" aria-label="删除自定义菜品">✕</button>` : ""}
          <button class="menu-pick-btn" data-pick-dish="${d.id}" type="button">就吃它</button>
        </div>
      </div>`;
    }).join("")
    : `<div class="diary-empty">没有找到匹配的菜，试试别的关键词~</div>`;
}

function pickSpecificDish(dishId) {
  const dish = allDishes().find((d) => d.id === dishId);
  if (!dish) return;
  appState.rejectedDishes = [];
  appState.currentDish = dish;
  appState.currentEgg = pickRandomEgg();
  appState.currentVerdict = buildCoupleVerdict(appState.currentDish, []);
  saveDiaryEntry(appState.currentDish, appState.currentEgg, {
    isAutoDraw: true,
    verdict: appState.currentVerdict
  });
  document.getElementById("menuModal").classList.add("hidden");
  playTone("pop");
  fireConfetti();
  setStep("result");
}

function openAddDiaryModal() {
  appState.pendingDiaryPhoto = "";
  document.getElementById("diaryDishInput").value = "";
  document.getElementById("diaryNoteInput").value = "";
  document.getElementById("diaryPhotoPreview").classList.add("hidden");
  document.getElementById("addDiaryModal").classList.remove("hidden");
}

function compressImageFile(file, maxSize, squareCrop, callback) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let sx = 0, sy = 0, sw = img.width, sh = img.height, dw = maxSize, dh = maxSize;
      if (squareCrop) {
        const side = Math.min(img.width, img.height);
        sx = (img.width - side) / 2;
        sy = (img.height - side) / 2;
        sw = side; sh = side;
      } else {
        const ratio = Math.min(1, maxSize / Math.max(img.width, img.height));
        dw = Math.round(img.width * ratio);
        dh = Math.round(img.height * ratio);
      }
      canvas.width = dw;
      canvas.height = dh;
      canvas.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
      callback(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function renderProfileAvatars() {
  document.getElementById("avatarPreviewA").innerHTML = appState.avatarImgA
    ? `<img src="${appState.avatarImgA}" alt="" />` : appState.avatarA;
  document.getElementById("avatarPreviewB").innerHTML = appState.avatarImgB
    ? `<img src="${appState.avatarImgB}" alt="" />` : appState.avatarB;
  document.getElementById("avatarRowA").innerHTML = AVATARS.map((av) =>
    `<button class="avatar-btn ${!appState.avatarImgA && appState.avatarA === av ? "active" : ""}" onclick="pickAvatar('A','${av}')">${av}</button>`
  ).join("");
  document.getElementById("avatarRowB").innerHTML = AVATARS.map((av) =>
    `<button class="avatar-btn ${!appState.avatarImgB && appState.avatarB === av ? "active" : ""}" onclick="pickAvatar('B','${av}')">${av}</button>`
  ).join("");
}

function renderProfileTaboos() {
  document.getElementById("profileTabooRow").innerHTML = TABOO_OPTIONS.map((t) => {
    const active = appState.taboos.includes(t.key);
    return `<button class="taboo-chip ${active ? "active" : ""}" data-taboo="${t.key}" type="button">${escapeHTML(t.label)}</button>`;
  }).join("");
}

function renderCustomDishManageList() {
  const el = document.getElementById("customDishManageList");
  if (!appState.customDishes.length) {
    el.innerHTML = "";
    return;
  }
  el.innerHTML = appState.customDishes.map((d) => `
    <div class="custom-dish-pill">
      <span>${escapeHTML(d.emoji)} ${escapeHTML(d.name)} · ${escapeHTML(BUDGET_LABELS[d.budget || "mid"])}</span>
      <button class="item-del-btn" data-del-custom-dish="${d.id}" type="button" aria-label="删除自定义菜品">✕</button>
    </div>
  `).join("");
}

function renderProfileTab() {
  document.getElementById("inputNameA").value = appState.playerA;
  document.getElementById("inputNameB").value = appState.playerB;
  renderProfileAvatars();
  renderProfileTaboos();
  renderCustomDishManageList();
}

function pickAvatar(who, av) {
  if (who === "A") {
    appState.avatarA = av;
    appState.avatarImgA = "";
    safeSetItem("bb_avatar_a", av);
    safeRemoveItem("bb_avatar_img_a");
  } else {
    appState.avatarB = av;
    appState.avatarImgB = "";
    safeSetItem("bb_avatar_b", av);
    safeRemoveItem("bb_avatar_img_b");
  }
  renderProfileAvatars();
  renderCoverMeta();
  renderVetoCards();
}

// ==========================================
// 3:4 (1080 × 1440) 高清晒图结果卡生成器
// ==========================================
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const chars = Array.from(text);
  let line = "";
  let curY = y;
  for (let i = 0; i < chars.length; i++) {
    const testLine = line + chars[i];
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, curY);
      line = chars[i];
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImageAsync(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCircleAvatar(ctx, img, fallbackEmoji, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  if (img) {
    ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  } else {
    ctx.fillStyle = "#FFE6EE";
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.font = `${Math.round(r * 1.15)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fallbackEmoji, cx, cy + 2);
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#E04462";
  ctx.stroke();
  ctx.restore();
}

async function generateShareCard(dishOverride = null, eggOverride = null, vetoesOverride = null, photoOverride = "", verdictOverride = "") {
  const d = dishOverride || appState.currentDish;
  const e = eggOverride || appState.currentEgg;
  const vetoes = vetoesOverride || appState.rejectedDishes;
  if (!d || !e) return;

  const verdict = verdictOverride || appState.currentVerdict || buildCoupleVerdict(d, vetoes);
  const [imgA, imgB, mealImg] = await Promise.all([
    loadImageAsync(appState.avatarImgA),
    loadImageAsync(appState.avatarImgB),
    loadImageAsync(photoOverride)
  ]);

  const W = 1080, H = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#FFDCE9");
  grad.addColorStop(0.5, "#FFF4F7");
  grad.addColorStop(1, "#FFD9E7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.shadowColor = "rgba(232, 93, 136, 0.18)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, 64, 84, W - 128, H - 168, 48);
  ctx.fillStyle = "#FFFDFE";
  ctx.fill();
  ctx.restore();

  roundRect(ctx, 64, 84, W - 128, H - 168, 48);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#F5C9D8";
  ctx.stroke();

  roundRect(ctx, 84, 104, W - 168, H - 208, 36);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(232, 93, 136, 0.16)";
  ctx.stroke();

  ctx.save();
  ctx.translate(W / 2, 84);
  ctx.rotate(-0.025);
  roundRect(ctx, -150, -24, 300, 48, 12);
  ctx.fillStyle = "rgba(246, 200, 218, 0.78)";
  ctx.fill();
  ctx.restore();

  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
  ctx.fillStyle = "#946D7C";
  ctx.font = "700 26px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`🍓 今晚吃啥呀 · ${dateStr}`, W / 2, 168);

  ctx.fillStyle = "#E85D88";
  ctx.font = "800 42px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText("今晚就吃这个！", W / 2, 228);

  let titleStartY = 472;
  if (mealImg) {
    const px = W / 2 - 210, py = 256, pw = 420, ph = 220;
    ctx.save();
    roundRect(ctx, px, py, pw, ph, 26);
    ctx.clip();
    const scale = Math.max(pw / mealImg.width, ph / mealImg.height);
    const dw = mealImg.width * scale;
    const dh = mealImg.height * scale;
    ctx.drawImage(mealImg, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
    ctx.restore();
    roundRect(ctx, px, py, pw, ph, 26);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#F5C9D8";
    ctx.stroke();
    titleStartY = 532;
  } else {
    const halo = ctx.createRadialGradient(W / 2, 342, 12, W / 2, 342, 92);
    halo.addColorStop(0, "#FFE0EC");
    halo.addColorStop(1, "#FFFDFE");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(W / 2, 342, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "108px sans-serif";
    ctx.fillText(d.emoji, W / 2, 378);
    titleStartY = 478;
  }

  ctx.fillStyle = "#42212E";
  const nameFontSize = d.name.length > 16 ? 44 : (d.name.length > 12 ? 50 : 56);
  ctx.font = `800 ${nameFontSize}px -apple-system, 'PingFang SC', sans-serif`;
  let nextY = wrapText(ctx, d.name, W / 2, titleStartY, W - 220, nameFontSize + 14);

  ctx.fillStyle = "#946D7C";
  ctx.font = "600 28px -apple-system, 'PingFang SC', sans-serif";
  nextY = wrapText(ctx, d.desc, W / 2, nextY + 6, W - 240, 40);

  const pillText = `${MODE_LABELS[d.mode]}  ·  ${FLAVOR_LABELS[d.flavor]}  ·  ${BUDGET_LABELS[d.budget || "mid"]}`;
  ctx.font = "700 22px -apple-system, 'PingFang SC', sans-serif";
  const pillW = Math.min(W - 180, Math.max(460, ctx.measureText(pillText).width + 64));
  const pillY = nextY + 8;
  ctx.fillStyle = "#FFE6EE";
  roundRect(ctx, W / 2 - pillW / 2, pillY, pillW, 48, 24);
  ctx.fill();
  ctx.fillStyle = "#C9426E";
  ctx.fillText(pillText, W / 2, pillY + 32);

  const divY = Math.max(738, pillY + 82);
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#F5C9D8";
  ctx.beginPath();
  ctx.moveTo(100, divY);
  ctx.lineTo(W - 100, divY);
  ctx.stroke();
  ctx.setLineDash([]);

  [64, W - 64].forEach((cx) => {
    ctx.fillStyle = "#FFE2EC";
    ctx.beginPath();
    ctx.arc(cx, divY, 22, 0, Math.PI * 2);
    ctx.fill();
  });

  const eggY = divY + 26;
  const eggH = 216;
  const eggGrad = ctx.createLinearGradient(112, eggY, W - 112, eggY + eggH);
  eggGrad.addColorStop(0, "#FFF7E8");
  eggGrad.addColorStop(0.55, "#FFEAF2");
  eggGrad.addColorStop(1, "#FFF2DC");
  roundRect(ctx, 112, eggY, W - 224, eggH, 28);
  ctx.fillStyle = eggGrad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(216, 168, 108, 0.55)";
  ctx.stroke();

  roundRect(ctx, 146, eggY + 24, 250, 44, 22);
  ctx.fillStyle = "#E85D88";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 22px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(e.badge, 271, eggY + 54);

  ctx.fillStyle = "#42212E";
  ctx.font = "700 32px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "left";
  wrapText(ctx, e.text, 146, eggY + 114, W - 296, 46);

  const infoY = eggY + eggH + 46;
  ctx.textAlign = "left";
  ctx.fillStyle = "#C9426E";
  ctx.font = "700 24px -apple-system, 'PingFang SC', sans-serif";
  const afterVerdictY = wrapText(ctx, verdict, 116, infoY, W - 460, 34);

  ctx.fillStyle = "#946D7C";
  ctx.font = "600 23px -apple-system, 'PingFang SC', sans-serif";
  const vetoMsg = vetoes.length
    ? "达咩战绩：" + vetoes.map((r) => `${r.who}嫌弃了「${r.dish}」`).join(" / ")
    : "一次开盒就心动 · 天作之合不反悔 ✨";
  wrapText(ctx, vetoMsg, 116, afterVerdictY + 8, W - 460, 34);

  const stampY = Math.min(1196, divY + 372);
  ctx.save();
  ctx.translate(830, stampY);
  ctx.rotate(-0.16);
  ctx.fillStyle = "rgba(255, 245, 247, 0.94)";
  ctx.beginPath();
  ctx.arc(0, 0, 98, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = "#E04462";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 84, 0, Math.PI * 2);
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (imgA || imgB) {
    drawCircleAvatar(ctx, imgA, appState.avatarA, -28, -34, 21);
    drawCircleAvatar(ctx, imgB, appState.avatarB, 28, -34, 21);
    ctx.fillStyle = "#E04462";
    ctx.textAlign = "center";
    ctx.font = "800 18px sans-serif";
    ctx.fillText("♥", 0, -28);
  }

  let pairText = `${appState.playerA} ♥ ${appState.playerB}`;
  let fontSize = 22;
  ctx.fillStyle = "#E04462";
  ctx.textAlign = "center";
  while (fontSize > 13) {
    ctx.font = `800 ${fontSize}px -apple-system, 'PingFang SC', sans-serif`;
    if (ctx.measureText(pairText).width <= 152) break;
    fontSize -= 1;
  }
  if (ctx.measureText(pairText).width > 152) {
    while (pairText.length > 4 && ctx.measureText(pairText + "…").width > 152) {
      pairText = pairText.slice(0, -1);
    }
    pairText += "…";
  }
  ctx.fillText(pairText, 0, imgA || imgB ? 16 : -6);
  ctx.font = "700 19px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText("盖章锁死", 0, imgA || imgB ? 48 : 30);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#C9426E";
  ctx.font = "700 25px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText("今晚谁买单？截图发小红书 / 评论区交作业 🎲", W / 2, 1324);

  appState.lastShareDish = d;
  appState.lastShareEgg = e;
  appState.lastSharePhoto = photoOverride;
  appState.lastShareVerdict = verdict;
  appState.lastCardDataUrl = canvas.toDataURL("image/png");
  document.getElementById("sharePreviewImg").src = appState.lastCardDataUrl;

  const sysShareBtn = document.getElementById("systemShareCardBtn");
  const canShareFiles = typeof navigator !== "undefined" && typeof navigator.share === "function" && typeof navigator.canShare === "function";
  sysShareBtn.classList.toggle("hidden", !canShareFiles);
  document.getElementById("shareModal").classList.remove("hidden");
}

function generateShareCardFromDiary(idx) {
  const item = appState.diary[idx];
  if (!item) return;
  generateShareCard(item.dish, item.egg, item.vetoes, item.photo || "", item.verdict || "");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add("hidden"), 2300);
}

// ==========================================
// 事件绑定
// ==========================================
document.getElementById("bottomTabs").addEventListener("click", (ev) => {
  const btn = ev.target.closest(".bottom-tab");
  if (btn) switchTab(btn.dataset.tab);
});

document.getElementById("desktopNav").addEventListener("click", (ev) => {
  const btn = ev.target.closest(".sidebar-tab");
  if (btn) switchTab(btn.dataset.tab);
});

document.getElementById("startQuizBtn").addEventListener("click", () => setStep("q1"));
document.getElementById("quickSkipBtn").addEventListener("click", () => {
  appState.mode = "all";
  appState.flavor = "all";
  drawBlindBox();
});

document.getElementById("backToCoverBtn").addEventListener("click", () => setStep("cover"));
document.getElementById("backToQ1Btn").addEventListener("click", () => setStep("q1"));
document.getElementById("backToQ2Btn").addEventListener("click", () => setStep("q2"));
document.getElementById("backToCoverFromResBtn").addEventListener("click", () => setStep("cover"));

document.getElementById("q1Grid").addEventListener("click", (ev) => {
  const card = ev.target.closest(".choice-card");
  if (!card) return;
  appState.mode = card.dataset.mode;
  setStep("q2");
});

document.getElementById("q2Grid").addEventListener("click", (ev) => {
  const card = ev.target.closest(".choice-card");
  if (!card) return;
  appState.flavor = card.dataset.flavor;
  setStep("box");
});

function requestMotionPermissionIfNeeded(silent = true) {
  if (typeof DeviceMotionEvent === "undefined" || typeof DeviceMotionEvent.requestPermission !== "function") return;
  if (appState.motionState !== "unknown") return;
  DeviceMotionEvent.requestPermission()
    .then((state) => {
      appState.motionState = state;
      if (state === "granted") {
        document.getElementById("enableShakeBtn").classList.add("hidden");
        if (!silent) showToast("📳 已开启摇一摇感应，晃动手机即可拆盒！");
      } else if (!silent) {
        showToast("请在系统设置中允许运动与方向权限后摇一摇~");
      }
    })
    .catch(() => {
      appState.motionState = "denied";
    });
}

document.getElementById("boxBudgetRow").addEventListener("click", (ev) => {
  const btn = ev.target.closest(".chip");
  if (!btn) return;
  appState.budget = btn.dataset.budget;
  renderBoxSummary();
});

document.getElementById("boxTabooHint").addEventListener("click", () => switchTab("profile"));
document.getElementById("enableShakeBtn").addEventListener("click", () => requestMotionPermissionIfNeeded(false));

document.getElementById("blindBox").addEventListener("click", () => {
  requestMotionPermissionIfNeeded(true);
  drawBlindBox(false);
});
document.getElementById("drawBtn").addEventListener("click", () => {
  requestMotionPermissionIfNeeded(true);
  drawBlindBox(false);
});
document.getElementById("redrawQuietBtn").addEventListener("click", () => {
  appState.rejectedDishes = [];
  setStep("q1");
});

document.getElementById("favDishBtn").addEventListener("click", () => {
  const d = appState.currentDish;
  if (!d) return;
  if (appState.favIds.includes(d.id)) {
    appState.favIds = appState.favIds.filter((id) => id !== d.id);
    showToast("已移出红榜");
  } else {
    appState.favIds.push(d.id);
    appState.blackIds = appState.blackIds.filter((id) => id !== d.id);
    showToast("💗 已加入红榜，以后抽中概率翻倍！");
  }
  safeSetItem("bb_fav_ids", JSON.stringify(appState.favIds));
  safeSetItem("bb_black_ids", JSON.stringify(appState.blackIds));
  renderResultTasteActions();
});

document.getElementById("blackDishBtn").addEventListener("click", () => {
  const d = appState.currentDish;
  if (!d) return;
  if (appState.blackIds.includes(d.id)) {
    appState.blackIds = appState.blackIds.filter((id) => id !== d.id);
    showToast("已移出黑榜");
  } else {
    appState.blackIds.push(d.id);
    appState.favIds = appState.favIds.filter((id) => id !== d.id);
    showToast("💣 已拉黑！以后盲盒会自动跳过这道菜");
  }
  safeSetItem("bb_fav_ids", JSON.stringify(appState.favIds));
  safeSetItem("bb_black_ids", JSON.stringify(appState.blackIds));
  renderResultTasteActions();
});

function copyTextWithFallback(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    });
  }
  return Promise.resolve();
}

document.getElementById("copyDishOrderBtn").addEventListener("click", async () => {
  const d = appState.currentDish;
  if (!d) return;
  const coreKw = d.name.split(/[+（(配]/)[0].trim();
  await copyTextWithFallback(coreKw);
  showToast(`📋 已复制「${coreKw}」，打开美团/饿了么粘贴就能点啦！`);
});

document.getElementById("vetoBtnA").addEventListener("click", () => handleVeto("A"));
document.getElementById("vetoBtnB").addEventListener("click", () => handleVeto("B"));
document.getElementById("closeRoastBtn").addEventListener("click", () => {
  document.getElementById("roastModal").classList.add("hidden");
});

document.getElementById("shareCardBtn").addEventListener("click", () => generateShareCard());
document.getElementById("closeShareBtn").addEventListener("click", () => {
  document.getElementById("shareModal").classList.add("hidden");
});

document.getElementById("systemShareCardBtn").addEventListener("click", async () => {
  if (!appState.lastCardDataUrl) return;
  try {
    const res = await fetch(appState.lastCardDataUrl);
    const blob = await res.blob();
    const filename = `今晚吃啥盲盒-${(appState.lastShareDish || appState.currentDish)?.name || "结果卡"}.png`;
    const file = new File([blob], filename, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: "今晚吃啥盲盒 · 3:4 晒图卡",
        text: `今晚就吃「${(appState.lastShareDish || appState.currentDish)?.name || ""}」！`
      });
    } else {
      document.getElementById("downloadCardBtn").click();
    }
  } catch (err) {
    if (!err || err.name !== "AbortError") {
      document.getElementById("downloadCardBtn").click();
    }
  }
});

document.getElementById("downloadCardBtn").addEventListener("click", () => {
  if (!appState.lastCardDataUrl) return;
  const a = document.createElement("a");
  a.href = appState.lastCardDataUrl;
  a.download = `今晚吃啥盲盒-${(appState.lastShareDish || appState.currentDish)?.name || "结果卡"}.png`;
  a.click();
  showToast("📸 高清 3:4 晒图卡已下载！");
});

document.getElementById("copyCaptionBtn").addEventListener("click", async () => {
  const d = appState.lastShareDish || appState.currentDish;
  const e = appState.lastShareEgg || appState.currentEgg;
  if (!d || !e) return;
  const text = `今晚盲盒开出：【${d.name}】${d.emoji}\n彩蛋规则：${e.text}\n你们今晚抽到吃啥？把结果丢评论区比比谁更惨哈哈哈 #情侣日常 #今晚吃什么 #情侣盲盒`;
  await copyTextWithFallback(text);
  showToast("📋 小红书配文已复制！");
});

// 彩蛋 Tab
document.getElementById("drawSingleEggBtn").addEventListener("click", () => {
  const e = pickRandomEgg();
  document.getElementById("quickEggBadge").textContent = e.badge;
  document.getElementById("quickEggText").textContent = e.text;
  playTone("pop");
});

document.getElementById("addCustomEggBtn").addEventListener("click", () => {
  const input = document.getElementById("customEggInput");
  const text = input.value.trim();
  if (!text) return;
  appState.customEggs.unshift({ id: Date.now(), text, rarity: "SSR", badge: "💗 专属彩蛋" });
  safeSetItem("bb_custom_eggs", JSON.stringify(appState.customEggs));
  input.value = "";
  renderEggsTab();
  renderCoverMeta();
  showToast("💗 已加入你们的专属彩蛋池！");
});

document.getElementById("eggListContainer").addEventListener("click", (ev) => {
  const delBtn = ev.target.closest("[data-del-egg]");
  if (!delBtn) return;
  const id = Number(delBtn.dataset.delEgg);
  appState.customEggs = appState.customEggs.filter((x) => x.id !== id);
  safeSetItem("bb_custom_eggs", JSON.stringify(appState.customEggs));
  renderEggsTab();
  renderCoverMeta();
  showToast("🗑️ 已移除该条专属彩蛋");
});

document.getElementById("diaryListContainer").addEventListener("click", (ev) => {
  const delBtn = ev.target.closest("[data-del-diary]");
  if (delBtn) {
    const id = Number(delBtn.dataset.delDiary);
    appState.diary = appState.diary.filter((x) => x.id !== id);
    safeSetItem("bb_diary", JSON.stringify(appState.diary));
    renderDiaryTab();
    showToast("🗑️ 已删除该条干饭记录");
    return;
  }
  const shareBtn = ev.target.closest("[data-share-diary]");
  if (shareBtn) {
    generateShareCardFromDiary(Number(shareBtn.dataset.shareDiary));
  }
});

document.getElementById("menuListContainer").addEventListener("click", (ev) => {
  const pickBtn = ev.target.closest("[data-pick-dish]");
  if (pickBtn) {
    pickSpecificDish(Number(pickBtn.dataset.pickDish));
    return;
  }
  const unblackBtn = ev.target.closest("[data-unblack-dish]");
  if (unblackBtn) {
    const id = Number(unblackBtn.dataset.unblackDish);
    appState.blackIds = appState.blackIds.filter((x) => x !== id);
    safeSetItem("bb_black_ids", JSON.stringify(appState.blackIds));
    renderMenuModal();
    showToast("已移出黑榜");
    return;
  }
  const delBtn = ev.target.closest("[data-del-dish]");
  if (delBtn) {
    const id = Number(delBtn.dataset.delDish);
    appState.customDishes = appState.customDishes.filter((x) => x.id !== id);
    safeSetItem("bb_custom_dishes", JSON.stringify(appState.customDishes));
    renderMenuModal();
    renderCustomDishManageList();
    renderCoverMeta();
    showToast("🗑️ 已从盲盒池移除该菜品");
  }
});

document.getElementById("eggFilterRow").addEventListener("click", (ev) => {
  const btn = ev.target.closest(".chip");
  if (!btn) return;
  document.querySelectorAll("#eggFilterRow .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  appState.eggFilter = btn.dataset.rarity;
  renderEggsTab();
});

// 我们 Tab
document.getElementById("saveProfileBtn").addEventListener("click", () => {
  const a = document.getElementById("inputNameA").value.trim() || "我";
  const b = document.getElementById("inputNameB").value.trim() || "对象";
  appState.playerA = a;
  appState.playerB = b;
  safeSetItem("bb_name_a", a);
  safeSetItem("bb_name_b", b);
  renderCoverMeta();
  renderVetoCards();
  showToast(`💗 已更新情侣名片：${a} ♥ ${b}`);
});

document.getElementById("profileTabooRow").addEventListener("click", (ev) => {
  const btn = ev.target.closest(".taboo-chip");
  if (!btn) return;
  const key = btn.dataset.taboo;
  if (appState.taboos.includes(key)) {
    appState.taboos = appState.taboos.filter((k) => k !== key);
  } else {
    appState.taboos.push(key);
  }
  safeSetItem("bb_taboos", JSON.stringify(appState.taboos));
  renderProfileTaboos();
  if (appState.step === "box") renderBoxSummary();
  showToast(appState.taboos.length ? "🚫 已更新忌口避雷档案" : "✨ 已清空忌口限制");
});

document.getElementById("addCustomDishBtn").addEventListener("click", () => {
  const nameInput = document.getElementById("customDishName");
  const name = nameInput.value.trim();
  if (!name) return;
  const mode = document.getElementById("customDishMode").value;
  const flavor = document.getElementById("customDishFlavor").value;
  const budget = document.getElementById("customDishBudget").value;
  appState.customDishes.unshift({
    id: Date.now(),
    name,
    desc: `${appState.playerA} & ${appState.playerB} 一起加进盲盒的心头好 💗`,
    mode,
    flavor,
    budget,
    taboos: [],
    emoji: "🍲",
    tag: "自定义菜品"
  });
  safeSetItem("bb_custom_dishes", JSON.stringify(appState.customDishes));
  nameInput.value = "";
  renderCustomDishManageList();
  renderCoverMeta();
  showToast(`🍲 「${name}」已加入盲盒池！`);
});

document.getElementById("customDishManageList").addEventListener("click", (ev) => {
  const delBtn = ev.target.closest("[data-del-custom-dish]");
  if (!delBtn) return;
  const id = Number(delBtn.dataset.delCustomDish);
  appState.customDishes = appState.customDishes.filter((x) => x.id !== id);
  safeSetItem("bb_custom_dishes", JSON.stringify(appState.customDishes));
  renderCustomDishManageList();
  renderCoverMeta();
  showToast("🗑️ 已移除该自定义菜品");
});

document.getElementById("musicToggleBtn").addEventListener("click", cycleMusicMode);
document.getElementById("sidebarMusicBtn").addEventListener("click", cycleMusicMode);

document.getElementById("openMenuBtn").addEventListener("click", () => {
  renderMenuModal();
  document.getElementById("menuModal").classList.remove("hidden");
});
document.getElementById("closeMenuBtn").addEventListener("click", () => {
  document.getElementById("menuModal").classList.add("hidden");
});
document.getElementById("menuSearchInput").addEventListener("input", (ev) => {
  appState.menuSearch = ev.target.value;
  renderMenuModal();
});
document.getElementById("menuFilterRow").addEventListener("click", (ev) => {
  const btn = ev.target.closest(".chip");
  if (!btn) return;
  document.querySelectorAll("#menuFilterRow .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  appState.menuFilter = btn.dataset.filter;
  renderMenuModal();
});

document.getElementById("openEggsFromCoverBtn").addEventListener("click", () => switchTab("eggs"));
document.getElementById("vetoRuleInfoBtn").addEventListener("click", () => {
  showToast("🙅 抽到不喜欢的菜，每人每天有 1 次达咩反悔换菜机会！");
});

document.getElementById("inlineResetVetoBtn").addEventListener("click", resetDailyVeto);
document.getElementById("roastResetVetoBtn").addEventListener("click", () => {
  document.getElementById("roastModal").classList.add("hidden");
  resetDailyVeto();
});

document.getElementById("openAddDiaryBtn").addEventListener("click", openAddDiaryModal);
document.getElementById("closeAddDiaryBtn").addEventListener("click", () => {
  document.getElementById("addDiaryModal").classList.add("hidden");
});
document.getElementById("diaryPhotoInput").addEventListener("change", (ev) => {
  const file = ev.target.files[0];
  if (!file) return;
  compressImageFile(file, 480, false, (dataUrl) => {
    appState.pendingDiaryPhoto = dataUrl;
    const prev = document.getElementById("diaryPhotoPreview");
    prev.src = dataUrl;
    prev.classList.remove("hidden");
  });
});
document.getElementById("saveDiaryEntryBtn").addEventListener("click", () => {
  const dishName = document.getElementById("diaryDishInput").value.trim();
  if (!dishName) {
    showToast("先写一下今天吃了啥呀~");
    return;
  }
  const note = document.getElementById("diaryNoteInput").value.trim() || "一起干饭最开心 💗";
  const now = new Date();
  const dateStr = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  appState.diary.unshift({
    id: Date.now(),
    dateStr,
    dish: { id: Date.now(), name: dishName, desc: note, mode: "dineout", flavor: "all", emoji: "🍽️", tag: "干饭打卡" },
    egg: { id: 0, text: note, rarity: "SSR", badge: "📖 手动打卡" },
    photo: appState.pendingDiaryPhoto,
    vetoes: []
  });
  appState.diary = appState.diary.slice(0, 30);
  safeSetItem("bb_diary", JSON.stringify(appState.diary));
  document.getElementById("addDiaryModal").classList.add("hidden");
  renderDiaryTab();
  showToast("📖 已记录进干饭日记！");
});

document.getElementById("uploadAvatarA").addEventListener("change", (ev) => {
  const file = ev.target.files[0];
  if (!file) return;
  compressImageFile(file, 140, true, (dataUrl) => {
    appState.avatarImgA = dataUrl;
    safeSetItem("bb_avatar_img_a", dataUrl);
    renderProfileAvatars();
    renderCoverMeta();
    renderVetoCards();
    showToast("📷 已换上玩家 A 的专属头像！");
  });
});
document.getElementById("uploadAvatarB").addEventListener("change", (ev) => {
  const file = ev.target.files[0];
  if (!file) return;
  compressImageFile(file, 140, true, (dataUrl) => {
    appState.avatarImgB = dataUrl;
    safeSetItem("bb_avatar_img_b", dataUrl);
    renderProfileAvatars();
    renderCoverMeta();
    renderVetoCards();
    showToast("📷 已换上玩家 B 的专属头像！");
  });
});

// 弹窗点击背景遮罩 & Esc 关闭
document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
  backdrop.addEventListener("click", (ev) => {
    if (ev.target === backdrop) backdrop.classList.add("hidden");
  });
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") {
    document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach((m) => m.classList.add("hidden"));
  }
});

// 切后台自动暂停轻音乐 + 跨零点自动刷新今日反悔卡
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopBgm();
  } else {
    if (appState.musicMode === "bgm") startBgm();
    appState.vetoLeft = loadDailyVeto();
    renderVetoCards();
  }
});

// 手机摇一摇触发拆盲盒
let lastShakeTime = 0;
window.addEventListener("devicemotion", (event) => {
  const acc = event.accelerationIncludingGravity;
  if (!acc) return;
  const total = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
  const now = Date.now();
  if (total > 32 && now - lastShakeTime > 1500 && appState.activeTab === "draw" && appState.step === "box") {
    lastShakeTime = now;
    drawBlindBox(false);
  }
});

// 注册离线 PWA Service Worker（仅 HTTPS/HTTP 下启用，不影响本地文件直接打开）
if (typeof location !== "undefined" && location.protocol.startsWith("http") && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

// 初始化封面
renderCoverMeta();
rotateCoverTeasers();
renderVetoCards();
renderMusicButtons();

document.getElementById("coverCoupleBadge").addEventListener("click", () => switchTab("profile"));
document.getElementById("sidebarCoupleCard").addEventListener("click", () => switchTab("profile"));
document.getElementById("coverHeroBox").addEventListener("click", () => {
  const hero = document.getElementById("coverHeroBox");
  hero.classList.remove("wiggle");
  void hero.offsetWidth;
  hero.classList.add("wiggle");
  playTone("rattle");
  rotateCoverTeasers();
});
setInterval(() => {
  if (appState.activeTab === "draw" && appState.step === "cover") {
    rotateCoverTeasers();
  }
}, 3500);
