# 🍓 Tonight's Dinner Blind Box · 今晚吃啥盲盒

> **Stop saying "I don't know, you pick!" — Decide tonight's dinner & who pays in 3 seconds.**  
> **别再问“随便”了 · 3 秒开盒，顺便定谁买单、谁洗碗！**

- **English (Global Edition)**: https://vincent990291-design.github.io/couple-dinner-blindbox/?lang=en
- **简体中文版**: https://vincent990291-design.github.io/couple-dinner-blindbox/

---

## ✨ Core Features / 核心亮点

1. **3-Second Step-by-Step Mystery Draw / 3 秒分步拆盲盒**
   - Pick **Dining Mode** (Delivery / Dine Out / Cook Together) + **Craving** (Spicy / Fresh & Light / Comfort) + **Budget & Permanent Allergies** (`No Seafood / No Beef & Lamb / No Offal`).
   - Includes **54 curated Global/Western dishes** (EN) and **72 Chinese couple dishes** (ZH), plus custom dish addition, Favorites (2× draw weight), and Blacklist.
2. **1 Daily Veto Pass & Savage Roasts / 每人每天 1 次达咩反悔权**
   - Hate the pick? Burn your 1 daily veto card to re-draw. Try vetoing twice and get roasted (*"No more vetoes! Pick again and you're eating air!"*).
3. **3:4 HD Keepsake Share Cards / 一键生成 1080×1440 晒图结果卡**
   - Generates a high-res `1080×1440` PNG card with the dish, couple rule card, custom couple verdict, uploaded couple avatars stamped inside the red seal, and 1-tap IG / TikTok / Xiaohongshu caption copy.
4. **Date-Night Rule Packs & Custom Gift Box Mode / 情绪卡包与跨年定制礼**
   - **Theme Packs (`$3.99`)**: 🍷 *Tipsy Date*, 🥺 *Peace & Make-Up*, and 🥂 *Anniversary*.
   - **Custom Gift Box Links (`$7.99` VIP)**: Create a personalized NYE / Anniversary / Birthday blind box with your love note, partner's favorite dishes, and 6 redeemable love coupons — delivered via a zero-paywall `?gift=...` link with full-screen fireworks!

---

## 🛠️ Tech Stack & Local Build

- Zero-dependency static PWA (`template.html` + `styles.css` + `data.js` + `i18n_packs.js` + `app.js` + `sw.js`).
- Run `python3 build.py` to bundle all assets into a self-contained single-file `index.html`.
- Integrated with Gumroad Checkout & `/v2/licenses/verify` API.
