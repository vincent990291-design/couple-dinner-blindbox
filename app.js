const MODE_LABELS = {
  all: "全部方式",
  delivery: "🛵 外卖",
  dineout: "🥢 出去吃",
  cook: "🍳 自己做"
};

const FLAVOR_LABELS = {
  all: "随便口味",
  spicy: "🌶️ 想吃辣",
  light: "🥬 清淡",
  indulgent: "🍔 放纵餐"
};

const appState = {
  mode: "all",
  flavor: "all",
  soundOn: true,
  isAnimating: false,
  playerA: localStorage.getItem("bb_name_a") || "我",
  playerB: localStorage.getItem("bb_name_b") || "对象",
  vetoLeft: { A: 1, B: 1 },
  rejectedDishes: [],
  seenDishIds: new Set(),
  currentDish: null,
  currentEgg: null,
  lastCardDataUrl: ""
};

// Web Audio API 轻量合成音效（无需外部音频文件）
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

// 彩带粒子特效
function fireConfetti() {
  const canvas = document.getElementById("confettiCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ["#FF5C8A", "#FFB830", "#FF8FAB", "#5BB381", "#8E54E9"];
  const particles = Array.from({ length: 48 }, () => ({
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
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.38;
      p.rot += 8;
      p.life -= 1;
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

function getFilteredPool() {
  return DISHES.filter((d) => {
    const modeOk = appState.mode === "all" || d.mode === appState.mode;
    const flavorOk = appState.flavor === "all" || d.flavor === appState.flavor;
    return modeOk && flavorOk;
  });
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
  return EGGS[Math.floor(Math.random() * EGGS.length)];
}

function updatePoolCounter() {
  const count = getFilteredPool().length;
  document.getElementById("poolCount").textContent = `盲盒池 ${count} 道菜`;
}

function renderVetoCards() {
  document.getElementById("vetoNameA").textContent = `${appState.playerA} 的反悔卡`;
  document.getElementById("vetoNameB").textContent = `${appState.playerB} 的反悔卡`;

  ["A", "B"].forEach((key) => {
    const left = appState.vetoLeft[key];
    const btn = document.getElementById(`vetoBtn${key}`);
    const status = document.getElementById(`vetoStatus${key}`);
    const stamp = document.getElementById(`vetoStamp${key}`);
    if (left > 0) {
      btn.classList.remove("used");
      status.textContent = "剩余 1 次 · 点我换菜";
      stamp.classList.add("hidden");
    } else {
      btn.classList.add("used");
      status.textContent = "反悔额度已用完";
      stamp.classList.remove("hidden");
    }
  });

  const histEl = document.getElementById("vetoHistoryText");
  histEl.textContent = appState.rejectedDishes.length
    ? `已达咩 ${appState.rejectedDishes.length} 道`
    : "一次锁定";
}

function showResultView() {
  const d = appState.currentDish;
  const e = appState.currentEgg;
  if (!d || !e) return;

  document.getElementById("resModeTag").textContent = MODE_LABELS[d.mode];
  document.getElementById("resFlavorTag").textContent = FLAVOR_LABELS[d.flavor];
  document.getElementById("resDishTag").textContent = d.tag;
  document.getElementById("resEmoji").textContent = d.emoji;
  document.getElementById("resName").textContent = d.name;
  document.getElementById("resDesc").textContent = d.desc;
  document.getElementById("resEggBadge").textContent = e.badge;
  document.getElementById("resEggText").textContent = e.text;

  renderVetoCards();

  document.getElementById("boxStage").classList.add("hidden");
  document.getElementById("resultStage").classList.remove("hidden");
}

function drawBlindBox() {
  if (appState.isAnimating) return;
  appState.isAnimating = true;

  document.getElementById("resultStage").classList.add("hidden");
  document.getElementById("boxStage").classList.remove("hidden");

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
    box.classList.remove("shaking", "opening");
    appState.isAnimating = false;
    showResultView();
  }, 920);
}

function handleVeto(playerKey) {
  if (appState.isAnimating || !appState.currentDish) return;

  if (appState.vetoLeft[playerKey] > 0) {
    appState.vetoLeft[playerKey] = 0;
    const who = playerKey === "A" ? appState.playerA : appState.playerB;
    appState.rejectedDishes.push({ who, dish: appState.currentDish.name });
    showToast(`🙅 ${who} 使用了达咩反悔卡！正在重抽...`);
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

function resetMeal() {
  appState.vetoLeft = { A: 1, B: 1 };
  appState.rejectedDishes = [];
  appState.currentDish = null;
  appState.currentEgg = null;
  document.getElementById("resultStage").classList.add("hidden");
  document.getElementById("boxStage").classList.remove("hidden");
  renderVetoCards();
  showToast("🔄 已开启新一餐，两人各恢复 1 次反悔权！");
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

function generateShareCard() {
  const d = appState.currentDish;
  const e = appState.currentEgg;
  if (!d || !e) return;

  const W = 1080, H = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // 樱花粉杂志背景渐变
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#FFDCE9");
  grad.addColorStop(0.5, "#FFF4F7");
  grad.addColorStop(1, "#FFD9E7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 柔焦装饰光斑
  [
    { x: 180, y: 220, r: 190, c: "rgba(255, 140, 179, 0.22)" },
    { x: 920, y: 1220, r: 220, c: "rgba(255, 170, 200, 0.24)" }
  ].forEach((b) => {
    const rg = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.r);
    rg.addColorStop(0, b.c);
    rg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // 珍珠白主卡片（无生硬黑框）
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

  // 内层细线花边
  roundRect(ctx, 84, 104, W - 168, H - 208, 36);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(232, 93, 136, 0.16)";
  ctx.stroke();

  // 顶部香槟粉胶带
  ctx.save();
  ctx.translate(W / 2, 84);
  ctx.rotate(-0.025);
  roundRect(ctx, -150, -24, 300, 48, 12);
  ctx.fillStyle = "rgba(246, 200, 218, 0.78)";
  ctx.fill();
  ctx.restore();

  // 日期与标题
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
  ctx.fillStyle = "#8C6875";
  ctx.font = "700 26px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`🎲 今晚吃啥盲盒 · ${dateStr}`, W / 2, 174);

  ctx.fillStyle = "#E85D88";
  ctx.font = "800 44px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText("今晚就吃这个！", W / 2, 238);

  // Emoji 粉色光晕圆底
  const halo = ctx.createRadialGradient(W / 2, 354, 12, W / 2, 354, 98);
  halo.addColorStop(0, "#FFE0EC");
  halo.addColorStop(1, "#FFFDFE");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(W / 2, 354, 98, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "116px sans-serif";
  ctx.fillText(d.emoji, W / 2, 392);

  // 菜名
  ctx.fillStyle = "#3D222D";
  ctx.font = "800 56px -apple-system, 'PingFang SC', sans-serif";
  let nextY = wrapText(ctx, d.name, W / 2, 502, W - 220, 72);

  // 描述
  ctx.fillStyle = "#8C6875";
  ctx.font = "600 29px -apple-system, 'PingFang SC', sans-serif";
  nextY = wrapText(ctx, d.desc, W / 2, nextY + 12, W - 240, 42);

  // 柔和标签胶囊
  ctx.fillStyle = "#FFE6EE";
  roundRect(ctx, W / 2 - 220, nextY + 12, 440, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#C9426E";
  ctx.font = "700 25px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText(`${MODE_LABELS[d.mode]}  ·  ${FLAVOR_LABELS[d.flavor]}`, W / 2, nextY + 46);

  // 虚线分割 + 左右票券半圆缺口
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

  // 香槟粉金彩蛋签盒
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

  ctx.fillStyle = "#3D222D";
  ctx.font = "700 35px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "left";
  wrapText(ctx, e.text, 146, 932, W - 296, 52);

  // 反悔战绩
  ctx.textAlign = "left";
  ctx.fillStyle = "#8C6875";
  ctx.font = "600 25px -apple-system, 'PingFang SC', sans-serif";
  const vetoMsg = appState.rejectedDishes.length
    ? "达咩战绩：" + appState.rejectedDishes.map(r => `${r.who}嫌弃了「${r.dish}」`).join(" / ")
    : "一次开盒就心动 · 天作之合不反悔 ✨";
  wrapText(ctx, vetoMsg, 116, 1134, W - 450, 38);

  // 圆形双圈红印情侣戳章
  ctx.save();
  ctx.translate(826, 1152);
  ctx.rotate(-0.18);
  ctx.fillStyle = "rgba(255, 245, 247, 0.9)";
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
  ctx.font = "800 24px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText(`${appState.playerA} ♥ ${appState.playerB}`, 0, -6);
  ctx.font = "700 20px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText("盖章锁死", 0, 30);
  ctx.restore();

  // 底部裂变引导
  ctx.textAlign = "center";
  ctx.fillStyle = "#C9426E";
  ctx.font = "700 25px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText("今晚谁买单？截图发小红书 / 评论区交作业 🎲", W / 2, 1316);

  appState.lastCardDataUrl = canvas.toDataURL("image/png");
  document.getElementById("sharePreviewImg").src = appState.lastCardDataUrl;
  document.getElementById("shareModal").classList.remove("hidden");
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
document.getElementById("modeFilterRow").addEventListener("click", (ev) => {
  const btn = ev.target.closest(".chip");
  if (!btn) return;
  document.querySelectorAll("#modeFilterRow .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  appState.mode = btn.dataset.mode;
  updatePoolCounter();
});

document.getElementById("flavorFilterRow").addEventListener("click", (ev) => {
  const btn = ev.target.closest(".chip");
  if (!btn) return;
  document.querySelectorAll("#flavorFilterRow .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  appState.flavor = btn.dataset.flavor;
  updatePoolCounter();
});

document.getElementById("blindBox").addEventListener("click", drawBlindBox);
document.getElementById("drawBtn").addEventListener("click", drawBlindBox);
document.getElementById("redrawQuietBtn").addEventListener("click", resetMeal);
document.getElementById("resetMealBtn").addEventListener("click", resetMeal);

document.getElementById("vetoBtnA").addEventListener("click", () => handleVeto("A"));
document.getElementById("vetoBtnB").addEventListener("click", () => handleVeto("B"));

document.getElementById("closeRoastBtn").addEventListener("click", () => {
  document.getElementById("roastModal").classList.add("hidden");
});

document.getElementById("shareCardBtn").addEventListener("click", generateShareCard);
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
    showToast("📋 小红书配文已复制，去粘贴发笔记吧！");
  } catch (_) {
    showToast("复制失败，请手动截图分享~");
  }
});

document.getElementById("soundToggleBtn").addEventListener("click", (ev) => {
  appState.soundOn = !appState.soundOn;
  ev.currentTarget.textContent = appState.soundOn ? "🔊" : "🔇";
  showToast(appState.soundOn ? "🔊 音效已开启" : "🔇 已静音");
});

document.getElementById("editNamesBtn").addEventListener("click", () => {
  document.getElementById("inputNameA").value = appState.playerA;
  document.getElementById("inputNameB").value = appState.playerB;
  document.getElementById("namesModal").classList.remove("hidden");
});

document.getElementById("cancelNamesBtn").addEventListener("click", () => {
  document.getElementById("namesModal").classList.add("hidden");
});

document.getElementById("saveNamesBtn").addEventListener("click", () => {
  const a = document.getElementById("inputNameA").value.trim() || "我";
  const b = document.getElementById("inputNameB").value.trim() || "对象";
  appState.playerA = a;
  appState.playerB = b;
  localStorage.setItem("bb_name_a", a);
  localStorage.setItem("bb_name_b", b);
  renderVetoCards();
  document.getElementById("namesModal").classList.add("hidden");
  showToast(`✅ 昵称已更新：${a} ♥ ${b}`);
});

// 手机摇一摇触发拆盲盒
let lastShakeTime = 0;
window.addEventListener("devicemotion", (event) => {
  const acc = event.accelerationIncludingGravity;
  if (!acc) return;
  const total = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
  const now = Date.now();
  if (total > 32 && now - lastShakeTime > 1500) {
    lastShakeTime = now;
    if (!document.getElementById("boxStage").classList.contains("hidden")) {
      drawBlindBox();
    }
  }
});

updatePoolCounter();
renderVetoCards();
