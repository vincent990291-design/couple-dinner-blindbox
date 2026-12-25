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

const AVATARS = ["🐻", "🐰", "🐱", "🦊", "🐶", "🐼", "🍓", "🌙"];

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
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
  localStorage.setItem("bb_veto_daily", JSON.stringify({ date: key, left: fresh }));
  return fresh;
}

function saveDailyVeto(left) {
  localStorage.setItem("bb_veto_daily", JSON.stringify({ date: todayDateKey(), left }));
}

const appState = {
  activeTab: "draw",
  step: "cover", // cover | q1 | q2 | box | result
  mode: "all",
  flavor: "all",
  eggFilter: "ALL",
  soundOn: true,
  isAnimating: false,
  playerA: localStorage.getItem("bb_name_a") || "我",
  playerB: localStorage.getItem("bb_name_b") || "对象",
  avatarA: localStorage.getItem("bb_avatar_a") || "🐻",
  avatarB: localStorage.getItem("bb_avatar_b") || "🐰",
  customDishes: loadJSON("bb_custom_dishes", []),
  customEggs: loadJSON("bb_custom_eggs", []),
  diary: loadJSON("bb_diary", []),
  vetoLeft: loadDailyVeto(),
  rejectedDishes: [],
  seenDishIds: new Set(),
  currentDish: null,
  currentEgg: null,
  lastCardDataUrl: ""
};

function allDishes() { return [...appState.customDishes, ...DISHES]; }
function allEggs() { return [...appState.customEggs, ...EGGS]; }

// Web Audio API 轻量合成音效
let audioCtx = null;
function playTone(type) {
  if (!appState.soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx) audioCtx = new AudioCtx();
    const now = audioCtx.currentTime;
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

function renderCoverMeta() {
  const pairText = `${appState.avatarA} ${appState.playerA} ♥ ${appState.avatarB} ${appState.playerB}`;
  document.getElementById("coverCoupleBadge").textContent = pairText;
  document.getElementById("sidebarCoupleCard").textContent = pairText;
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

function getFilteredPool() {
  return allDishes().filter((d) => {
    const modeOk = appState.mode === "all" || d.mode === appState.mode;
    const flavorOk = appState.flavor === "all" || d.flavor === appState.flavor;
    return modeOk && flavorOk;
  });
}

function renderBoxSummary() {
  const pool = getFilteredPool();
  document.getElementById("selectedSummary").textContent =
    `${MODE_LABELS[appState.mode]} · ${FLAVOR_LABELS[appState.flavor]} · ${pool.length} 道候选`;
}

function pickRandomDish() {
  const pool = getFilteredPool();
  let candidates = pool.filter((d) => !appState.seenDishIds.has(d.id));
  if (!candidates.length) {
    appState.seenDishIds.clear();
    candidates = pool.filter((d) => !appState.currentDish || d.id !== appState.currentDish.id);
    if (!candidates.length) candidates = pool;
  }
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  appState.seenDishIds.add(chosen.id);
  return chosen;
}

function pickRandomEgg() {
  const eggs = allEggs();
  return eggs[Math.floor(Math.random() * eggs.length)];
}

function saveDiaryEntry(dish, egg) {
  const now = new Date();
  const dateStr = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  appState.diary.unshift({
    id: Date.now(),
    dateStr,
    dish,
    egg,
    vetoes: [...appState.rejectedDishes]
  });
  appState.diary = appState.diary.slice(0, 30);
  localStorage.setItem("bb_diary", JSON.stringify(appState.diary));
}

function drawBlindBox() {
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
    saveDiaryEntry(appState.currentDish, appState.currentEgg);
    box.classList.remove("shaking", "opening");
    appState.isAnimating = false;
    setStep("result");
  }, 920);
}

function renderVetoCards() {
  document.getElementById("vetoNameA").textContent = `${appState.avatarA} ${appState.playerA} 的反悔卡`;
  document.getElementById("vetoNameB").textContent = `${appState.avatarB} ${appState.playerB} 的反悔卡`;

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

  document.getElementById("vetoHistoryText").textContent = appState.rejectedDishes.length
    ? `已达咩 ${appState.rejectedDishes.length} 道`
    : "一次锁定";
  document.getElementById("sidebarVetoPill").textContent =
    `今日反悔：${appState.playerA} ${appState.vetoLeft.A} / ${appState.playerB} ${appState.vetoLeft.B}`;
}

function renderResultView() {
  const d = appState.currentDish;
  const e = appState.currentEgg;
  if (!d || !e) return;

  document.getElementById("resModeTag").textContent = MODE_LABELS[d.mode];
  document.getElementById("resFlavorTag").textContent = FLAVOR_LABELS[d.flavor];
  document.getElementById("resDishTag").textContent = d.tag || "自定义菜品";
  document.getElementById("resEmoji").textContent = d.emoji;
  document.getElementById("resName").textContent = d.name;
  document.getElementById("resDesc").textContent = d.desc;
  document.getElementById("resEggBadge").textContent = e.badge;
  document.getElementById("resEggText").textContent = e.text;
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
    drawBlindBox();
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
  const list = allEggs().filter((e) => appState.eggFilter === "ALL" || e.rarity === appState.eggFilter);
  document.getElementById("eggListContainer").innerHTML = list.map((e) => `
    <div class="egg-item">
      <div class="egg-item-badge">${e.badge}</div>
      <div class="egg-item-text">${e.text}</div>
    </div>
  `).join("");
}

function renderDiaryTab() {
  const el = document.getElementById("diaryListContainer");
  if (!appState.diary.length) {
    el.innerHTML = `<div class="diary-empty">🍓 还没有干饭记录，快去「拆盒」开今晚第一盒吧！</div>`;
    return;
  }
  el.innerHTML = appState.diary.map((item, idx) => `
    <div class="diary-item">
      <div class="diary-top">
        <span>${item.dateStr}</span>
        <span>${item.egg.badge}</span>
      </div>
      <div class="diary-dish">${item.dish.emoji} ${item.dish.name}</div>
      <div class="diary-egg">彩蛋：${item.egg.text}</div>
      <button class="cta-secondary" style="width:100%;padding:8px;font-size:12px;" onclick="generateShareCardFromDiary(${idx})">
        📸 重出 3:4 晒图卡
      </button>
    </div>
  `).join("");
}

function renderProfileTab() {
  document.getElementById("inputNameA").value = appState.playerA;
  document.getElementById("inputNameB").value = appState.playerB;
  document.getElementById("avatarRowA").innerHTML = AVATARS.map((av) =>
    `<button class="avatar-btn ${appState.avatarA === av ? "active" : ""}" onclick="pickAvatar('A','${av}')">${av}</button>`
  ).join("");
  document.getElementById("avatarRowB").innerHTML = AVATARS.map((av) =>
    `<button class="avatar-btn ${appState.avatarB === av ? "active" : ""}" onclick="pickAvatar('B','${av}')">${av}</button>`
  ).join("");
  document.getElementById("soundToggleBtn").textContent = appState.soundOn ? "🔊 音效：已开启" : "🔇 音效：已静音";
}

function pickAvatar(who, av) {
  if (who === "A") {
    appState.avatarA = av;
    localStorage.setItem("bb_avatar_a", av);
  } else {
    appState.avatarB = av;
    localStorage.setItem("bb_avatar_b", av);
  }
  renderProfileTab();
  renderCoverMeta();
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

function generateShareCard(dishOverride = null, eggOverride = null, vetoesOverride = null) {
  const d = dishOverride || appState.currentDish;
  const e = eggOverride || appState.currentEgg;
  const vetoes = vetoesOverride || appState.rejectedDishes;
  if (!d || !e) return;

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
  ctx.fillText(`🍓 今晚吃啥呀 · ${dateStr}`, W / 2, 174);

  ctx.fillStyle = "#E85D88";
  ctx.font = "800 44px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText("今晚就吃这个！", W / 2, 238);

  const halo = ctx.createRadialGradient(W / 2, 354, 12, W / 2, 354, 98);
  halo.addColorStop(0, "#FFE0EC");
  halo.addColorStop(1, "#FFFDFE");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(W / 2, 354, 98, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "116px sans-serif";
  ctx.fillText(d.emoji, W / 2, 392);

  ctx.fillStyle = "#42212E";
  ctx.font = "800 56px -apple-system, 'PingFang SC', sans-serif";
  let nextY = wrapText(ctx, d.name, W / 2, 502, W - 220, 72);

  ctx.fillStyle = "#946D7C";
  ctx.font = "600 29px -apple-system, 'PingFang SC', sans-serif";
  nextY = wrapText(ctx, d.desc, W / 2, nextY + 12, W - 240, 42);

  ctx.fillStyle = "#FFE6EE";
  roundRect(ctx, W / 2 - 230, nextY + 12, 460, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#C9426E";
  ctx.font = "700 24px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText(`${MODE_LABELS[d.mode]}  ·  ${FLAVOR_LABELS[d.flavor]}`, W / 2, nextY + 46);

  const divY = 768;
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

  const eggGrad = ctx.createLinearGradient(112, 804, W - 112, 1068);
  eggGrad.addColorStop(0, "#FFF7E8");
  eggGrad.addColorStop(0.55, "#FFEAF2");
  eggGrad.addColorStop(1, "#FFF2DC");
  roundRect(ctx, 112, 804, W - 224, 264, 30);
  ctx.fillStyle = eggGrad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(216, 168, 108, 0.55)";
  ctx.stroke();

  roundRect(ctx, 146, 830, 250, 46, 23);
  ctx.fillStyle = "#E85D88";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 23px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(e.badge, 271, 861);

  ctx.fillStyle = "#42212E";
  ctx.font = "700 35px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "left";
  wrapText(ctx, e.text, 146, 932, W - 296, 52);

  ctx.textAlign = "left";
  ctx.fillStyle = "#946D7C";
  ctx.font = "600 25px -apple-system, 'PingFang SC', sans-serif";
  const vetoMsg = vetoes.length
    ? "达咩战绩：" + vetoes.map(r => `${r.who}嫌弃了「${r.dish}」`).join(" / ")
    : "一次开盒就心动 · 天作之合不反悔 ✨";
  wrapText(ctx, vetoMsg, 116, 1134, W - 450, 38);

  ctx.save();
  ctx.translate(826, 1152);
  ctx.rotate(-0.18);
  ctx.fillStyle = "rgba(255, 245, 247, 0.92)";
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = "#E04462";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = "#E04462";
  ctx.textAlign = "center";
  ctx.font = "800 23px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText(`${appState.playerA} ♥ ${appState.playerB}`, 0, -6);
  ctx.font = "700 20px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText("盖章锁死", 0, 30);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#C9426E";
  ctx.font = "700 25px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText("今晚谁买单？截图发小红书 / 评论区交作业 🎲", W / 2, 1316);

  appState.lastCardDataUrl = canvas.toDataURL("image/png");
  document.getElementById("sharePreviewImg").src = appState.lastCardDataUrl;
  document.getElementById("shareModal").classList.remove("hidden");
}

function generateShareCardFromDiary(idx) {
  const item = appState.diary[idx];
  if (!item) return;
  generateShareCard(item.dish, item.egg, item.vetoes);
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

document.getElementById("blindBox").addEventListener("click", drawBlindBox);
document.getElementById("drawBtn").addEventListener("click", drawBlindBox);
document.getElementById("redrawQuietBtn").addEventListener("click", () => {
  appState.rejectedDishes = [];
  setStep("q1");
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

document.getElementById("downloadCardBtn").addEventListener("click", () => {
  if (!appState.lastCardDataUrl) return;
  const a = document.createElement("a");
  a.href = appState.lastCardDataUrl;
  a.download = `今晚吃啥盲盒-${appState.currentDish?.name || "结果卡"}.png`;
  a.click();
  showToast("📸 高清 3:4 晒图卡已下载！");
});

document.getElementById("copyCaptionBtn").addEventListener("click", async () => {
  const d = appState.currentDish;
  const e = appState.currentEgg;
  const text = `今晚盲盒开出：【${d.name}】${d.emoji}\n彩蛋规则：${e.text}\n你们今晚抽到吃啥？把结果丢评论区比比谁更惨哈哈哈 #情侣日常 #今晚吃什么 #情侣盲盒`;
  try {
    await navigator.clipboard.writeText(text);
    showToast("📋 小红书配文已复制！");
  } catch (_) {
    showToast("请手动截图分享~");
  }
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
  localStorage.setItem("bb_custom_eggs", JSON.stringify(appState.customEggs));
  input.value = "";
  renderEggsTab();
  showToast("💗 已加入你们的专属彩蛋池！");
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
  localStorage.setItem("bb_name_a", a);
  localStorage.setItem("bb_name_b", b);
  renderCoverMeta();
  renderVetoCards();
  showToast(`💗 已更新：${appState.avatarA} ${a} ♥ ${appState.avatarB} ${b}`);
});

document.getElementById("addCustomDishBtn").addEventListener("click", () => {
  const nameInput = document.getElementById("customDishName");
  const name = nameInput.value.trim();
  if (!name) return;
  const mode = document.getElementById("customDishMode").value;
  const flavor = document.getElementById("customDishFlavor").value;
  appState.customDishes.unshift({
    id: Date.now(),
    name,
    desc: `${appState.playerA} & ${appState.playerB} 一起加进盲盒的心头好 💗`,
    mode,
    flavor,
    emoji: "🍲",
    tag: "自定义菜品"
  });
  localStorage.setItem("bb_custom_dishes", JSON.stringify(appState.customDishes));
  nameInput.value = "";
  renderCoverMeta();
  showToast(`🍲 「${name}」已加入盲盒池！`);
});

document.getElementById("soundToggleBtn").addEventListener("click", () => {
  appState.soundOn = !appState.soundOn;
  renderProfileTab();
  showToast(appState.soundOn ? "🔊 音效已开启" : "🔇 已静音");
});

document.getElementById("resetMealBtn").addEventListener("click", resetDailyVeto);

// 手机摇一摇触发拆盲盒
let lastShakeTime = 0;
window.addEventListener("devicemotion", (event) => {
  const acc = event.accelerationIncludingGravity;
  if (!acc) return;
  const total = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
  const now = Date.now();
  if (total > 32 && now - lastShakeTime > 1500 && appState.activeTab === "draw" && appState.step === "box") {
    lastShakeTime = now;
    drawBlindBox();
  }
});

// 注册离线 PWA Service Worker（仅 HTTPS/HTTP 下启用，不影响本地文件直接打开）
if (typeof location !== "undefined" && location.protocol.startsWith("http") && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

// 初始化时钟与封面
const nowInit = new Date();
document.getElementById("clockText").textContent =
  `${String(nowInit.getHours()).padStart(2, "0")}:${String(nowInit.getMinutes()).padStart(2, "0")}`;
renderCoverMeta();
rotateCoverTeasers();
renderVetoCards();

document.getElementById("coverCoupleBadge").addEventListener("click", () => switchTab("profile"));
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
