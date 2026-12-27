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
        showToast(typeof appState !== "undefined" && appState.lang === "en"
          ? "💡 Storage almost full — older meal photos were trimmed automatically"
          : "💡 本地存储接近上限，已自动清理较早的日记配图");
        return true;
      } catch (_) {}
    }
    showToast(typeof appState !== "undefined" && appState.lang === "en"
      ? "💡 Browser storage is full or in Private Mode — changes apply to this tab only"
      : "💡 浏览器存储已满或处于无痕模式，本次修改仅在当前页生效");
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

function detectInitialLang() {
  try {
    const qLang = new URLSearchParams(location.search).get("lang");
    if (qLang === "en" || qLang === "zh") return qLang;
  } catch (_) {}
  const saved = safeGetItem("bb_lang", "");
  if (saved === "en" || saved === "zh") return saved;
  return (typeof navigator !== "undefined" && navigator.language && !navigator.language.toLowerCase().startsWith("zh")) ? "en" : "zh";
}

const INITIAL_LANG = detectInitialLang();

const appState = {
  lang: INITIAL_LANG,
  activeTab: "draw",
  step: "cover", // cover | q1 | q2 | box | result
  mode: "all",
  flavor: "all",
  budget: "all",
  activePack: "free",
  unlockedPacks: loadJSON("bb_unlocked_packs", []),
  activeGift: null,
  giftPreviewMode: false,
  pendingUnlockTarget: "tipsy",
  pendingGiftPayload: null,
  selectedCouponIds: ["c1", "c2", "c3", "c4"].map(String),
  eggFilter: "ALL",
  musicMode: "sfx", // "bgm" | "sfx" | "mute"
  isAnimating: false,
  playerA: safeGetItem("bb_name_a", INITIAL_LANG === "en" ? "Me" : "我"),
  playerB: safeGetItem("bb_name_b", INITIAL_LANG === "en" ? "Babe" : "对象"),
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

function t(key) {
  const dict = UI_I18N[appState.lang] || UI_I18N.zh;
  return dict[key] !== undefined ? dict[key] : (UI_I18N.zh[key] || "");
}

function modeLabel(mode) {
  if (appState.lang === "en") {
    return { all: "Anything Goes", delivery: "🛵 Delivery", dineout: "🥢 Dine Out", cook: "🍳 Cook Together" }[mode] || mode;
  }
  return MODE_LABELS[mode] || mode;
}

function flavorLabel(flavor) {
  if (appState.lang === "en") {
    return { all: "Surprise Me", spicy: "🌶️ Spicy", light: "🥬 Fresh & Light", indulgent: "🍔 Comfort" }[flavor] || flavor;
  }
  return FLAVOR_LABELS[flavor] || flavor;
}

function budgetLabel(budget) {
  if (appState.lang === "en") {
    return { all: "Any Budget", low: "💸 Under $20", mid: "🍽️ $20–$50", high: "🥂 Splurge $50+" }[budget] || budget;
  }
  return BUDGET_LABELS[budget] || budget;
}

function tabooLabel(key) {
  if (appState.lang === "en") {
    return { seafood: "🦐 No Seafood", beef_mutton: "🥩 No Beef/Lamb", offal_exotic: "🐸 No Offal/Exotic" }[key] || key;
  }
  return (TABOO_OPTIONS.find((o) => o.key === key) || {}).label || key;
}

function allDishes() {
  if (appState.activeGift && Array.isArray(appState.activeGift.dishes) && appState.activeGift.dishes.length) {
    return appState.activeGift.dishes;
  }
  const base = appState.lang === "en" ? DISHES_EN : DISHES;
  return [...appState.customDishes.filter((d) => !d.lang || d.lang === appState.lang), ...base];
}

function allEggs() {
  if (appState.activeGift && Array.isArray(appState.activeGift.coupons) && appState.activeGift.coupons.length) {
    return appState.activeGift.coupons;
  }
  if (appState.activePack !== "free" && THEME_PACKS[appState.activePack] && appState.unlockedPacks.includes(appState.activePack)) {
    return THEME_PACKS[appState.activePack][appState.lang === "en" ? "eggsEn" : "eggsZh"];
  }
  const base = appState.lang === "en" ? EGGS_EN : EGGS;
  return [...appState.customEggs, ...base];
}

function allRoasts() {
  return appState.lang === "en" ? VETO_ROASTS_EN : VETO_ROASTS;
}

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
  const isEn = appState.lang === "en";
  if (appState.musicMode === "bgm") {
    fabIcon.textContent = "🎵";
    fab.classList.add("playing");
    sb.textContent = isEn ? "🎵 BGM + SFX: ON" : "🎵 轻音乐+音效：开启";
  } else if (appState.musicMode === "sfx") {
    fabIcon.textContent = "🔊";
    fab.classList.remove("playing");
    sb.textContent = isEn ? "🔊 SFX Only (Tap for BGM)" : "🔊 仅音效（点开轻音乐）";
  } else {
    fabIcon.textContent = "🔇";
    fab.classList.remove("playing");
    sb.textContent = isEn ? "🔇 Muted (Tap to enable)" : "🔇 已静音（点此开启）";
  }
}

function cycleMusicMode() {
  const isEn = appState.lang === "en";
  if (appState.musicMode === "sfx") {
    appState.musicMode = "bgm";
    startBgm();
    showToast(isEn ? "🎵 Cozy music-box BGM + sound effects ON" : "🎵 已开启樱花八音盒轻音乐 + 音效");
  } else if (appState.musicMode === "bgm") {
    appState.musicMode = "mute";
    stopBgm();
    showToast(isEn ? "🔇 Muted" : "🔇 已静音");
  } else {
    appState.musicMode = "sfx";
    stopBgm();
    showToast(isEn ? "🔊 Sound effects ON" : "🔊 已开启拆盒音效");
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

let confettiRafId = 0;

function fireConfetti() {
  const canvas = document.getElementById("confettiCanvas");
  const ctx = canvas.getContext("2d");
  if (confettiRafId) cancelAnimationFrame(confettiRafId);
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
    if (alive) confettiRafId = requestAnimationFrame(tick);
    else {
      confettiRafId = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  confettiRafId = requestAnimationFrame(tick);
}

function fireFireworks() {
  const canvas = document.getElementById("confettiCanvas");
  const ctx = canvas.getContext("2d");
  if (confettiRafId) cancelAnimationFrame(confettiRafId);
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const palettes = [
    ["#FF6B9D", "#FFD166", "#FFF0F5"],
    ["#FF85AB", "#E5B576", "#FFCADC"],
    ["#F72585", "#FFB703", "#FFE5EC"]
  ];
  const bursts = [
    { delay: 0, cx: canvas.width * 0.24, cy: canvas.height * 0.22 },
    { delay: 14, cx: canvas.width * 0.76, cy: canvas.height * 0.20 },
    { delay: 28, cx: canvas.width * 0.50, cy: canvas.height * 0.16 },
    { delay: 44, cx: canvas.width * 0.20, cy: canvas.height * 0.36 },
    { delay: 58, cx: canvas.width * 0.80, cy: canvas.height * 0.34 }
  ];
  const sparks = [];
  bursts.forEach((b, bIdx) => {
    const pal = palettes[bIdx % palettes.length];
    const count = 42;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const speed = 2.4 + Math.random() * 5.2;
      sparks.push({
        delay: b.delay,
        x: b.cx,
        y: b.cy,
        px: b.cx,
        py: b.cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 2.2 + Math.random() * 2.4,
        color: pal[i % pal.length],
        life: 62 + Math.floor(Math.random() * 18),
        maxLife: 80
      });
    }
  });
  let frame = 0;
  function tick() {
    frame += 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const s of sparks) {
      if (frame < s.delay) { alive = true; continue; }
      if (s.life <= 0) continue;
      alive = true;
      s.px = s.x;
      s.py = s.y;
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.965;
      s.vy = s.vy * 0.965 + 0.075;
      s.life -= 1;
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.r * 0.9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(s.px, s.py);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (alive) confettiRafId = requestAnimationFrame(tick);
    else {
      confettiRafId = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  confettiRafId = requestAnimationFrame(tick);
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
  const dishCount = allDishes().length;
  const eggCount = allEggs().length;
  document.getElementById("coverDishCount").textContent = appState.lang === "en" ? `${dishCount} Dishes` : `${dishCount} 道必吃`;
  document.getElementById("coverEggCount").textContent = appState.lang === "en" ? `${eggCount} Rules` : `${eggCount} 条彩蛋`;
}

function rotateCoverTeasers() {
  const dishes = allDishes();
  const d1 = dishes[Math.floor(Math.random() * dishes.length)];
  let d2 = dishes[Math.floor(Math.random() * dishes.length)];
  if (d2.id === d1.id) d2 = dishes[(dishes.indexOf(d1) + 1) % dishes.length];
  const eggSnippets = appState.lang === "en"
    ? ["💸 Partner Pays!", "😈 Phone Checker Washes Dishes", "🫶 Feed 1st Bite", "🥤 Partner Picks Drink", "🪨 RPS for Delivery"]
    : ["💸 对象买单！", "😈 先看手机洗碗", "🫶 喂对方第一口", "🥤 饮料加料归TA", "🪨 剪刀石头布拿外卖"];
  const ePick = eggSnippets[Math.floor(Math.random() * eggSnippets.length)];

  const maxLen = appState.lang === "en" ? 16 : 8;
  const shortName = (d) => `${d.emoji} ${d.name.split(/[+（(配]/)[0].trim().slice(0, maxLen)}?`;
  document.getElementById("teaser1").textContent = shortName(d1);
  document.getElementById("teaser2").textContent = ePick;
  document.getElementById("teaser3").textContent = shortName(d2);
}

function renderPackBars() {
  const ids = ["free", "tipsy", "makeup", "anniv"];
  const html = ids.map((id) => {
    const p = THEME_PACKS[id];
    const unlocked = id === "free" || appState.unlockedPacks.includes(id);
    const active = appState.activePack === id && !appState.activeGift;
    const name = appState.lang === "en" ? p.nameEn : p.nameZh;
    const lockIcon = unlocked ? "" : " 🔒";
    return `<button class="pack-pill ${active ? "active" : ""} ${!unlocked ? "locked" : ""}" data-pack="${id}" type="button">${escapeHTML(name + lockIcon)}</button>`;
  }).join("");
  document.getElementById("boxPackBar").innerHTML = html;
  document.getElementById("eggsPackBar").innerHTML = html;
}

function getMealPeriodLabel() {
  const h = new Date().getHours();
  if (appState.lang === "en") {
    if (h >= 21 || h < 4) return "🌙 Late Night";
    if (h >= 10 && h < 15) return "☀️ Lunch";
    return "🌆 Dinner";
  }
  if (h >= 21 || h < 4) return "🌙 深夜宵夜";
  if (h >= 10 && h < 15) return "☀️ 午间干饭";
  return "🌆 晚间约会";
}

function getFilteredPool(ignoreBudget = false) {
  if (appState.activeGift) return allDishes();
  return allDishes().filter((d) => {
    if (appState.blackIds.includes(d.id)) return false;
    const dishTaboos = d.taboos || [];
    if (appState.taboos.some((tKey) => dishTaboos.includes(tKey))) return false;
    const modeOk = appState.mode === "all" || d.mode === appState.mode;
    const flavorOk = appState.flavor === "all" || d.flavor === appState.flavor;
    const budgetOk = ignoreBudget || appState.budget === "all" || (d.budget || "mid") === appState.budget;
    return modeOk && flavorOk && budgetOk;
  });
}

function renderBoxSummary() {
  renderPackBars();
  const isGift = Boolean(appState.activeGift);
  document.getElementById("activeGiftBanner").classList.toggle("hidden", !isGift);
  document.getElementById("boxConstraintBar").classList.toggle("hidden", isGift);

  if (isGift) {
    document.getElementById("activeGiftBannerText").textContent = appState.lang === "en"
      ? `🎁 Custom Gift Box for ${appState.activeGift.to}`
      : `🎁 正在拆 ${appState.activeGift.from} 送给 ${appState.activeGift.to} 的专属礼盒`;
    document.getElementById("exitGiftModeBtn").textContent = appState.lang === "en" ? "Exit Gift" : "退出定制";
    document.getElementById("selectedSummary").textContent = appState.lang === "en"
      ? `${appState.activeGift.dishes.length} Custom Dishes · ${appState.activeGift.coupons.length} Love Coupons`
      : `专属定制 ${appState.activeGift.dishes.length} 道最爱菜 · ${appState.activeGift.coupons.length} 张宠溺券`;
  } else {
    const pool = getFilteredPool(false);
    const period = getMealPeriodLabel();
    const countText = pool.length
      ? (appState.lang === "en" ? `${pool.length} Options` : `${pool.length} 道可抽`)
      : (appState.lang === "en" ? "0 (Auto-relax budget)" : "0 道（开盒将自动放宽预算）");
    document.getElementById("selectedSummary").textContent =
      `${period} · ${modeLabel(appState.mode)} · ${flavorLabel(appState.flavor)} · ${countText}`;

    document.querySelectorAll("#boxBudgetRow .chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.budget === appState.budget);
    });

    const hintEl = document.getElementById("boxTabooHint");
    if (appState.taboos.length) {
      const names = appState.taboos.map((k) => tabooLabel(k)).join(", ");
      hintEl.innerHTML = appState.lang === "en"
        ? `🚫 Skipping: ${escapeHTML(names)} · <span>Edit</span>`
        : `🚫 已避雷：${escapeHTML(names)} · <span>去修改</span>`;
    } else {
      hintEl.innerHTML = appState.lang === "en"
        ? `✨ No food no-gos set · <span>Edit</span>`
        : `✨ 未设忌口 · <span>点此设置永久避雷</span>`;
    }
  }
}

function pickRandomDish() {
  let pool = getFilteredPool(false);
  if (!pool.length) {
    pool = getFilteredPool(true);
    if (pool.length) showToast(appState.lang === "en"
      ? "💡 No dishes in that exact budget — expanded budget automatically~"
      : "💡 当前预算下无匹配菜品，已自动放宽预算~");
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
  const shortDish = dish.name.split(/[+（(配]/)[0].trim();
  if (appState.lang === "en") {
    if (vetoes.length >= 2) {
      return `📜 Verdict: Both ${a} & ${b} burned their vetoes—destiny insists on "${dish.name}". No more complaining!`;
    }
    if (vetoes.length === 1) {
      return `📜 Verdict: ${vetoes[0].who} vetoed "${vetoes[0].dish}" and landed on "${dish.name}". Better feed your partner the first bite!`;
    }
    if (appState.favIds.includes(dish.id)) {
      return `📜 Verdict: Direct hit on your Favorites! "${shortDish}" = 100% couple synergy tonight ✨`;
    }
    if (hour >= 21 || hour < 4) {
      return `📜 Verdict: Midnight calories split 50/50 between ${a} & ${b} = officially zero calories tonight!`;
    }
    if (dish.mode === "cook") {
      return `📜 Verdict: Kitchen date night! One cooks "${shortDish}", the other hypes them up nonstop.`;
    }
    const linesEn = [
      `📜 Verdict: ${a} & ${b} locked in "${shortDish}" on the first try — peak soulmate energy!`,
      `📜 Verdict: Certified date-night winner. Whoever takes the last bite owes a forehead kiss 💗`,
      `📜 Verdict: Dinner Gods spoke: grab "${shortDish}" and turn phones face-down tonight!`
    ];
    return linesEn[(Number(dish.id) || 0) % linesEn.length];
  }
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
    `📜 今日判词：今晚这顿「${shortDish}」氛围拉满，吃饱记得给对象一个抱抱~`,
    `📜 今日判词：盲盒认证！今天谁胃口最好，谁就多吃两口最精华的肉！`,
    `📜 今日判词：世界上最甜的事，就是和${b}一起把「${shortDish}」吃光光 💗`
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
  const suffix = appState.lang === "en" ? "'s Veto" : " 的反悔卡";
  document.getElementById("vetoNameA").innerHTML = `${avatarHTML("A")} ${escapeHTML(appState.playerA)}${suffix}`;
  document.getElementById("vetoNameB").innerHTML = `${avatarHTML("B")} ${escapeHTML(appState.playerB)}${suffix}`;

  ["A", "B"].forEach((key) => {
    const left = appState.vetoLeft[key];
    const btn = document.getElementById(`vetoBtn${key}`);
    const status = document.getElementById(`vetoStatus${key}`);
    const stamp = document.getElementById(`vetoStamp${key}`);
    stamp.textContent = appState.lang === "en" ? "USED" : "已作废";
    if (left > 0) {
      btn.classList.remove("used");
      status.textContent = appState.lang === "en" ? "1 left today · Tap to swap" : "今日剩 1 次 · 点我换菜";
      stamp.classList.add("hidden");
    } else {
      btn.classList.add("used");
      status.textContent = appState.lang === "en" ? "Used today (resets tomorrow)" : "今日额度已用完（明早恢复）";
      stamp.classList.remove("hidden");
    }
  });

  const anyUsed = appState.vetoLeft.A === 0 || appState.vetoLeft.B === 0;
  const resetBtn = document.getElementById("inlineResetVetoBtn");
  resetBtn.classList.toggle("hidden", !anyUsed);
  resetBtn.textContent = appState.lang === "en" ? "↺ Reset" : "↺ 重置";
  document.getElementById("vetoHistoryText").textContent = appState.rejectedDishes.length
    ? (appState.lang === "en" ? `Vetoed ${appState.rejectedDishes.length}` : `已达咩 ${appState.rejectedDishes.length} 道`)
    : (appState.lang === "en" ? "1st Try Lock" : "一次锁定");
  document.getElementById("sidebarVetoPill").textContent = appState.lang === "en"
    ? `Vetoes: ${appState.playerA} ${appState.vetoLeft.A} / ${appState.playerB} ${appState.vetoLeft.B}`
    : `今日反悔：${appState.playerA} ${appState.vetoLeft.A} / ${appState.playerB} ${appState.vetoLeft.B}`;
}

function renderResultTasteActions() {
  const d = appState.currentDish;
  if (!d) return;
  const isFav = appState.favIds.includes(d.id);
  const isBlack = appState.blackIds.includes(d.id);
  const favBtn = document.getElementById("favDishBtn");
  const blackBtn = document.getElementById("blackDishBtn");
  favBtn.classList.toggle("active-fav", isFav);
  blackBtn.classList.toggle("active-black", isBlack);

  if (appState.lang === "en") {
    favBtn.textContent = isFav ? "💗 In Favorites (2×)" : "💗 Add to Favorites";
    blackBtn.textContent = isBlack ? "💣 Blacklisted" : "💣 Never Again";
  } else {
    favBtn.textContent = isFav ? "💗 已在红榜常吃" : "💗 列入红榜常吃";
    blackBtn.textContent = isBlack ? "💣 已拉黑（下次不抽）" : "💣 踩雷拉黑";
  }

  const coreKw = d.name.split(/[+（(配]/)[0].trim();
  const link = document.getElementById("externalSearchLink");
  if (appState.lang === "en") {
    if (d.mode === "cook") {
      link.textContent = "🎵 TikTok Recipe";
      link.href = `https://www.tiktok.com/search?q=${encodeURIComponent(coreKw + " recipe")}`;
    } else if (d.mode === "delivery") {
      link.textContent = "🍔 Search Uber Eats";
      link.href = `https://www.ubereats.com/search?q=${encodeURIComponent(coreKw)}`;
    } else {
      link.textContent = "📍 Google Maps Nearby";
      link.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coreKw + " near me")}`;
    }
  } else if (d.mode === "cook") {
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

  document.getElementById("resModeTag").textContent = modeLabel(d.mode);
  document.getElementById("resFlavorTag").textContent = flavorLabel(d.flavor);
  document.getElementById("resBudgetTag").textContent = budgetLabel(d.budget || "mid");
  document.getElementById("resDishTag").textContent = d.tag || (appState.lang === "en" ? "Custom Pick" : "自定义菜品");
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
    showToast(appState.lang === "en"
      ? `🙅 ${who} used today's veto pass! Re-drawing...`
      : `🙅 ${who} 用掉了今天的达咩反悔卡！正在重抽...`);
    drawBlindBox(true);
  } else {
    playTone("roast");
    const shell = document.getElementById("phoneShell");
    shell.classList.remove("screen-shake");
    void shell.offsetWidth;
    shell.classList.add("screen-shake");
    const roasts = allRoasts();
    const roast = roasts[Math.floor(Math.random() * roasts.length)];
    document.getElementById("roastText").textContent = roast;
    document.getElementById("roastModal").classList.remove("hidden");
  }
}

function resetDailyVeto() {
  appState.vetoLeft = { A: 1, B: 1 };
  saveDailyVeto(appState.vetoLeft);
  appState.rejectedDishes = [];
  renderVetoCards();
  showToast(appState.lang === "en" ? "🔄 Both daily veto passes have been reset!" : "🔄 已手动重置今日两人的反悔卡！");
}

// ==========================================
// 彩蛋库 / 日记 / 我们 分支页面渲染
// ==========================================
function renderEggsTab() {
  renderPackBars();
  const customIdSet = new Set(appState.customEggs.map((x) => x.id));
  const list = allEggs().filter((e) => appState.eggFilter === "ALL" || e.rarity === appState.eggFilter);
  document.getElementById("eggListContainer").innerHTML = list.map((e) => `
    <div class="egg-item">
      <div class="egg-item-head">
        <div class="egg-item-badge">${escapeHTML(e.badge)}</div>
        ${customIdSet.has(e.id) ? `<button class="item-del-btn" data-del-egg="${e.id}" type="button" aria-label="Delete rule">✕</button>` : ""}
      </div>
      <div class="egg-item-text">${escapeHTML(e.text)}</div>
    </div>
  `).join("");
}

function renderDiaryTab() {
  const el = document.getElementById("diaryListContainer");
  if (!appState.diary.length) {
    el.innerHTML = appState.lang === "en"
      ? `<div class="diary-empty">
          <div>🍓 No dinner spins yet — reveal tonight's meal or tap "+ Log Meal" above!</div>
          <button class="cta-secondary" style="padding:9px 18px;border-radius:99px;" onclick="switchTab('draw')">🎀 Spin Tonight's Dinner</button>
        </div>`
      : `<div class="diary-empty">
          <div>🍓 还没有干饭记录，快去拆今晚第一盒，或点右上角「＋ 记一顿」手动打卡吧！</div>
          <button class="cta-secondary" style="padding:9px 18px;border-radius:99px;" onclick="switchTab('draw')">🎀 去拆今晚第一盒</button>
        </div>`;
    return;
  }
  const shareLabel = appState.lang === "en" ? "📸 View Date Receipt" : "📸 重出 3:4 晒图卡";
  el.innerHTML = appState.diary.map((item, idx) => `
    <div class="diary-item">
      <div class="diary-top">
        <span>${escapeHTML(item.dateStr)}</span>
        <div class="diary-top-right">
          <span>${escapeHTML(item.egg.badge)}</span>
          <button class="item-del-btn" data-del-diary="${item.id}" type="button" aria-label="Delete diary entry">🗑️</button>
        </div>
      </div>
      <div class="diary-dish">${escapeHTML(item.dish.emoji)} ${escapeHTML(item.dish.name)}</div>
      <div class="diary-egg">${escapeHTML(item.egg.text)}</div>
      ${item.photo ? `<img src="${item.photo}" class="diary-card-photo" alt="Meal photo" />` : ""}
      <button class="cta-secondary" style="width:100%;padding:8px;font-size:12px;margin-top:8px;" data-share-diary="${idx}" type="button">
        ${shareLabel}
      </button>
    </div>
  `).join("");
}

function renderMenuModal() {
  const dishes = allDishes();
  const customIdSet = new Set(appState.customDishes.map((x) => x.id));
  const titleEl = document.getElementById("menuModalTitle");
  if (titleEl) {
    titleEl.innerHTML = appState.lang === "en"
      ? `🍲 Full Dinner Menu (<span id="menuTotalCount">${dishes.length}</span>)`
      : `🍲 全部必吃菜单（<span id="menuTotalCount">${dishes.length}</span> 道）`;
  }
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
  const pickTxt = appState.lang === "en" ? "Pick This" : "就吃它";
  const unblackTxt = appState.lang === "en" ? "Unblock" : "移出黑榜";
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
          ${isBlack ? `<button class="item-del-btn" data-unblack-dish="${d.id}" type="button">${unblackTxt}</button>` : ""}
          ${customIdSet.has(d.id) ? `<button class="item-del-btn" data-del-dish="${d.id}" type="button" aria-label="Delete custom dish">✕</button>` : ""}
          <button class="menu-pick-btn" data-pick-dish="${d.id}" type="button">${pickTxt}</button>
        </div>
      </div>`;
    }).join("")
    : `<div class="diary-empty">${appState.lang === "en" ? "No matching dishes found — try another keyword~" : "没有找到匹配的菜，试试别的关键词~"}</div>`;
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
  document.getElementById("profileTabooRow").innerHTML = TABOO_OPTIONS.map((tOpt) => {
    const active = appState.taboos.includes(tOpt.key);
    return `<button class="taboo-chip ${active ? "active" : ""}" data-taboo="${tOpt.key}" type="button">${escapeHTML(tabooLabel(tOpt.key))}</button>`;
  }).join("");
}

function renderCustomDishManageList() {
  const el = document.getElementById("customDishManageList");
  const visibleDishes = appState.customDishes.filter((d) => !d.lang || d.lang === appState.lang);
  if (!visibleDishes.length) {
    el.innerHTML = "";
    return;
  }
  el.innerHTML = visibleDishes.map((d) => `
    <div class="custom-dish-pill">
      <span>${escapeHTML(d.emoji)} ${escapeHTML(d.name)} · ${escapeHTML(budgetLabel(d.budget || "mid"))}</span>
      <button class="item-del-btn" data-del-custom-dish="${d.id}" type="button" aria-label="Delete custom dish">✕</button>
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
  const isEnglishLike = /\s/.test(text) && !/[\u4e00-\u9fff]/.test(text);
  const tokens = isEnglishLike ? text.split(/(\s+)/) : Array.from(text);
  let line = "";
  let curY = y;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const testLine = line + tok;
    if (ctx.measureText(testLine).width > maxWidth && line.trim().length > 0) {
      ctx.fillText(line.trimEnd(), x, curY);
      line = tok.trimStart();
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trimEnd(), x, curY);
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

  const isEn = appState.lang === "en";
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
  ctx.fillStyle = "#946D7C";
  ctx.font = "700 26px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(isEn ? `🍓 Dinner Roulette · ${dateStr}` : `🍓 今晚吃啥呀 · ${dateStr}`, W / 2, 168);

  ctx.fillStyle = "#E85D88";
  ctx.font = "800 42px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText(isEn ? "Tonight Is Decided!" : "今晚就吃这个！", W / 2, 228);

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

  const pillText = `${modeLabel(d.mode)}  ·  ${flavorLabel(d.flavor)}  ·  ${budgetLabel(d.budget || "mid")}`;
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
    ? (isEn
      ? "Veto Log: " + vetoes.map((r) => `${r.who} passed on "${r.dish}"`).join(" / ")
      : "达咩战绩：" + vetoes.map((r) => `${r.who}嫌弃了「${r.dish}」`).join(" / "))
    : (isEn ? "1st Try Match · Zero Regrets ✨" : "一次开盒就心动 · 天作之合不反悔 ✨");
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
  ctx.fillText(isEn ? "LOCKED IN" : "盖章锁死", 0, imgA || imgB ? 48 : 30);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#C9426E";
  ctx.font = "700 25px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText(
    isEn ? "Play in your browser · Tonight's Dinner Roulette 🎲" : "今晚谁买单？截图发小红书 / 评论区交作业 🎲",
    W / 2,
    1324
  );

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

document.getElementById("boxBudgetRow").addEventListener("click", (ev) => {
  const btn = ev.target.closest(".chip");
  if (!btn) return;
  appState.budget = btn.dataset.budget;
  renderBoxSummary();
});

document.getElementById("boxTabooHint").addEventListener("click", () => switchTab("profile"));

document.getElementById("blindBox").addEventListener("click", () => drawBlindBox(false));
document.getElementById("drawBtn").addEventListener("click", () => drawBlindBox(false));
document.getElementById("redrawQuietBtn").addEventListener("click", () => {
  appState.rejectedDishes = [];
  setStep("q1");
});

document.getElementById("favDishBtn").addEventListener("click", () => {
  const d = appState.currentDish;
  if (!d) return;
  const isEn = appState.lang === "en";
  if (appState.favIds.includes(d.id)) {
    appState.favIds = appState.favIds.filter((id) => id !== d.id);
    showToast(isEn ? "Removed from Favorites" : "已移出红榜");
  } else {
    appState.favIds.push(d.id);
    appState.blackIds = appState.blackIds.filter((id) => id !== d.id);
    showToast(isEn ? "💗 Added to Favorites — 2× more likely to appear!" : "💗 已加入红榜，以后抽中概率翻倍！");
  }
  safeSetItem("bb_fav_ids", JSON.stringify(appState.favIds));
  safeSetItem("bb_black_ids", JSON.stringify(appState.blackIds));
  renderResultTasteActions();
});

document.getElementById("blackDishBtn").addEventListener("click", () => {
  const d = appState.currentDish;
  if (!d) return;
  const isEn = appState.lang === "en";
  if (appState.blackIds.includes(d.id)) {
    appState.blackIds = appState.blackIds.filter((id) => id !== d.id);
    showToast(isEn ? "Unblocked dish" : "已移出黑榜");
  } else {
    appState.blackIds.push(d.id);
    appState.favIds = appState.favIds.filter((id) => id !== d.id);
    showToast(isEn ? "💣 Blocked! We'll skip this dish from now on" : "💣 已拉黑！以后盲盒会自动跳过这道菜");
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
  showToast(appState.lang === "en"
    ? `📋 Copied "${coreKw}"! Paste it in Uber Eats or DoorDash`
    : `📋 已复制「${coreKw}」，打开美团/饿了么粘贴就能点啦！`);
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
    const isEn = appState.lang === "en";
    const dishTitle = (appState.lastShareDish || appState.currentDish)?.name || (isEn ? "receipt" : "结果卡");
    const filename = `${isEn ? "Dinner-Roulette" : "今晚吃啥盲盒"}-${dishTitle}.png`;
    const file = new File([blob], filename, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: isEn ? "Tonight's Dinner Roulette · Date Receipt" : "今晚吃啥盲盒 · 3:4 晒图卡",
        text: isEn ? `Tonight's dinner pick: ${dishTitle}!` : `今晚就吃「${dishTitle}」！`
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
  const prefix = appState.lang === "en" ? "Dinner-Roulette" : "今晚吃啥盲盒";
  a.download = `${prefix}-${(appState.lastShareDish || appState.currentDish)?.name || "card"}.png`;
  a.click();
  showToast(appState.lang === "en" ? "📸 Date-night receipt saved!" : "📸 高清晒图卡已下载！");
});

document.getElementById("copyCaptionBtn").addEventListener("click", async () => {
  const d = appState.lastShareDish || appState.currentDish;
  const e = appState.lastShareEgg || appState.currentEgg;
  if (!d || !e) return;
  const text = appState.lang === "en"
    ? `Tonight's Dinner Roulette picked: ${d.name} ${d.emoji}\nTable Rule: ${e.text}\nNo vetoes left — what time are we eating? 👀`
    : `今晚盲盒开出：【${d.name}】${d.emoji}\n彩蛋规则：${e.text}\n你们今晚抽到吃啥？把结果丢评论区比比谁更惨哈哈哈 #情侣日常 #今晚吃什么 #情侣盲盒`;
  await copyTextWithFallback(text);
  showToast(appState.lang === "en" ? "📋 Copied to text your partner!" : "📋 小红书配文已复制！");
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
  const isEn = appState.lang === "en";
  appState.customEggs.unshift({ id: Date.now(), text, rarity: "SSR", badge: isEn ? "💗 Custom Rule" : "💗 专属彩蛋" });
  safeSetItem("bb_custom_eggs", JSON.stringify(appState.customEggs));
  input.value = "";
  renderEggsTab();
  renderCoverMeta();
  showToast(isEn ? "💗 Added to your custom table rules!" : "💗 已加入你们的专属彩蛋池！");
});

document.getElementById("eggListContainer").addEventListener("click", (ev) => {
  const delBtn = ev.target.closest("[data-del-egg]");
  if (!delBtn) return;
  const id = Number(delBtn.dataset.delEgg);
  appState.customEggs = appState.customEggs.filter((x) => x.id !== id);
  safeSetItem("bb_custom_eggs", JSON.stringify(appState.customEggs));
  renderEggsTab();
  renderCoverMeta();
  showToast(appState.lang === "en" ? "🗑️ Custom rule removed" : "🗑️ 已移除该条专属彩蛋");
});

document.getElementById("diaryListContainer").addEventListener("click", (ev) => {
  const delBtn = ev.target.closest("[data-del-diary]");
  if (delBtn) {
    const id = Number(delBtn.dataset.delDiary);
    appState.diary = appState.diary.filter((x) => x.id !== id);
    safeSetItem("bb_diary", JSON.stringify(appState.diary));
    renderDiaryTab();
    showToast(appState.lang === "en" ? "🗑️ History entry deleted" : "🗑️ 已删除该条干饭记录");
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
    showToast(appState.lang === "en" ? "Unblocked dish" : "已移出黑榜");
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
    showToast(appState.lang === "en" ? "🗑️ Custom dish removed" : "🗑️ 已从盲盒池移除该菜品");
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
  const isEn = appState.lang === "en";
  const a = document.getElementById("inputNameA").value.trim() || (isEn ? "Me" : "我");
  const b = document.getElementById("inputNameB").value.trim() || (isEn ? "Babe" : "对象");
  appState.playerA = a;
  appState.playerB = b;
  safeSetItem("bb_name_a", a);
  safeSetItem("bb_name_b", b);
  renderCoverMeta();
  renderVetoCards();
  showToast(isEn ? `💗 Saved couple profile: ${a} ♥ ${b}` : `💗 已更新情侣名片：${a} ♥ ${b}`);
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
  const isEn = appState.lang === "en";
  showToast(appState.taboos.length
    ? (isEn ? "🚫 Updated permanent food no-gos" : "🚫 已更新忌口避雷档案")
    : (isEn ? "✨ Cleared all food no-gos" : "✨ 已清空忌口限制"));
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
    lang: appState.lang,
    name,
    desc: appState.lang === "en"
      ? `${appState.playerA} & ${appState.playerB}'s custom favorite 💗`
      : `${appState.playerA} & ${appState.playerB} 一起加进盲盒的心头好 💗`,
    mode,
    flavor,
    budget,
    taboos: [],
    emoji: "🍲",
    tag: appState.lang === "en" ? "Custom Pick" : "自定义菜品"
  });
  safeSetItem("bb_custom_dishes", JSON.stringify(appState.customDishes));
  nameInput.value = "";
  renderCustomDishManageList();
  renderCoverMeta();
  showToast(appState.lang === "en" ? `🍲 "${name}" added to your dinner pool!` : `🍲 「${name}」已加入盲盒池！`);
});

document.getElementById("customDishManageList").addEventListener("click", (ev) => {
  const delBtn = ev.target.closest("[data-del-custom-dish]");
  if (!delBtn) return;
  const id = Number(delBtn.dataset.delCustomDish);
  appState.customDishes = appState.customDishes.filter((x) => x.id !== id);
  safeSetItem("bb_custom_dishes", JSON.stringify(appState.customDishes));
  renderCustomDishManageList();
  renderCoverMeta();
  showToast(appState.lang === "en" ? "🗑️ Custom dish removed" : "🗑️ 已移除该自定义菜品");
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
  showToast(appState.lang === "en"
    ? "🙅 Each of you gets 1 Daily Veto Pass to swap a dish — try twice and get roasted!"
    : "🙅 抽到不喜欢的菜，每人每天有 1 次达咩反悔换菜机会！");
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
  const isEn = appState.lang === "en";
  const dishName = document.getElementById("diaryDishInput").value.trim();
  if (!dishName) {
    showToast(isEn ? "Type what you ate tonight first~" : "先写一下今天吃了啥呀~");
    return;
  }
  const note = document.getElementById("diaryNoteInput").value.trim() || (isEn ? "Best dinner date together 💗" : "一起干饭最开心 💗");
  const now = new Date();
  const dateStr = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  appState.diary.unshift({
    id: Date.now(),
    dateStr,
    dish: { id: Date.now(), name: dishName, desc: note, mode: "dineout", flavor: "all", emoji: "🍽️", tag: isEn ? "Date Log" : "干饭打卡" },
    egg: { id: 0, text: note, rarity: "SSR", badge: isEn ? "📖 Logged Meal" : "📖 手动打卡" },
    photo: appState.pendingDiaryPhoto,
    vetoes: []
  });
  appState.diary = appState.diary.slice(0, 30);
  safeSetItem("bb_diary", JSON.stringify(appState.diary));
  document.getElementById("addDiaryModal").classList.add("hidden");
  renderDiaryTab();
  showToast(isEn ? "📖 Saved to Date-Night History!" : "📖 已记录进干饭日记！");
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
    showToast(appState.lang === "en" ? `📷 Updated ${appState.playerA}'s photo!` : "📷 已换上玩家 A 的专属头像！");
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
    showToast(appState.lang === "en" ? `📷 Updated ${appState.playerB}'s photo!` : "📷 已换上玩家 B 的专属头像！");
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

// ==========================================
// 双语切换 + 主题卡包解锁 + 跨年/纪念日定制礼逻辑
// ==========================================
function applyLanguage() {
  const isEn = appState.lang === "en";
  document.documentElement.lang = isEn ? "en" : "zh-CN";
  document.title = t("pageTitle");
  document.getElementById("sbTitle").textContent = isEn ? "Dinner Roulette" : "今晚吃啥盲盒";
  document.getElementById("sbSub").textContent = isEn ? "Date-Night Web Game" : "在线情侣干饭小网页";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });

  const q1Map = {
    delivery: isEn ? ["Delivery", "Cozy at home"] : ["窝家点外卖", "躺着追剧拆美食"],
    dineout: isEn ? ["Dine Out", "Date-night out"] : ["牵手出去吃", "出门约会逛吃逛吃"],
    cook: isEn ? ["Cook Together", "Kitchen date vibe"] : ["一起自己做", "厨房烟火气最甜"],
    all: isEn ? ["Anything Goes", "Full surprise pool"] : ["都可以听你的", "全池子随机惊喜"]
  };
  document.getElementById("q1OptDeliveryName").textContent = q1Map.delivery[0];
  document.getElementById("q1OptDeliveryHint").textContent = q1Map.delivery[1];
  document.getElementById("q1OptDineoutName").textContent = q1Map.dineout[0];
  document.getElementById("q1OptDineoutHint").textContent = q1Map.dineout[1];
  document.getElementById("q1OptCookName").textContent = q1Map.cook[0];
  document.getElementById("q1OptCookHint").textContent = q1Map.cook[1];
  document.getElementById("q1OptAllName").textContent = q1Map.all[0];
  document.getElementById("q1OptAllHint").textContent = q1Map.all[1];

  const q2Map = {
    spicy: isEn ? ["Spicy & Bold", "Fiery flavor kick"] : ["过瘾香辣", "红油火锅重口暴击"],
    light: isEn ? ["Fresh & Light", "Clean & cozy"] : ["温柔清淡", "暖胃鲜甜零负担"],
    indulgent: isEn ? ["Comfort Splurge", "Cheese, steak & carbs"] : ["快乐放纵餐", "芝士烤肉碳水狂欢"],
    all: isEn ? ["Surprise Me", "Let fate decide"] : ["随便交给命运", "拆到啥就吃啥"]
  };
  document.getElementById("q2OptSpicyName").textContent = q2Map.spicy[0];
  document.getElementById("q2OptSpicyHint").textContent = q2Map.spicy[1];
  document.getElementById("q2OptLightName").textContent = q2Map.light[0];
  document.getElementById("q2OptLightHint").textContent = q2Map.light[1];
  document.getElementById("q2OptIndulgentName").textContent = q2Map.indulgent[0];
  document.getElementById("q2OptIndulgentHint").textContent = q2Map.indulgent[1];
  document.getElementById("q2OptAllName").textContent = q2Map.all[0];
  document.getElementById("q2OptAllHint").textContent = q2Map.all[1];

  const bBtns = document.querySelectorAll("#boxBudgetRow .chip");
  const bKeys = ["all", "low", "mid", "high"];
  bBtns.forEach((b, i) => { b.textContent = budgetLabel(bKeys[i]); });

  document.getElementById("customEggInput").placeholder = t("addEggPlaceholder");
  document.getElementById("customDishName").placeholder = t("addDishPlaceholder");
  document.getElementById("menuSearchInput").placeholder = t("menuSearchPlaceholder");
  document.getElementById("inputNameA").placeholder = isEn ? "e.g. Me / Alex" : "例如：我 / 宝宝";
  document.getElementById("inputNameB").placeholder = isEn ? "e.g. Babe / Mia" : "例如：对象 / 猪猪";
  document.getElementById("diaryDishInput").placeholder = isEn ? "e.g. Truffle Burger & Milkshake" : "例如：楼下牛油火锅 + 冰粉";
  document.getElementById("diaryNoteInput").placeholder = isEn ? "e.g. Babe paid, 10/10 date night!" : "例如：对象买单，超级满足的一天！";
  document.getElementById("giftDaysInput").placeholder = isEn ? "New Year's Eve 2027 · Day 365" : "2027 跨年限定 · 第 365 天";
  document.getElementById("giftNoteInput").placeholder = isEn ? "Write an inside joke or sweet love note..." : "写一句只有你们懂的话...";
  document.getElementById("giftDishesInput").placeholder = isEn ? "Truffle Pasta, Korean Fried Chicken, Crème Brûlée" : "M9和牛寿喜锅, 重庆老火锅, 焦糖布丁";

  document.getElementById("sidebarCoupleCard").title = isEn ? "Edit couple names & avatars" : "点击修改昵称和头像";
  document.getElementById("coverCoupleBadge").title = isEn ? "Edit couple names" : "点击去修改昵称";
  document.getElementById("coverHeroBox").title = isEn ? "Tap to preview another combo" : "点一下换一组悬念";
  const heroImg = document.getElementById("coverHeroImg");
  if (heroImg) heroImg.alt = isEn ? "Tonight's Dinner Roulette cover illustration" : "今晚吃啥呀少女漫封面";
  const musicBtn = document.getElementById("musicToggleBtn");
  const musicTip = isEn ? "Toggle music & sound effects" : "轻音乐与音效开关";
  musicBtn.title = musicTip;
  musicBtn.setAttribute("aria-label", musicTip);
  document.getElementById("sharePreviewImg").alt = isEn ? "Tonight's Dinner Roulette Date Receipt" : "今晚吃啥盲盒 3:4 晒图结果卡";

  const menuTitleEl = document.getElementById("menuModalTitle");
  if (menuTitleEl) {
    const cnt = allDishes().length;
    menuTitleEl.innerHTML = isEn
      ? `🍲 Full Dinner Menu (<span id="menuTotalCount">${cnt}</span>)`
      : `🍲 全部必吃菜单（<span id="menuTotalCount">${cnt}</span> 道）`;
  }
  document.getElementById("addDiaryModalTitle").textContent = isEn ? "📖 Log a Date-Night Meal" : "📖 记一顿我们的干饭日记";
  document.getElementById("diaryDishLabel").textContent = isEn ? "What did we eat?" : "今天吃了什么？";
  document.getElementById("diaryNoteLabel").textContent = isEn ? "Quick note / who treated?" : "一句打卡记录 / 谁买的单";
  document.getElementById("diaryPhotoLabel").textContent = isEn ? "Add a food or selfie photo (optional)" : "上传美食/合照照片（可选）";
  document.getElementById("diaryPhotoBtnText").textContent = isEn ? "📷 Choose Photo" : "📷 选择照片";
  document.getElementById("saveDiaryEntryBtn").textContent = isEn ? "Save to History" : "保存进干饭日记";

  const modeOpts = document.getElementById("customDishMode").options;
  modeOpts[0].textContent = modeLabel("delivery");
  modeOpts[1].textContent = modeLabel("dineout");
  modeOpts[2].textContent = modeLabel("cook");

  const flavorOpts = document.getElementById("customDishFlavor").options;
  flavorOpts[0].textContent = flavorLabel("spicy");
  flavorOpts[1].textContent = flavorLabel("light");
  flavorOpts[2].textContent = flavorLabel("indulgent");

  const budgetOpts = document.getElementById("customDishBudget").options;
  budgetOpts[0].textContent = budgetLabel("low");
  budgetOpts[1].textContent = budgetLabel("mid");
  budgetOpts[2].textContent = budgetLabel("high");

  const occOpts = document.getElementById("giftOccasionSelect").options;
  occOpts[0].textContent = isEn ? "🎆 New Year's Eve Surprise" : "🎆 跨年专属礼盒";
  occOpts[1].textContent = isEn ? "💖 Anniversary Surprise" : "💖 纪念日惊喜";
  occOpts[2].textContent = isEn ? "🎂 Birthday Spoil Link" : "🎂 生日宠溺盒";
  document.getElementById("blindBox").setAttribute("aria-label", isEn ? "Tap to reveal dinner" : "点击揭晓今晚吃啥");

  const eggChips = document.querySelectorAll("#eggFilterRow .chip");
  const eggChipLabels = isEn
    ? ["All", "✨ SSR Spoil", "😈 Chaos", "🎟️ Date"]
    : ["全部", "✨ SSR 霸总", "😈 整活", "🎟️ 互动"];
  eggChips.forEach((c, i) => { if (eggChipLabels[i]) c.textContent = eggChipLabels[i]; });

  const menuChips = document.querySelectorAll("#menuFilterRow .chip");
  const menuChipLabels = isEn
    ? ["All", "🛵 Delivery", "🥢 Dine Out", "🍳 Cook", "🌶️ Spicy", "🥬 Light", "🍔 Comfort", "💗 Favs", "💣 Blocked"]
    : ["全部", "🛵 外卖", "🥢 出去吃", "🍳 自己做", "🌶️ 辣", "🥬 清淡", "🍔 放纵", "💗 红榜", "💣 黑榜"];
  menuChips.forEach((c, i) => { if (menuChipLabels[i]) c.textContent = menuChipLabels[i]; });

  document.getElementById("uploadAvatarLabelA").childNodes[0].textContent = isEn ? "📷 Photo " : "📷 传头像 ";
  document.getElementById("uploadAvatarLabelB").childNodes[0].textContent = isEn ? "📷 Photo " : "📷 传头像 ";
  document.getElementById("quickEggText").textContent = isEn
    ? "Tap below to draw a random couple rule card~"
    : "点下面按钮，单抽一条今晚的情侣彩蛋规则~";

  renderCoverMeta();
  rotateCoverTeasers();
  renderPackBars();
  renderVetoCards();
  renderMusicButtons();
  if (appState.step === "box") renderBoxSummary();
  if (appState.step === "result" && appState.currentDish) renderResultView();
  if (appState.activeTab === "eggs") renderEggsTab();
  if (appState.activeTab === "diary") renderDiaryTab();
  if (appState.activeTab === "profile") renderProfileTab();
}

function toggleLanguage() {
  const prev = appState.lang;
  appState.lang = prev === "en" ? "zh" : "en";
  safeSetItem("bb_lang", appState.lang);
  if (appState.lang === "en") {
    if (appState.playerA === "我") appState.playerA = "Me";
    if (appState.playerB === "对象") appState.playerB = "Babe";
  } else {
    if (appState.playerA === "Me") appState.playerA = "我";
    if (appState.playerB === "Babe") appState.playerB = "对象";
  }
  appState.seenDishIds.clear();
  try {
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) {
      url.searchParams.set("lang", appState.lang);
      history.replaceState(null, "", url.toString());
    }
  } catch (_) {}
  applyLanguage();
  showToast(appState.lang === "en" ? "🌐 Switched to English (Global Mode)" : "🌐 已切换为简体中文");
}

function openUnlockModal(targetPack) {
  appState.pendingUnlockTarget = targetPack || "tipsy";
  const isEn = appState.lang === "en";
  const isGift = targetPack === "gift";
  const pack = THEME_PACKS[isGift ? "anniv" : (targetPack || "tipsy")];

  document.getElementById("unlockTitle").textContent = isGift
    ? (isEn ? "🎁 Unlock Custom Surprise Link + VIP" : "🎁 解锁跨年/纪念日定制礼通票")
    : (isEn ? `Unlock ${pack.nameEn} Deck` : `解锁 ${pack.nameZh} 卡包`);
  document.getElementById("unlockDesc").textContent = isGift
    ? (isEn ? "Create unlimited custom fireworks surprise links to text your partner + unlock all 3 date-night decks!" : "解锁生成永久专属定制礼链接 + 全部 3 套情绪互动卡包！")
    : (isEn ? pack.descEn : pack.descZh);

  const previews = isEn ? pack.previewEn : pack.previewZh;
  document.getElementById("unlockPreviewList").innerHTML = previews.map((c) => `
    <div class="teaser-preview-card">
      <strong>${escapeHTML(c.badge)} (${isEn ? "Free Preview" : "免费试看"})</strong>
      <span>${escapeHTML(c.text)}</span>
    </div>
  `).join("");

  const singleBtn = document.getElementById("buySinglePackBtn");
  singleBtn.classList.toggle("hidden", isGift);
  singleBtn.textContent = isEn
    ? `🔓 Unlock ${pack.nameEn} — ${pack.priceEn}`
    : `🔓 解锁当前卡包 — ${pack.priceZh}`;

  document.getElementById("buyVipBundleBtn").textContent = isEn
    ? "👑 VIP Pass (All 3 Decks + Custom Surprise Links) — $7.99"
    : "👑 VIP 全套通票（3 套卡包 + 定制跨年礼链接）— ¥19.9";

  document.getElementById("licenseKeyLabel").textContent = isEn
    ? "Already purchased? Paste your License Key:"
    : "已购买？输入邮箱或回执页的激活码：";
  document.getElementById("redeemKeyBtn").textContent = isEn ? "Activate" : "激活";
  document.getElementById("licenseKeyInput").value = "";
  document.getElementById("unlockModal").classList.remove("hidden");
}

function handlePackClick(ev) {
  const btn = ev.target.closest(".pack-pill");
  if (!btn) return;
  const packId = btn.dataset.pack;
  if (packId === "free" || appState.unlockedPacks.includes(packId)) {
    appState.activeGift = null;
    appState.activePack = packId;
    renderPackBars();
    if (appState.step === "box") renderBoxSummary();
    if (appState.activeTab === "eggs") renderEggsTab();
    renderCoverMeta();
    const p = THEME_PACKS[packId];
    showToast(appState.lang === "en" ? `✨ Switched to ${p.nameEn}` : `✨ 已切换为「${p.nameZh}」`);
  } else {
    openUnlockModal(packId);
  }
}

function renderGiftCouponsGrid() {
  const isEn = appState.lang === "en";
  document.getElementById("giftCouponsGrid").innerHTML = GIFT_COUPON_PRESETS.map((c) => {
    const idStr = String(c.id);
    const selected = appState.selectedCouponIds.includes(idStr);
    return `<button class="coupon-check-item ${selected ? "selected" : ""}" data-coupon-id="${escapeHTML(idStr)}" type="button">${escapeHTML(isEn ? c.badgeEn : c.badgeZh)}</button>`;
  }).join("");
}

function openGiftBuilderModal() {
  const isEn = appState.lang === "en";
  document.getElementById("giftBuilderTitle").textContent = isEn ? "🎁 Create a Custom Surprise Link" : "🎁 定制送 TA 的专属盲盒礼";
  document.getElementById("giftBuilderSub").textContent = isEn
    ? "Add your love note, their favorite meals & 6 love coupons — preview free!"
    : "写下情话、挑好 TA 爱吃的菜和宠溺特权券，可先免费预览开盒效果！";
  document.getElementById("giftOccasionLabel").textContent = isEn ? "Occasion" : "礼物主题";
  document.getElementById("giftFromLabel").textContent = isEn ? "From (Your Name)" : "你的名字";
  document.getElementById("giftToLabel").textContent = isEn ? "To (Partner's Name)" : "TA 的名字";
  document.getElementById("giftDaysLabel").textContent = isEn ? "Milestone Tag" : "纪念标签";
  document.getElementById("giftNoteLabel").textContent = isEn ? "Love Note" : "开盒情话寄语";
  document.getElementById("giftDishesLabel").textContent = isEn ? "Partner's Favorite Dishes (comma-separated)" : "TA 最爱吃的菜（逗号分隔）";
  document.getElementById("giftCouponsLabel").textContent = isEn ? "Pick Love Coupons Inside" : "勾选送给 TA 的宠溺特权券";
  document.getElementById("previewGiftBoxBtn").textContent = isEn ? "✨ Free Live Preview" : "✨ 免费预览开盒效果";
  document.getElementById("createGiftLinkBtn").textContent = appState.unlockedPacks.includes("gift")
    ? (isEn ? "🔗 Copy Shareable Surprise Link" : "🔗 立即生成专属礼物链接")
    : (isEn ? "🔗 Unlock & Create Surprise Link ($7.99)" : "🔗 生成永久礼物链接（¥19.9）");
  document.getElementById("giftShareUrlLabel").textContent = isEn
    ? "Shareable Gift Link Ready (No paywall for your partner!):"
    : "专属礼物链接已生成（发给 TA 打开直接领惊喜）：";
  document.getElementById("copyGiftUrlBtn").textContent = isEn ? "Copy" : "复制";

  if (!document.getElementById("giftFromInput").value) {
    document.getElementById("giftFromInput").value = appState.playerA;
  }
  if (!document.getElementById("giftToInput").value) {
    document.getElementById("giftToInput").value = appState.playerB;
  }
  if (!document.getElementById("giftDaysInput").value) {
    document.getElementById("giftDaysInput").value = isEn ? "NYE 2027 · Day 365" : "2027 跨年限定 · 第 365 天";
  }
  if (!document.getElementById("giftNoteInput").value) {
    document.getElementById("giftNoteInput").value = isEn
      ? "Every meal with you is my favorite date. Happy New Year, let's unbox tonight's dinner!"
      : "新的一年也要和你一起好好吃饭、慢慢变老，先拆开你的跨年专属盲盒吧 💗";
  }
  if (!document.getElementById("giftDishesInput").value) {
    document.getElementById("giftDishesInput").value = isEn
      ? "Dry-Aged Ribeye Steak, Omakase Sushi, Truffle Pasta, Birria Tacos"
      : "M9和牛寿喜锅, 重庆九宫格老火锅, 焦糖布丁, 小龙虾配冰可乐";
  }
  renderGiftCouponsGrid();
  document.getElementById("giftLinkResultWrap").classList.add("hidden");
  document.getElementById("giftBuilderModal").classList.remove("hidden");
}

function collectGiftPayloadFromForm() {
  const isEn = appState.lang === "en";
  const occ = document.getElementById("giftOccasionSelect").value;
  const from = document.getElementById("giftFromInput").value.trim() || appState.playerA;
  const to = document.getElementById("giftToInput").value.trim() || appState.playerB;
  const days = document.getElementById("giftDaysInput").value.trim() || (isEn ? "2027 Special" : "2027 跨年限定");
  const note = document.getElementById("giftNoteInput").value.trim() || (isEn ? "Made just for you 💗" : "专属于你的新年惊喜 💗");
  const rawDishes = document.getElementById("giftDishesInput").value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
  const dishNames = rawDishes.length ? rawDishes : (isEn ? ["Steak Night", "Sushi Date"] : ["和牛寿喜锅", "重庆老火锅"]);
  const dishes = dishNames.map((name, idx) => ({
    id: 9000 + idx,
    name,
    desc: isEn ? `Hand-picked for ${to} by ${from} 💗` : `${from} 亲手放进盲盒里送给 ${to} 的专属最爱 💗`,
    mode: "dineout",
    flavor: "indulgent",
    budget: "high",
    taboos: [],
    emoji: ["🍲", "🥩", "🍣", "🍰"][idx % 4],
    tag: isEn ? "Gift Pick" : "专属定制"
  }));
  const chosenPresets = GIFT_COUPON_PRESETS.filter((c) => appState.selectedCouponIds.includes(String(c.id)));
  const finalPresets = chosenPresets.length ? chosenPresets : [GIFT_COUPON_PRESETS[0], GIFT_COUPON_PRESETS[1]];
  const coupons = finalPresets.map((c, idx) => ({
    id: 9500 + idx,
    badge: isEn ? c.badgeEn : c.badgeZh,
    text: isEn ? c.textEn : c.textZh,
    rarity: "SSR"
  }));
  return { v: 1, lang: appState.lang, occ, from, to, days, note, dishes, coupons };
}

function openGiftLandingOverlay(giftObj, isPreview) {
  appState.pendingGiftPayload = giftObj;
  appState.giftPreviewMode = isPreview;
  const isEn = (giftObj.lang || appState.lang) === "en";
  const occBadge = {
    nye: isEn ? "🎆 2027 New Year's Eve Gift Box" : "🎆 2027 跨年限定礼盒",
    anniv: isEn ? "💖 Anniversary Surprise Box" : "💖 纪念日高甜盲盒",
    bday: isEn ? "🎂 Birthday Spoil Box" : "🎂 生日专属宠溺盒"
  }[giftObj.occ] || (isEn ? "🎁 Custom Couple Box" : "🎁 情侣专属定制礼");

  document.getElementById("giftPreviewNotice").classList.toggle("hidden", !isPreview);
  document.getElementById("giftPreviewBannerText").textContent = isEn ? "👀 Free Live Preview" : "👀 免费预览模式";
  document.getElementById("unlockFromPreviewBtn").textContent = isEn ? "Get Gift Link" : "去生成链接";
  document.getElementById("exitPreviewBtn").textContent = isEn ? "Back to Edit" : "返回编辑";
  document.getElementById("giftLandingBadge").textContent = occBadge;
  document.getElementById("giftLandingTitle").textContent = isEn ? `For ${giftObj.to} 💗` : `致亲爱的 ${giftObj.to} 💗`;
  document.getElementById("giftLandingNote").textContent = giftObj.note;
  const couponsWrap = document.getElementById("giftLandingCoupons");
  if (couponsWrap) {
    const coupons = Array.isArray(giftObj.coupons) ? giftObj.coupons : [];
    couponsWrap.innerHTML = coupons.map((c) =>
      `<span class="gift-coupon-chip">${escapeHTML(c.badge)}</span>`
    ).join("");
    couponsWrap.classList.toggle("hidden", !coupons.length);
  }
  document.getElementById("giftLandingMeta").textContent = `From ${giftObj.from} · ${giftObj.days}`;
  document.getElementById("unboxGiftNowBtn").textContent = isEn
    ? "🎀 Unbox Your Custom Surprise →"
    : "🎀 拆开专属于你的宠溺盲盒 →";
  document.getElementById("giftLandingOverlay").classList.remove("hidden");
  playTone("pop");
  fireFireworks();
}

function generateAndShowGiftUrl(payload) {
  const encoded = encodeGiftPayload(payload);
  const url = `${location.origin}${location.pathname}?lang=${payload.lang}&gift=${encoded}`;
  document.getElementById("giftShareUrlInput").value = url;
  document.getElementById("giftLinkResultWrap").classList.remove("hidden");
  copyTextWithFallback(url);
  fireConfetti();
  showToast(appState.lang === "en" ? "🔗 Gift link generated & copied!" : "🔗 专属礼物链接已生成并复制！");
}

document.getElementById("langToggleBtn").addEventListener("click", toggleLanguage);
document.getElementById("sidebarLangBtn").addEventListener("click", toggleLanguage);
document.getElementById("coverGiftBtn").addEventListener("click", openGiftBuilderModal);
document.getElementById("sidebarGiftBtn").addEventListener("click", openGiftBuilderModal);
document.getElementById("boxPackBar").addEventListener("click", handlePackClick);
document.getElementById("eggsPackBar").addEventListener("click", handlePackClick);
document.getElementById("exitGiftModeBtn").addEventListener("click", () => {
  appState.activeGift = null;
  renderBoxSummary();
  showToast(appState.lang === "en" ? "Returned to standard pool" : "已退出定制礼物模式");
});

document.getElementById("closeUnlockBtn").addEventListener("click", () => {
  document.getElementById("unlockModal").classList.add("hidden");
});
document.getElementById("buySinglePackBtn").addEventListener("click", () => {
  const url = appState.lang === "en" ? MONETIZE_CONFIG.checkoutUrlPackEn : MONETIZE_CONFIG.checkoutUrlPackZh;
  if (url) {
    window.open(url, "_blank", "noopener");
  } else {
    document.getElementById("licenseKeyInput").focus();
    showToast(appState.lang === "en"
      ? "Paste your License Key below to activate"
      : "请在下方输入兑换码激活");
  }
});
document.getElementById("buyVipBundleBtn").addEventListener("click", () => {
  const url = appState.lang === "en" ? MONETIZE_CONFIG.checkoutUrlVipEn : MONETIZE_CONFIG.checkoutUrlVipZh;
  if (url) {
    window.open(url, "_blank", "noopener");
  } else {
    document.getElementById("licenseKeyInput").focus();
    showToast(appState.lang === "en"
      ? "Paste your VIP License Key below to activate"
      : "请在下方输入 VIP 兑换码激活");
  }
});
document.getElementById("redeemKeyBtn").addEventListener("click", async () => {
  const btn = document.getElementById("redeemKeyBtn");
  const raw = document.getElementById("licenseKeyInput").value;
  if (!raw.trim()) return;
  const isEn = appState.lang === "en";
  btn.disabled = true;
  btn.textContent = isEn ? "Verifying..." : "核销中...";
  const targetForRedeem = appState.pendingUnlockTarget === "gift" ? "__choose__" : appState.pendingUnlockTarget;
  const res = await verifyGumroadLicense(raw, targetForRedeem);
  btn.disabled = false;
  btn.textContent = isEn ? "Activate" : "激活";

  if (!res.ok) {
    const errMap = {
      limit: isEn ? "⚠️ This license reached its 5-device limit" : "⚠️ 该激活码已达 5 台设备激活上限",
      refunded: isEn ? "⚠️ This purchase was refunded" : "⚠️ 该订单已退款失效",
      network: isEn ? "⚠️ Network error verifying license, try again" : "⚠️ 网络异常，请稍后重试核销",
      invalid: isEn ? "❌ Invalid License Key" : "❌ 兑换码无效，请核对后重试"
    };
    showToast(errMap[res.reason] || errMap.invalid);
    return;
  }
  document.getElementById("unlockModal").classList.add("hidden");
  if (res.choosePack) {
    openPackPickerModal();
    return;
  }
  const unlocked = res.packs;
  const merged = Array.from(new Set([...appState.unlockedPacks, ...unlocked]));
  appState.unlockedPacks = merged;
  safeSetItem("bb_unlocked_packs", JSON.stringify(merged));
  playTone("pop");
  if (res.isVip) fireFireworks(); else fireConfetti();

  if (appState.pendingUnlockTarget === "gift" && merged.includes("gift")) {
    openGiftBuilderModal();
    generateAndShowGiftUrl(collectGiftPayloadFromForm());
  } else {
    appState.activePack = unlocked[0];
    renderPackBars();
    if (appState.step === "box") renderBoxSummary();
    if (appState.activeTab === "eggs") renderEggsTab();
    renderCoverMeta();
    showToast(isEn ? "🎉 Unlocked! Enjoy your new pack!" : "🎉 激活成功！已为你解锁主题卡包");
  }
});

document.getElementById("closeGiftBuilderBtn").addEventListener("click", () => {
  document.getElementById("giftBuilderModal").classList.add("hidden");
});
document.getElementById("giftCouponsGrid").addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-coupon-id]");
  if (!btn) return;
  const id = btn.dataset.couponId;
  if (appState.selectedCouponIds.includes(id)) {
    appState.selectedCouponIds = appState.selectedCouponIds.filter((x) => x !== id);
  } else {
    appState.selectedCouponIds.push(id);
  }
  renderGiftCouponsGrid();
});
document.getElementById("previewGiftBoxBtn").addEventListener("click", () => {
  const payload = collectGiftPayloadFromForm();
  document.getElementById("giftBuilderModal").classList.add("hidden");
  openGiftLandingOverlay(payload, true);
});
document.getElementById("createGiftLinkBtn").addEventListener("click", () => {
  const payload = collectGiftPayloadFromForm();
  if (appState.unlockedPacks.includes("gift")) {
    generateAndShowGiftUrl(payload);
  } else {
    document.getElementById("giftBuilderModal").classList.add("hidden");
    openUnlockModal("gift");
  }
});
document.getElementById("copyGiftUrlBtn").addEventListener("click", async () => {
  const url = document.getElementById("giftShareUrlInput").value;
  if (!url) return;
  await copyTextWithFallback(url);
  showToast(appState.lang === "en" ? "📋 Gift link copied!" : "📋 专属礼物链接已复制！");
});
document.getElementById("exitPreviewBtn").addEventListener("click", () => {
  document.getElementById("giftLandingOverlay").classList.add("hidden");
  document.getElementById("giftBuilderModal").classList.remove("hidden");
});
document.getElementById("unlockFromPreviewBtn").addEventListener("click", () => {
  document.getElementById("giftLandingOverlay").classList.add("hidden");
  if (appState.unlockedPacks.includes("gift")) {
    openGiftBuilderModal();
    generateAndShowGiftUrl(appState.pendingGiftPayload || collectGiftPayloadFromForm());
  } else {
    openUnlockModal("gift");
  }
});
document.getElementById("unboxGiftNowBtn").addEventListener("click", () => {
  const gift = appState.pendingGiftPayload;
  if (!gift) return;
  appState.activeGift = gift;
  appState.playerA = gift.from;
  appState.playerB = gift.to;
  appState.seenDishIds.clear();
  document.getElementById("giftLandingOverlay").classList.add("hidden");
  switchTab("draw");
  setStep("box");
  renderCoverMeta();
  renderVetoCards();
});

function openPackPickerModal() {
  const isEn = appState.lang === "en";
  safeSetItem("bb_unclaimed_single_credit", "1");
  const ownedTag = (id) => appState.unlockedPacks.includes(id) ? (isEn ? " (Unlocked ✓)" : "（已拥有 ✓）") : "";
  document.getElementById("packPickerTitle").textContent = isEn
    ? "🍷 Pick 1 Date-Night Deck to Unlock"
    : "🍷 选择你要解锁的 1 套主题卡包";
  document.getElementById("packPickerSub").textContent = isEn
    ? "Your license key is verified! Tap the 10-card deck you want to activate right now:"
    : "你的兑换码已验证通过！请选择要立即解锁的 1 套（10 张）主题卡包：";
  document.getElementById("pickPackTipsyBtn").textContent = isEn
    ? `🍷 Tipsy Date Deck — 10 flirty dares & confessions${ownedTag("tipsy")}`
    : `🍷 微醺升温包 — 10 张暧昧真心话与互动签${ownedTag("tipsy")}`;
  document.getElementById("pickPackMakeupBtn").textContent = isEn
    ? `🥺 Peace & Make-Up Deck — 10 zero-ego truce prompts${ownedTag("makeup")}`
    : `🥺 吵架破冰包 — 10 张零尴尬台阶与抱抱签${ownedTag("makeup")}`;
  document.getElementById("pickPackAnnivBtn").textContent = isEn
    ? `🥂 Anniversary Deck — 10 milestone toasts & wishes${ownedTag("anniv")}`
    : `🥂 纪念日高甜包 — 10 张仪式感许愿与浪漫签${ownedTag("anniv")}`;
  document.getElementById("packPickerModal").classList.remove("hidden");
  playTone("pop");
  fireConfetti();
}

function finalizeSinglePackChoice(packId) {
  if (!["tipsy", "makeup", "anniv"].includes(packId)) return;
  const merged = Array.from(new Set([...appState.unlockedPacks, packId]));
  appState.unlockedPacks = merged;
  safeSetItem("bb_unlocked_packs", JSON.stringify(merged));
  safeRemoveItem("bb_unclaimed_single_credit");
  appState.activePack = packId;
  document.getElementById("packPickerModal").classList.add("hidden");
  renderPackBars();
  if (appState.step === "box") renderBoxSummary();
  if (appState.activeTab === "eggs") renderEggsTab();
  renderCoverMeta();
  playTone("pop");
  fireConfetti();
  const p = THEME_PACKS[packId];
  showToast(appState.lang === "en"
    ? `🎉 Unlocked ${p ? p.nameEn : packId}!`
    : `🎉 已成功解锁「${p ? p.nameZh : packId}」！`);
}

document.getElementById("closePackPickerBtn").addEventListener("click", () => {
  document.getElementById("packPickerModal").classList.add("hidden");
});
document.getElementById("packPickerModal").addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-pick-pack]");
  if (btn) finalizeSinglePackChoice(btn.dataset.pickPack);
});

// 初始化语言、Gumroad 回跳一键激活与礼物链接检测
applyLanguage();
(async () => {
  try {
    const params = new URLSearchParams(location.search);
    const autoKey = params.get("key");
    if (autoKey && autoKey !== "__license_key__") {
      const reqPack = params.get("pack");
      const targetPack = ["tipsy", "makeup", "anniv"].includes(reqPack) ? reqPack : "__choose__";
      const res = await verifyGumroadLicense(autoKey, targetPack);
      if (res.ok && res.choosePack) {
        openPackPickerModal();
      } else if (res.ok) {
        const merged = Array.from(new Set([...appState.unlockedPacks, ...res.packs]));
        appState.unlockedPacks = merged;
        safeSetItem("bb_unlocked_packs", JSON.stringify(merged));
        appState.activePack = res.packs[0];
        renderPackBars();
        renderCoverMeta();
        playTone("pop");
        fireConfetti();
        showToast(appState.lang === "en" ? "🎉 License activated! Pack unlocked!" : "🎉 激活成功！已为你解锁卡包！");
      } else {
        showToast(appState.lang === "en" ? "❌ License key verification failed" : "❌ 激活码核销失败，请检查链接");
      }
      params.delete("key");
      params.delete("pack");
      const cleanUrl = `${location.pathname}${params.toString() ? "?" + params.toString() : ""}`;
      history.replaceState(null, "", cleanUrl);
    } else if (safeGetItem("bb_unclaimed_single_credit", "") === "1") {
      openPackPickerModal();
    }

    const giftParam = params.get("gift");
    if (giftParam) {
      const decoded = decodeGiftPayload(giftParam);
      if (decoded) {
        if (decoded.lang === "en" || decoded.lang === "zh") {
          appState.lang = decoded.lang;
          applyLanguage();
        }
        openGiftLandingOverlay(decoded, false);
      }
    }
  } catch (_) {}
})();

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
