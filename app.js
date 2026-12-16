(function () {
  "use strict";

  const FAV_BASE = "gutapp-favoriten";
  const USER_KEY = "gutapp-user";
  const GOOGLE_CLIENT_ID = "";

  const state = {
    page: "home",
    view: "all",
    category: "Alle",
    query: "",
  };

  const grid = document.getElementById("grid");
  const empty = document.getElementById("empty");
  const search = document.getElementById("search");
  const searchClear = document.getElementById("search-clear");
  const pageRecipe = document.getElementById("page-recipe");
  const recipeHeroBg = document.getElementById("recipe-hero-bg");
  const recipeTitle = document.getElementById("recipe-title");
  const recipeDesc = document.getElementById("recipe-desc");
  const recipeMeta = document.getElementById("recipe-meta");
  const recipeTags = document.getElementById("recipe-tags");
  const recipeIngredientsEl = document.getElementById("recipe-ingredients");
  const recipeStepsEl = document.getElementById("recipe-steps");
  const recipeTipsCard = document.getElementById("recipe-tips-card");
  const recipeTipsEl = document.getElementById("recipe-tips");
  const recipeStoryCard = document.getElementById("recipe-story-card");
  const recipeStoryEl = document.getElementById("recipe-story");
  const ingCopy = document.getElementById("ing-copy");
  const servCount = document.getElementById("serv-count");
  const servMinus = document.getElementById("serv-minus");
  const servPlus = document.getElementById("serv-plus");
  const recipeBack = document.getElementById("recipe-back");
  const navLinks = document.querySelectorAll(".nav-link");
  const pageHome = document.getElementById("page-home");
  const pageRecipes = document.getElementById("page-recipes");
  const pageNutrition = document.getElementById("page-nutrition");
  const nutritionList = document.getElementById("nutrition-list");
  const greeting = document.getElementById("greeting");
  const homeStats = document.getElementById("home-stats");
  const homeTiles = document.getElementById("home-tiles");
  const pageFavoriten = document.getElementById("page-favoriten");
  const favPageTiles = document.getElementById("fav-page-tiles");
  const favEmpty = document.getElementById("fav-empty");
  const pageLaufend = document.getElementById("page-laufend");
  const laufendTiles = document.getElementById("laufend-tiles");
  const laufendEmpty = document.getElementById("laufend-empty");
  const laufendClear = document.getElementById("laufend-clear");
  const continueWrap = document.getElementById("continue-wrap");
  const continueTiles = document.getElementById("continue-tiles");
  const continueHead = document.querySelector(".continue-head");
  const tabHome = document.getElementById("tab-home");
  const tabRecipes = document.getElementById("tab-recipes");
  const tabNutrition = document.getElementById("tab-nutrition");
  const bottomTabs = [tabHome, tabRecipes, tabNutrition];
  const bottomIndicator = document.getElementById("bottom-indicator");
  const sortSelect = document.getElementById("sort");
  const authArea = document.getElementById("auth-area");
  const drawer = document.getElementById("drawer");
  const drawerBackdrop = document.getElementById("drawer-backdrop");
  const drawerContent = document.getElementById("drawer-content");
  const drawerClose = document.getElementById("drawer-close");
  const toast = document.getElementById("toast");
  let toastTimer = null;

  function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2800);
  }

  function favKey() {
    return user && user.email ? `${FAV_BASE}:${user.email}` : FAV_BASE;
  }

  function loadFavorites() {
    const key = favKey();
    let stored = localStorage.getItem(key);
    if (stored === null && key !== FAV_BASE) {
      stored = localStorage.getItem(FAV_BASE);
      if (stored !== null && stored !== "[]") localStorage.setItem(key, stored);
    }
    try {
      return new Set(JSON.parse(stored || "[]"));
    } catch {
      return new Set();
    }
  }

  function saveFavorites(favorites) {
    localStorage.setItem(favKey(), JSON.stringify([...favorites]));
  }

  // ---- Recettes en cours de lecture (Weiterlesen) ----
  const READ_BASE = "gutapp-laufend";

  function readingKey() {
    return user && user.email ? `${READ_BASE}:${user.email}` : READ_BASE;
  }

  function loadReading() {
    try {
      const stored = JSON.parse(localStorage.getItem(readingKey()) || "[]");
      return Array.isArray(stored) ? stored.filter((e) => e && e.id && typeof e.progress === "number") : [];
    } catch {
      return [];
    }
  }

  function saveReading() {
    localStorage.setItem(readingKey(), JSON.stringify(reading));
  }

  let reading = loadReading();
  let currentProgress = 0;
  let readingSaveTimer = null;

  function commitReadingProgress() {
    if (!recipeCurrent) return;
    const p = currentProgress;
    if (p < 0.04) return;
    const now = Date.now();
    const existing = reading.find((e) => e.id === recipeCurrent.id);
    if (existing) {
      existing.progress = p;
      existing.ts = now;
    } else {
      reading.push({ id: recipeCurrent.id, progress: p, ts: now });
    }
    reading.sort((a, b) => b.ts - a.ts);
    if (reading.length > 12) reading = reading.slice(0, 12);
    saveReading();
  }

  window.addEventListener("scroll", () => {
    if (state.page !== "recipe" || !recipeCurrent) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    currentProgress = max > 40 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
    clearTimeout(readingSaveTimer);
    readingSaveTimer = setTimeout(commitReadingProgress, 800);
  }, { passive: true });

  window.addEventListener("pagehide", () => {
    clearTimeout(readingSaveTimer);
    commitReadingProgress();
  });

  function readTileHTML(entry) {
    const recipe = RECIPES.find((r) => r.id === entry.id);
    if (!recipe) return "";
    const pct = Math.round(Math.min(1, Math.max(0, entry.progress)) * 100);
    return `
      <div class="home-tile read-tile" data-id="${recipe.id}">
        <img src="${recipe.image}" alt="${recipe.title}" loading="lazy"
          onerror="this.style.display='none'" />
        <span>${recipe.title}</span>
        <span class="read-progress"><span style="width: ${pct}%"></span></span>
      </div>`;
  }

  function readCardHTML(entry) {
    const recipe = RECIPES.find((r) => r.id === entry.id);
    if (!recipe) return "";
    const pct = Math.round(Math.min(1, Math.max(0, entry.progress)) * 100);
    return `
      <article class="card read-card" data-id="${recipe.id}">
        ${cardHTML(recipe)}
        <span class="read-progress"><span style="width: ${pct}%"></span></span>
        <button class="read-remove" data-remove="${recipe.id}" type="button" aria-label="Aus der Liste entfernen">×</button>
      </article>`;
  }

  function wireReadRemove(container) {
    container.querySelectorAll(".read-remove").forEach((btn) => {
      btn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        reading = reading.filter((e) => e.id !== btn.dataset.remove);
        saveReading();
        renderContinueSection();
        if (state.page === "laufend") renderLaufendPage();
      }, true);
    });
  }

  let carouselIndex = 0;
  let carouselDragged = false;

  function applyCarousel() {
    const track = continueTiles.querySelector(".carousel-track");
    if (track) track.style.transform = `translateX(-${carouselIndex * 100}%)`;
  }

  function renderContinueSection() {
    if (!continueWrap) return;
    continueWrap.hidden = reading.length === 0;
    continueTiles.innerHTML = `<div class="carousel-track">${reading.slice(0, 6).map(readTileHTML).join("")}</div>`;
    carouselIndex = 0;
    continueTiles.querySelectorAll(".home-tile").forEach((tile) => {
      tile.addEventListener("click", () => {
        if (carouselDragged) {
          carouselDragged = false;
          return;
        }
        goRecipe(tile.dataset.id);
      });
    });
  }

  function renderLaufendPage() {
    const list = reading
      .map((entry) => RECIPES.find((r) => r.id === entry.id))
      .filter(Boolean);
    laufendEmpty.hidden = list.length > 0;
    laufendTiles.hidden = list.length === 0;
    laufendClear.hidden = list.length === 0;
    laufendTiles.innerHTML = list
      .map((recipe) => readCardHTML(reading.find((e) => e.id === recipe.id)))
      .join("");
    laufendTiles.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("click", () => goRecipe(card.dataset.id));
    });
    wireReadRemove(laufendTiles);
  }

  // ---- Historique de lecture -> recommandations adaptees ----
  const SEEN_BASE = "gutapp-vus";

  function seenKey() {
    return user && user.email ? `${SEEN_BASE}:${user.email}` : SEEN_BASE;
  }

  function loadSeen() {
    try {
      const s = JSON.parse(localStorage.getItem(seenKey()) || "{}");
      if (!s || typeof s !== "object") return { cats: {}, tags: {}, ids: {} };
      return { cats: s.cats || {}, tags: s.tags || {}, ids: s.ids || {} };
    } catch {
      return { cats: {}, tags: {}, ids: {} };
    }
  }

  function saveSeen() {
    localStorage.setItem(seenKey(), JSON.stringify(seen));
  }

  let seen = loadSeen();

  function trackRecipeView(recipe) {
    if (!recipe) return;
    seen.cats[recipe.category] = (seen.cats[recipe.category] || 0) + 1;
    recipe.tags.forEach((t) => {
      seen.tags[t] = (seen.tags[t] || 0) + 1;
    });
    seen.ids[recipe.id] = Date.now();
    seen.ids = Object.fromEntries(
      Object.entries(seen.ids).sort((a, b) => b[1] - a[1]).slice(0, 60)
    );
    saveSeen();
  }

  function recommendedRecipes(count) {
    const hasHistory =
      Object.values(seen.cats).some((v) => v > 0) ||
      Object.values(seen.tags).some((v) => v > 0) ||
      favorites.size > 0 ||
      reading.length > 0;
    if (!hasHistory) return RECIPES.slice(0, count);
    const weights = new Map();
    const bump = (key, w) => weights.set(key, (weights.get(key) || 0) + w);
    Object.entries(seen.tags).forEach(([t, n]) => bump(`tag:${t}`, Math.min(n, 12) * 3));
    Object.entries(seen.cats).forEach(([c, n]) => bump(`cat:${c}`, Math.min(n, 12) * 2));
    favorites.forEach((id) => {
      const r = RECIPES.find((x) => x.id === id);
      if (r) {
        bump(`cat:${r.category}`, 2);
        r.tags.forEach((t) => bump(`tag:${t}`, 2));
      }
    });
    reading.forEach((e) => {
      const r = RECIPES.find((x) => x.id === e.id);
      if (r) {
        bump(`cat:${r.category}`, 1);
        r.tags.forEach((t) => bump(`tag:${t}`, 1));
      }
    });
    const scored = RECIPES.map((r, i) => {
      let s = 0;
      r.tags.forEach((t) => {
        s += weights.get(`tag:${t}`) || 0;
      });
      s += weights.get(`cat:${r.category}`) || 0;
      if (favorites.has(r.id)) s -= 5;
      if (reading.some((e) => e.id === r.id)) s -= 3;
      return { r, s, i };
    });
    scored.sort((a, b) => b.s - a.s || a.i - b.i);
    return scored.slice(0, count).map((x) => x.r);
  }

  const ACCT_KEY = "gutapp-accounts";

  function loadUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
      return null;
    }
  }

  function saveUser(u) {
    if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
    else localStorage.removeItem(USER_KEY);
  }

  function getAccounts() {
    try {
      return JSON.parse(localStorage.getItem(ACCT_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveAccounts(accounts) {
    localStorage.setItem(ACCT_KEY, JSON.stringify(accounts));
  }

  let user = loadUser();
  let favorites = loadFavorites();

  async function hashPassword(text) {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function avatarColor(seed) {
    let sum = 0;
    for (const ch of seed) sum = (sum * 31 + ch.charCodeAt(0)) % 360;
    return `hsl(${sum}, 55%, 42%)`;
  }

  function avatarHTML(u, size) {
    if (u.photo) {
      return `<img class="auth-avatar" style="width:${size}px;height:${size}px" src="${u.photo}" alt="">`;
    }
    const initial = (u.name || "G")[0].toUpperCase();
    return `<span class="auth-avatar auth-initial" style="width:${size}px;height:${size}px;background:${avatarColor(u.email || u.name || "g")}">${initial}</span>`;
  }

  function renderAuth() {
    if (user) {
      authArea.innerHTML = `<button class="auth-icon-btn" id="auth-open" aria-label="Profil">${avatarHTML(user, 36)}</button>`;
    } else {
      authArea.innerHTML = `<button class="auth-icon-btn" id="auth-open" aria-label="Anmelden">
        <svg viewBox="0 0 24 24" fill="none" stroke="#a89f92" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>
      </button>`;
    }
    document.getElementById("auth-open").addEventListener("click", () => {
      if (user) renderProfileDrawer();
      else renderLoginDrawer();
    });
  }

  function openDrawer(html) {
    drawerContent.innerHTML = html;
    drawer.classList.add("open");
    drawerBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    drawer.classList.remove("open");
    drawerBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  function showAuthError(message) {
    const el = document.getElementById("auth-error");
    if (el) {
      el.textContent = message;
      el.hidden = false;
    }
  }

  /* Champ mot de passe avec œil afficher/masquer */
  const EYE_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

  function passFieldHTML(id, placeholder, autocomplete) {
    return `
      <div class="pass-wrap">
        <input id="${id}" type="password" placeholder="${placeholder}" autocomplete="${autocomplete}" required />
        <button type="button" class="pass-eye" data-for="${id}" aria-label="Passwort anzeigen" title="Passwort anzeigen">${EYE_SVG}</button>
      </div>`;
  }

  function attachPassEyes() {
    document.querySelectorAll(".pass-eye").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById(btn.dataset.for);
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.classList.toggle("on", show);
        btn.setAttribute("aria-label", show ? "Passwort verbergen" : "Passwort anzeigen");
      });
    });
  }

  function googleButtonHTML() {
    return GOOGLE_CLIENT_ID ? `<p class="auth-switch">oder</p><div class="login-google" id="google-slot"></div>` : "";
  }

  function mountGoogleButton() {
    if (!GOOGLE_CLIENT_ID) return;
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (resp) => {
          const payload = JSON.parse(
            atob(resp.credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
          );
          setUser({ email: payload.email, name: payload.name || payload.email, photo: payload.picture, provider: "google" });
        },
      });
      window.google.accounts.id.renderButton(document.getElementById("google-slot"), {
        theme: "outline",
        size: "large",
        text: "signin_with",
        shape: "pill",
        locale: "de",
      });
    };
    document.head.appendChild(s);
  }

  function renderLoginDrawer(notice) {
    openDrawer(`
      <h2 class="drawer-title">Anmelden</h2>
      ${notice ? `<p class="login-notice">${notice}</p>` : `<p class="login-hint">Mit E-Mail und Passwort anmelden.</p>`}
      <form id="form-login" class="login-form">
        <input id="login-email" type="email" placeholder="E-Mail" autocomplete="email" required />
        ${passFieldHTML("login-pass", "Passwort", "current-password")}
        <button type="submit" class="login-submit">Anmelden</button>
      </form>
      <p class="auth-error" id="auth-error" hidden></p>
      <p class="auth-switch">Passwort <a href="#" id="to-forgot">vergessen?</a></p>
      <p class="auth-switch">Noch kein Konto? <a href="#" id="to-register">Konto erstellen</a></p>
      ${googleButtonHTML()}
    `);
    attachPassEyes();
    document.getElementById("to-register").addEventListener("click", (e) => {
      e.preventDefault();
      renderRegisterDrawer();
    });
    document.getElementById("to-forgot").addEventListener("click", (e) => {
      e.preventDefault();
      renderForgotDrawer();
    });
    document.getElementById("form-login").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email").value.trim().toLowerCase();
      const pass = document.getElementById("login-pass").value;
      const account = getAccounts()[email];
      if (!account || (await hashPassword(pass)) !== account.passHash) {
        showAuthError("E-Mail oder Passwort falsch.");
        return;
      }
      setUser({ email, name: account.name, photo: account.photo || null, provider: "konto" });
    });
    mountGoogleButton();
  }

  function renderRegisterDrawer() {
    openDrawer(`
      <h2 class="drawer-title">Konto erstellen</h2>
      <p class="login-hint">Kostenloses Konto mit E-Mail und Passwort.</p>
      <form id="form-register" class="login-form">
        <input id="reg-name" type="text" placeholder="Dein Name" maxlength="40" required />
        <input id="reg-email" type="email" placeholder="E-Mail" autocomplete="email" required />
        ${passFieldHTML("reg-pass", "Passwort (min. 4 Zeichen)", "new-password")}
        <button type="submit" class="login-submit">Konto erstellen</button>
      </form>
      <p class="auth-error" id="auth-error" hidden></p>
      <p class="auth-switch">Schon ein Konto? <a href="#" id="to-login">Anmelden</a></p>
    `);
    attachPassEyes();
    document.getElementById("to-login").addEventListener("click", (e) => {
      e.preventDefault();
      renderLoginDrawer();
    });
    document.getElementById("form-register").addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("reg-name").value.trim() || "Gast";
      const email = document.getElementById("reg-email").value.trim().toLowerCase();
      const pass = document.getElementById("reg-pass").value;
      const accounts = getAccounts();
      if (accounts[email]) {
        showAuthError("F\u00fcr diese E-Mail gibt es schon ein Konto.");
        return;
      }
      accounts[email] = { name, passHash: await hashPassword(pass), photo: null };
      saveAccounts(accounts);
      setUser({ email, name, photo: null, provider: "konto" });
    });
  }

  function renderForgotDrawer() {
    openDrawer(`
      <h2 class="drawer-title">Passwort zurücksetzen</h2>
      <p class="login-hint">Gib deine E-Mail an und lege ein neues Passwort fest.</p>
      <form id="form-forgot" class="login-form">
        <input id="forgot-email" type="email" placeholder="E-Mail" autocomplete="email" required />
        ${passFieldHTML("forgot-pass", "Neues Passwort (min. 4 Zeichen)", "new-password")}
        <button type="submit" class="login-submit">Passwort neu setzen</button>
      </form>
      <p class="auth-error" id="auth-error" hidden></p>
      <p class="auth-switch">Zurück? <a href="#" id="to-login">Anmelden</a></p>
    `);
    attachPassEyes();
    document.getElementById("to-login").addEventListener("click", (e) => {
      e.preventDefault();
      renderLoginDrawer();
    });
    document.getElementById("form-forgot").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("forgot-email").value.trim().toLowerCase();
      const pass = document.getElementById("forgot-pass").value;
      const accounts = getAccounts();
      if (!accounts[email]) {
        showAuthError("Kein Konto mit dieser E-Mail gefunden.");
        return;
      }
      accounts[email].passHash = await hashPassword(pass);
      saveAccounts(accounts);
      renderLoginDrawer("Passwort aktualisiert! Melde dich jetzt mit dem neuen Passwort an.");
    });
  }

  function renderProfileDrawer() {
    let pendingPhoto = null;
    openDrawer(`
      <h2 class="drawer-title">Dein Profil</h2>
      <div class="profile-head" id="profile-head">${avatarHTML(user, 72)}</div>
      <p class="profile-email">${user.email || "Lokales Profil"}</p>
      <form id="form-profile" class="login-form">
        <label class="photo-label">
          <input id="prof-photo" type="file" accept="image/*" hidden />
          <span class="photo-btn">Foto \u00e4ndern</span>
        </label>
        <input id="prof-name" type="text" value="${user.name}" maxlength="40" required />
        <button type="submit" class="login-submit">Speichern</button>
      </form>
      <button id="drawer-logout" class="logout-full">Abmelden</button>
    `);
    document.getElementById("prof-photo").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, 128 / Math.max(img.width, img.height));
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          pendingPhoto = canvas.toDataURL("image/jpeg", 0.85);
          document.getElementById("profile-head").innerHTML = `<img class="auth-avatar" style="width:72px;height:72px" src="${pendingPhoto}" alt="">`;
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
    document.getElementById("form-profile").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("prof-name").value.trim() || user.name;
      const photo = pendingPhoto !== null ? pendingPhoto : user.photo;
      if (user.email) {
        const accounts = getAccounts();
        if (accounts[user.email]) {
          accounts[user.email].name = name;
          accounts[user.email].photo = photo;
          saveAccounts(accounts);
        }
      }
      setUser({ email: user.email, name, photo, provider: user.provider });
    });
    document.getElementById("drawer-logout").addEventListener("click", () => {
      user = null;
      saveUser(null);
      favorites = loadFavorites();
      reading = loadReading();
      seen = loadSeen();
      renderAuth();
      closeDrawer();
      render();
    });
  }

  function setUser(u) {
    user = u;
    saveUser(u);
    favorites = loadFavorites();
    reading = loadReading();
    seen = loadSeen();
    closeDrawer();
    renderAuth();
    render();
  }

  function visibleRecipes() {
    return RECIPES.filter((recipe) => {
      if (state.view === "deutsch" && !recipe.tags.includes("Deutsch")) return false;
      if (state.view === "franzoesisch" && !recipe.tags.includes("Frankreich")) return false;
      if (state.view === "englisch" && !recipe.tags.includes("England")) return false;
      if (state.view === "italienisch" && !recipe.tags.includes("Italienisch")) return false;
      if (state.view === "afrikanisch" && !recipe.tags.includes("Afrika")) return false;
      if (state.view === "gutapp" && !recipe.tags.includes("Gut App")) return false;
      if (state.view === "spanisch" && !recipe.tags.includes("Spanisch")) return false;
      if (state.view === "portugiesisch" && !recipe.tags.includes("Portugal")) return false;
      if (state.view === "international" && !recipe.tags.includes("International")) return false;
      if (state.view === "kanadisch" && !recipe.tags.includes("Kanada")) return false;
      if (state.view === "mexikanisch" && !recipe.tags.includes("Mexiko")) return false;
      if (state.view === "schwedisch" && !recipe.tags.includes("Schweden")) return false;
      if (state.view === "brasilianisch" && !recipe.tags.includes("Brasilien")) return false;
      if (state.view === "usa" && !recipe.tags.includes("USA")) return false;
      if (state.view === "niederlaendisch" && !recipe.tags.includes("Niederlande")) return false;
      if (state.view === "norwegisch" && !recipe.tags.includes("Norwegen")) return false;
      if (state.view === "finnisch" && !recipe.tags.includes("Finnland")) return false;
      if (state.view === "japan" && !recipe.tags.includes("Japan")) return false;
      if (state.view === "indien" && !recipe.tags.includes("Indien")) return false;
      if (state.view === "indonesien" && !recipe.tags.includes("Indonesien")) return false;
      if (state.view === "singapur" && !recipe.tags.includes("Singapur")) return false;
      if (state.view === "taiwan" && !recipe.tags.includes("Taiwan")) return false;
      if (state.view === "vietnam" && !recipe.tags.includes("Vietnam")) return false;
      if (state.view === "suedkorea" && !recipe.tags.includes("Südkorea")) return false;
      if (state.view === "thailand" && !recipe.tags.includes("Thailand")) return false;
      if (state.view === "china" && !recipe.tags.includes("China")) return false;
      if (state.view === "griechenland" && !recipe.tags.includes("Griechenland")) return false;
      if (state.view === "russland" && !recipe.tags.includes("Russland")) return false;
      if (state.view === "tuerkei" && !recipe.tags.includes("Türkei")) return false;
      if (state.view === "georgien" && !recipe.tags.includes("Georgien")) return false;
      if (state.view === "peru" && !recipe.tags.includes("Peru")) return false;
      if (state.view === "marokko" && !recipe.tags.includes("Marokko")) return false;
      if (state.view === "aegypten" && !recipe.tags.includes("Ägypten")) return false;
      if (state.view === "aethiopien" && !recipe.tags.includes("Äthiopien")) return false;
      if (state.view === "senegal" && !recipe.tags.includes("Senegal")) return false;
      if (state.view === "kamerun" && !recipe.tags.includes("Kamerun")) return false;
      if (state.view === "algerien" && !recipe.tags.includes("Algerien")) return false;
      if (state.view === "madagaskar" && !recipe.tags.includes("Madagaskar")) return false;
      if (state.view === "ghana" && !recipe.tags.includes("Ghana")) return false;
      if (state.view === "nigeria" && !recipe.tags.includes("Nigeria")) return false;
      if (state.view === "libanon" && !recipe.tags.includes("Libanon")) return false;
      if (state.view === "tunesien" && !recipe.tags.includes("Tunesien")) return false;
      if (state.view === "nahost" && !recipe.tags.includes("Nahost")) return false;
      if (state.view === "ausstehend" && !recipe.tags.includes("Ausstehend")) return false;
      if (state.view === "sport" && !recipe.tags.includes("Sport")) return false;
      if (state.view === "familie" && !recipe.tags.includes("Familie")) return false;
      if (state.view === "studenten" && !recipe.tags.includes("Studenten")) return false;
      if (state.view === "veggie" && !recipe.tags.includes("Veggie")) return false;
      if (state.view === "schnell15" && !recipe.tags.includes("15 Minuten")) return false;
      if (state.view === "fruehstueck" && !recipe.tags.includes("Frühstück")) return false;
      if (state.view === "backwerk" && !recipe.tags.includes("Backwerk")) return false;
      if (state.view === "grillen" && !recipe.tags.includes("Grillen")) return false;
      if (state.view === "suppen" && !recipe.tags.includes("Suppen")) return false;
      if (state.view === "salate" && !recipe.tags.includes("Salate")) return false;
      if (state.view === "aufstriche" && !recipe.tags.includes("Aufstriche")) return false;
      if (state.view === "partysnacks" && !recipe.tags.includes("Party-Snacks")) return false;
      if (state.view === "getraenke" && !recipe.tags.includes("Getränke")) return false;
      if (state.view === "deutschklassiker" && !recipe.tags.includes("Deutsch Klassiker")) return false;
      if (state.view === "fruehling" && !recipe.tags.includes("Frühling")) return false;
      if (state.category !== "Alle" && recipe.category !== state.category) return false;
      if (state.query) {
        const haystack = [recipe.title, recipe.description, recipe.category, ...recipe.ingredients, ...recipe.tags]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(state.query)) return false;
      }
      return true;
    });
  }

  function syncNavLinks() {
    navLinks.forEach((link) => {
      if (link.dataset.category) {
        link.classList.toggle("active", state.view === "all" && link.dataset.category === state.category);
      } else if (link.dataset.view === "all") {
        link.classList.toggle("active", state.view === "all" && state.category === "Alle");
      } else if (link.dataset.view === "deutsch") {
        link.classList.toggle("active", state.view === "deutsch");
      } else if (link.dataset.view === "franzoesisch") {
        link.classList.toggle("active", state.view === "franzoesisch");
      } else if (link.dataset.view === "englisch") {
        link.classList.toggle("active", state.view === "englisch");
      } else if (link.dataset.view === "italienisch") {
        link.classList.toggle("active", state.view === "italienisch");
      } else if (link.dataset.view === "afrikanisch") {
        link.classList.toggle("active", state.view === "afrikanisch");
      } else if (link.dataset.view === "gutapp") {
        link.classList.toggle("active", state.view === "gutapp");
      } else if (link.dataset.view === "spanisch") {
        link.classList.toggle("active", state.view === "spanisch");
      } else if (link.dataset.view === "portugiesisch") {
        link.classList.toggle("active", state.view === "portugiesisch");
      } else if (link.dataset.view === "international") {
        link.classList.toggle("active", state.view === "international");
      } else if (link.dataset.view === "kanadisch") {
        link.classList.toggle("active", state.view === "kanadisch");
      } else if (link.dataset.view === "mexikanisch") {
        link.classList.toggle("active", state.view === "mexikanisch");
      } else if (link.dataset.view === "schwedisch") {
        link.classList.toggle("active", state.view === "schwedisch");
      } else if (link.dataset.view === "brasilianisch") {
        link.classList.toggle("active", state.view === "brasilianisch");
      } else if (link.dataset.view === "usa") {
        link.classList.toggle("active", state.view === "usa");
      } else if (link.dataset.view === "niederlaendisch") {
        link.classList.toggle("active", state.view === "niederlaendisch");
      } else if (link.dataset.view === "norwegisch") {
        link.classList.toggle("active", state.view === "norwegisch");
      } else if (link.dataset.view === "finnisch") {
        link.classList.toggle("active", state.view === "finnisch");
      } else if (link.dataset.view === "japan") {
        link.classList.toggle("active", state.view === "japan");
      } else if (link.dataset.view === "indien") {
        link.classList.toggle("active", state.view === "indien");
      } else if (link.dataset.view === "indonesien") {
        link.classList.toggle("active", state.view === "indonesien");
      } else if (link.dataset.view === "singapur") {
        link.classList.toggle("active", state.view === "singapur");
      } else if (link.dataset.view === "taiwan") {
        link.classList.toggle("active", state.view === "taiwan");
      } else if (link.dataset.view === "vietnam") {
        link.classList.toggle("active", state.view === "vietnam");
      } else if (link.dataset.view === "suedkorea") {
        link.classList.toggle("active", state.view === "suedkorea");
      } else if (link.dataset.view === "thailand") {
        link.classList.toggle("active", state.view === "thailand");
      } else if (link.dataset.view === "china") {
        link.classList.toggle("active", state.view === "china");
      } else if (link.dataset.view === "griechenland") {
        link.classList.toggle("active", state.view === "griechenland");
      } else if (link.dataset.view === "russland") {
        link.classList.toggle("active", state.view === "russland");
      } else if (link.dataset.view === "tuerkei") {
        link.classList.toggle("active", state.view === "tuerkei");
      } else if (link.dataset.view === "georgien") {
        link.classList.toggle("active", state.view === "georgien");
      } else if (link.dataset.view === "peru") {
        link.classList.toggle("active", state.view === "peru");
      } else if (link.dataset.view === "marokko") {
        link.classList.toggle("active", state.view === "marokko");
      } else if (link.dataset.view === "aegypten") {
        link.classList.toggle("active", state.view === "aegypten");
      } else if (link.dataset.view === "aethiopien") {
        link.classList.toggle("active", state.view === "aethiopien");
      } else if (link.dataset.view === "senegal") {
        link.classList.toggle("active", state.view === "senegal");
      } else if (link.dataset.view === "kamerun") {
        link.classList.toggle("active", state.view === "kamerun");
      } else if (link.dataset.view === "algerien") {
        link.classList.toggle("active", state.view === "algerien");
      } else if (link.dataset.view === "madagaskar") {
        link.classList.toggle("active", state.view === "madagaskar");
      } else if (link.dataset.view === "ghana") {
        link.classList.toggle("active", state.view === "ghana");
      } else if (link.dataset.view === "nigeria") {
        link.classList.toggle("active", state.view === "nigeria");
      } else if (link.dataset.view === "libanon") {
        link.classList.toggle("active", state.view === "libanon");
      } else if (link.dataset.view === "tunesien") {
        link.classList.toggle("active", state.view === "tunesien");
      } else if (link.dataset.view === "nahost") {
        link.classList.toggle("active", state.view === "nahost");
      } else if (link.dataset.view === "ausstehend") {
        link.classList.toggle("active", state.view === "ausstehend");
      } else if (link.dataset.view === "sport") {
        link.classList.toggle("active", state.view === "sport");
      } else if (link.dataset.view === "familie") {
        link.classList.toggle("active", state.view === "familie");
      } else if (link.dataset.view === "studenten") {
        link.classList.toggle("active", state.view === "studenten");
      } else {
        link.classList.toggle("active", state.view === link.dataset.view);
      }
    });
  }

  function mediaHTML(recipe) {
    if (recipe.image) {
      return `
        <div class="card-media">
          <img src="${recipe.image}" alt="${recipe.title}" loading="lazy"
            onerror="this.parentElement.classList.add('no-img')" />
          <div class="card-emoji">${recipe.emoji}</div>
        </div>`;
    }
    return `<div class="card-media no-img"><div class="card-emoji">${recipe.emoji}</div></div>`;
  }

  function difficultyStars(recipe) {
    const level = recipe.ingredients.length <= 7 ? 1 : recipe.ingredients.length <= 11 ? 2 : 3;
    return "★".repeat(level) + "☆".repeat(3 - level);
  }

  function cardHTML(recipe) {
    const isFav = favorites.has(recipe.id);
    return `
      ${mediaHTML(recipe, false)}
      <div class="card-body">
        <div class="card-head">
          <h3 class="card-title">${recipe.title}</h3>
          <button class="fav-btn ${isFav ? "on" : ""}" data-id="${recipe.id}"
            aria-label="${isFav ? "Aus Favoriten entfernen" : "Zu Favoriten hinzufügen"}">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
          </button>
        </div>
        <p class="card-desc">${recipe.description}</p>
        <div class="card-meta">
          <span>${recipe.time} Min</span>
          <span class="card-stars" title="${recipe.difficulty}">${difficultyStars(recipe)}</span>
        </div>
      </div>`;
  }

  function toggleFavorite(id, event) {
    event.stopPropagation();
    if (!user) {
      renderLoginDrawer("Melde dich an, um Rezepte als Favorit zu speichern.");
      return;
    }
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    saveFavorites(favorites);
    render();
  }

  function makeCard(recipe) {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = cardHTML(recipe);
    card.addEventListener("click", () => goRecipe(recipe.id));
    card.querySelector(".fav-btn").addEventListener("click", (event) => toggleFavorite(recipe.id, event));
    return card;
  }

  function renderGrid() {
    const sort = sortSelect ? sortSelect.value : "default";
    const list = visibleRecipes();
    if (sort === "alpha") list.sort((a, b) => a.title.localeCompare(b.title, "de"));
    else if (sort === "time") list.sort((a, b) => a.time - b.time);
    else if (sort === "kcal") list.sort((a, b) => a.kcal - b.kcal);
    empty.hidden = list.length > 0;
    grid.innerHTML = "";
    if (!list.length) return;
    if (state.query) {
      list.forEach((recipe) => grid.appendChild(makeCard(recipe)));
      return;
    }
    let title = "Alle Rezepte";
    if (state.view === "deutsch") title = "Deutsche Spezialitäten";
    else if (state.view === "franzoesisch") title = "Französische Spezialitäten";
    else if (state.view === "englisch") title = "Englische Spezialitäten";
    else if (state.view === "italienisch") title = "Italienische Spezialitäten";
    else if (state.view === "afrikanisch") title = "Afrikanische Spezialitäten";
    else if (state.view === "gutapp") title = "Gut’ App Originale";
    else if (state.view === "spanisch") title = "Spanische Spezialitäten";
    else if (state.view === "portugiesisch") title = "Portugiesische Spezialitäten";
    else if (state.view === "international") title = "Internationale Klassiker";
    else if (state.view === "kanadisch") title = "Kanadische Spezialitäten";
    else if (state.view === "mexikanisch") title = "Mexikanische Spezialitäten";
    else if (state.view === "schwedisch") title = "Schwedische Spezialitäten";
    else if (state.view === "brasilianisch") title = "Brasilianische Spezialitäten";
    else if (state.view === "usa") title = "US-amerikanische Spezialitäten";
    else if (state.view === "niederlaendisch") title = "Niederländische Spezialitäten";
    else if (state.view === "norwegisch") title = "Norwegische Spezialitäten";
    else if (state.view === "finnisch") title = "Finnische Spezialitäten";
    else if (state.view === "japan") title = "Japanische Spezialitäten";
    else if (state.view === "indien") title = "Indische Spezialitäten";
    else if (state.view === "indonesien") title = "Indonesische Spezialitäten";
    else if (state.view === "singapur") title = "Singapurer Spezialitäten";
    else if (state.view === "taiwan") title = "Taiwanesische Spezialitäten";
    else if (state.view === "vietnam") title = "Vietnamesische Spezialitäten";
    else if (state.view === "suedkorea") title = "Koreanische Spezialitäten";
    else if (state.view === "thailand") title = "Thailändische Spezialitäten";
    else if (state.view === "china") title = "Chinesische Spezialitäten";
    else if (state.view === "griechenland") title = "Griechische Spezialitäten";
    else if (state.view === "russland") title = "Russische Spezialitäten";
    else if (state.view === "tuerkei") title = "Türkische Spezialitäten";
    else if (state.view === "georgien") title = "Georgische Spezialitäten";
    else if (state.view === "peru") title = "Peruanische Spezialitäten";
    else if (state.view === "marokko") title = "Marokkanische Spezialitäten";
    else if (state.view === "aegypten") title = "Ägyptische Spezialitäten";
    else if (state.view === "aethiopien") title = "Äthiopische Spezialitäten";
    else if (state.view === "senegal") title = "Senegalesische Spezialitäten";
    else if (state.view === "kamerun") title = "Kamerunische Spezialitäten";
    else if (state.view === "algerien") title = "Algerische Spezialitäten";
    else if (state.view === "madagaskar") title = "Madagassische Spezialitäten";
    else if (state.view === "ghana") title = "Ghanaische Spezialitäten";
    else if (state.view === "nigeria") title = "Nigerianische Spezialitäten";
    else if (state.view === "libanon") title = "Libanesische Spezialitäten";
    else if (state.view === "tunesien") title = "Tunesische Spezialitäten";
    else if (state.view === "nahost") title = "Nahöstliche Spezialitäten";
    else if (state.view === "ausstehend") title = "Ausstehende Rezepte";
    else if (state.view === "sport") title = "Sportler-Rezepte";
    else if (state.view === "familie") title = "Familien-Rezepte";
    else if (state.view === "studenten") title = "Studenten-Rezepte";
    else if (state.view === "veggie") title = "Veggie";
    else if (state.view === "schnell15") title = "Schnelle Gerichte (15 Minuten)";
    else if (state.view === "fruehstueck") title = "Frühstück";
    else if (state.view === "backwerk") title = "Backwerk";
    else if (state.view === "grillen") title = "Grillen";
    else if (state.view === "suppen") title = "Suppen & Eintöpfe";
    else if (state.view === "salate") title = "Salate & Bowls";
    else if (state.view === "aufstriche") title = "Aufstriche & Dips";
    else if (state.view === "partysnacks") title = "Party-Snacks";
    else if (state.view === "getraenke") title = "Getränke";
    else if (state.view === "deutschklassiker") title = "Deutsch Klassiker";
    else if (state.view === "fruehling") title = "Frühling";
    else if (state.category !== "Alle") title = state.category;
    const section = document.createElement("section");
    section.className = "grid-section";
    const head = document.createElement("h2");
    head.className = "grid-section-title";
    head.textContent = title;
    section.appendChild(head);
    const inner = document.createElement("div");
    inner.className = "grid";
    list.forEach((recipe) => inner.appendChild(makeCard(recipe)));
    section.appendChild(inner);
    grid.appendChild(section);
  }

  function renderNutrition() {
    const list = [...RECIPES].sort((a, b) => b.kcal - a.kcal);
    const avg = Math.round(RECIPES.reduce((sum, r) => sum + r.kcal, 0) / RECIPES.length);
    nutritionList.innerHTML = `
      <div class="nutrition-summary">
        <div class="summary-card"><span class="summary-value">${RECIPES.length}</span><span class="summary-label">Rezepte</span></div>
        <div class="summary-card"><span class="summary-value">${avg}</span><span class="summary-label">Ø kcal/Portion</span></div>
        <div class="summary-card"><span class="summary-value">${Math.min(...RECIPES.map((r) => r.kcal))}–${Math.max(...RECIPES.map((r) => r.kcal))}</span><span class="summary-label">kcal-Spanne</span></div>
      </div>
      ${list.map((recipe) => `
        <div class="nutrition-item" data-id="${recipe.id}">
          <div class="nutrition-info">
            <strong>${recipe.title}</strong>
            <span>${recipe.category} · ${recipe.servings} Portionen · ${recipe.difficulty}</span>
          </div>
          <span class="nutrition-kcal">${recipe.kcal} kcal</span>
        </div>
      `).join("")}
      <p class="nutrition-note">Alle Nährwerte sind Schätzwerte pro Portion und können je nach Zubereitung variieren.</p>
    `;
    nutritionList.querySelectorAll(".nutrition-item").forEach((item) => {
      item.addEventListener("click", () => goRecipe(item.dataset.id));
    });
  }

  function renderHome() {
    const hour = new Date().getHours();
    greeting.textContent = hour < 11 ? "Guten Morgen!" : hour < 18 ? "Guten Tag!" : "Guten Abend!";
    const stats = [
      { value: 0, label: "Rezepte" },
      { value: 0, label: "Spezialitäten" },
      { value: favorites.size, label: "Favoriten", action: "favorites" },
      { value: 0, label: "Geplant" },
    ];
    homeStats.innerHTML = stats
      .map((s) => `<div class="stat-card${s.action ? " stat-action" : ""}"${s.action ? ` data-action="${s.action}"` : ""}><span class="stat-value">${s.value}</span><span class="stat-label">${s.label}</span></div>`)
      .join("");
    const favStat = homeStats.querySelector('[data-action="favorites"]');
    if (favStat) {
      favStat.addEventListener("click", () => {
        if (favorites.size === 0) {
          showToast("Tippe auf das Herzchen bei einem Rezept, um Favoriten zu sammeln!");
          return;
        }
        setPage("favorites");
      });
    }
    homeTiles.innerHTML = recommendedRecipes(8).map(tileHTML).join("");
    wireTiles(homeTiles);
    renderContinueSection();
  }

  function renderFavoritesPage() {
    const favList = RECIPES.filter((recipe) => favorites.has(recipe.id));
    favEmpty.hidden = favList.length > 0;
    favPageTiles.hidden = favList.length === 0;
    favPageTiles.innerHTML = favList.map(tileHTML).join("");
    wireTiles(favPageTiles);
  }

  function tileHTML(recipe) {
    return `
      <div class="home-tile" data-id="${recipe.id}">
        <img src="${recipe.image}" alt="${recipe.title}" loading="lazy"
          onerror="this.style.display='none'" />
        <span>${recipe.title}</span>
      </div>`;
  }

  function wireTiles(container) {
    container.querySelectorAll(".home-tile").forEach((tile) => {
      tile.addEventListener("click", () => goRecipe(tile.dataset.id));
    });
  }

  function activeTabFor(page) {
    if (page === "nutrition") return tabNutrition;
    if (page === "recipes") return tabRecipes;
    return tabHome;
  }

  function setPage(page) {
    if (state.page === "recipe" && page !== "recipe") {
      clearTimeout(readingSaveTimer);
      commitReadingProgress();
    }
    state.page = page;
    document.body.dataset.page = page;
    pageHome.hidden = page !== "home";
    pageRecipes.hidden = page !== "recipes";
    pageNutrition.hidden = page !== "nutrition";
    pageFavoriten.hidden = page !== "favorites";
    pageLaufend.hidden = page !== "laufend";
    pageRecipe.hidden = true;
    bottomTabs.forEach((tab) => tab.classList.remove("active"));
    activeTabFor(page).classList.add("active");
    if (page === "home") renderHome();
    else if (page === "nutrition") renderNutrition();
    else if (page === "favorites") renderFavoritesPage();
    else if (page === "laufend") renderLaufendPage();
    if (page !== "recipe" && location.hash) {
      history.replaceState(null, "", location.pathname + location.search);
    }
    requestAnimationFrame(moveIndicator);
  }

  function moveIndicator() {
    const active = document.querySelector(".bottom-tab.active");
    if (!active || !bottomIndicator) {
      if (bottomIndicator) bottomIndicator.style.width = "0px";
      return;
    }
    bottomIndicator.style.left = active.offsetLeft + "px";
    bottomIndicator.style.width = active.offsetWidth + "px";
  }

  window.addEventListener("resize", moveIndicator);
  window.addEventListener("hashchange", route);

  function render() {
    syncNavLinks();
    renderGrid();
    if (state.page === "home") renderHome();
  }

  /* ---- Rezeptseite mit Portionsrechner ---- */

  const VULGAR = {
    "¼": 0.25, "½": 0.5, "¾": 0.75,
    "⅓": 1 / 3, "⅔": 2 / 3, "⅕": 0.2, "⅖": 0.4, "⅗": 0.6, "⅘": 0.8,
    "⅙": 1 / 6, "⅚": 5 / 6, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875,
  };

  function parseLeadingQty(text) {
    const s = text.trimStart();
    let m;
    if ((m = s.match(/^(\d+)(?:[.,](\d+))?\s*[–-]\s*(\d+)(?:[.,](\d+))?/))) {
      return {
        qty: parseFloat(`${m[1]}.${m[2] || "0"}`),
        qty2: parseFloat(`${m[3]}.${m[4] || "0"}`),
        rest: s.slice(m[0].length),
      };
    }
    if ((m = s.match(/^(\d+)(?:[.,](\d+))?/))) {
      let qty = parseFloat(`${m[1]}.${m[2] || "0"}`);
      let len = m[0].length;
      const rest = s.slice(len);
      const frac = rest.match(/^\s?([\u00BC-\u00BE\u2150-\u215E])/);
      const simple = rest.match(/^\s(\d+)\s*\/\s*(\d+)/);
      if (frac && VULGAR[frac[1]]) {
        qty += VULGAR[frac[1]];
        len += frac[0].length;
      } else if (simple) {
        qty += parseInt(simple[1], 10) / parseInt(simple[2], 10);
        len += simple[0].length;
      }
      return { qty, rest: s.slice(len) };
    }
    if ((m = s.match(/^(\d+)\s*\/\s*(\d+)/))) {
      return { qty: parseInt(m[1], 10) / parseInt(m[2], 10), rest: s.slice(m[0].length) };
    }
    if ((m = s.match(/^([\u00BC-\u00BE\u2150-\u215E])/)) && VULGAR[m[1]]) {
      return { qty: VULGAR[m[1]], rest: s.slice(m[0].length) };
    }
    return null;
  }

  const MEASURE_UNITS = ["g", "gr", "kg", "ml", "l", "EL", "TL"];

  function unitToken(rest) {
    const m = rest.match(/^\s*([A-Za-zÄÖÜäöüß.]+)\b/);
    return m ? m[1] : "";
  }

  function formatQty(x) {
    if (x >= 100) return String(Math.round(x / 5) * 5);
    if (x >= 20) return String(Math.round(x));
    if (x >= 10) {
      const v = Math.round(x * 2) / 2;
      return Number.isInteger(v) ? String(v) : String(v).replace(".", ",");
    }
    const thirds = Math.round(x * 3) / 3;
    if (Math.abs(x - thirds) < 0.07) x = thirds;
    else if (x >= 1) x = Math.round(x * 4) / 4;
    else x = Math.round(x * 8) / 8;
    const whole = Math.floor(x + 1e-9);
    const frac = x - whole;
    let fracStr = "";
    if (frac > 0.01) {
      const glyphs = [[0.125, "⅛"], [0.25, "¼"], [0.375, "⅜"], [1 / 3, "⅓"], [0.5, "½"], [0.625, "⅝"], [2 / 3, "⅔"], [0.75, "¾"], [0.875, "⅞"]];
      const best = glyphs.reduce((a, g) => (Math.abs(g[0] - frac) < Math.abs(a[0] - frac) ? g : a));
      fracStr = Math.abs(best[0] - frac) < 0.04 ? best[1] : String(Math.round(frac * 100) / 100).replace(".", ",");
    }
    return `${whole === 0 ? "" : whole}${fracStr}`;
  }

  function scaledQty(qty, factor, rest) {
    const scaled = qty * factor;
    const unit = unitToken(rest);
    const restWO = rest.replace(/^\s*[A-Za-z\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df.]+\b/, "");
    if (unit === "kg" && scaled < 1) return `${formatQty(scaled * 1000)} g${restWO}`;
    if (unit === "l" && scaled < 1) return `${formatQty(scaled * 1000)} ml${restWO}`;
    if (!MEASURE_UNITS.includes(unit)) {
      const v = Math.round(scaled);
      if (v < 1) {
        if (qty >= 1) return "1";
        return formatQty(Math.max(scaled, 0.25));
      }
      return String(v) + rest;
    }
    return formatQty(scaled) + rest;
  }

  function scaleIngredient(text, factor) {
    if (factor === 1) return text;
    const p = parseLeadingQty(text);
    if (!p) return text;
    if (p.qty2 !== undefined) {
      return `${scaledQty(p.qty, factor, "")}\u2013${scaledQty(p.qty2, factor, p.rest)}`;
    }
    return scaledQty(p.qty, factor, p.rest);
  }

  let recipeCurrent = null;
  let recipeServBase = 1;
  let recipeServCur = 1;
  let returnPage = "home";

  function goRecipe(id) {
    location.hash = `#/rezept/${encodeURIComponent(id)}`;
  }

  function showRecipePage(recipe) {
    recipeCurrent = recipe;
    trackRecipeView(recipe);
    currentProgress = 0;
    window.scrollTo(0, 0);
    recipeServBase = Math.max(1, recipe.servings || 1);
    recipeServCur = recipeServBase;
    state.page = "recipe";
    document.body.dataset.page = "recipe";
    pageHome.hidden = true;
    pageRecipes.hidden = true;
    pageNutrition.hidden = true;
    pageFavoriten.hidden = true;
    pageRecipe.hidden = false;
    bottomTabs.forEach((tab) => tab.classList.remove("active"));
    activeTabFor(returnPage).classList.add("active");
    renderRecipePage();
    window.scrollTo({ top: 0 });
    requestAnimationFrame(moveIndicator);
  }

  function renderRecipePage() {
    const r = recipeCurrent;
    const factor = recipeServCur / recipeServBase;
    recipeHeroBg.style.backgroundImage = `url("${r.image}")`;
    recipeTitle.textContent = r.title;
    recipeDesc.textContent = r.description;
    recipeMeta.innerHTML = `<span class="meta-chip">${r.time} Min</span><span class="meta-chip">${r.kcal} kcal/Portion</span>`;
    recipeTags.innerHTML = r.tags.map((tag) => `<span class="tag">${tag}</span>`).join("");
    servCount.textContent = recipeServCur;
    servMinus.disabled = recipeServCur <= 1;
    servPlus.disabled = recipeServCur >= 24;
    recipeIngredientsEl.innerHTML = r.ingredients.map((item) => `<li>${scaleIngredient(item, factor)}</li>`).join("");
    recipeStepsEl.innerHTML = r.steps.map((step) => `<li>${step}</li>`).join("");
    const tips = r.tips || [];
    recipeTipsCard.hidden = tips.length === 0;
    recipeTipsEl.innerHTML = tips.map((tip) => `<li>${tip}</li>`).join("");
    const story = r.story || "";
    recipeStoryCard.hidden = !story;
    recipeStoryEl.textContent = story;
  }

  async function shareIngredients() {
    const r = recipeCurrent;
    if (!r) return;
    const factor = recipeServCur / recipeServBase;
    const lines = r.ingredients.map((item) => "• " + scaleIngredient(item, factor)).join("\n");
    const text = `${r.title} (für ${recipeServCur} Portionen)\n\n${lines}\n\n– über Gutapp`;
    if (navigator.share) {
      try {
        await navigator.share({ title: r.title, text });
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast("Zutaten kopiert – jetzt in deine Notizen einfügen!");
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
      ta.remove();
      showToast(ok ? "Zutaten kopiert – jetzt in deine Notizen einfügen!" : "Kopieren leider nicht möglich");
    }
  }

  function route() {
    const m = location.hash.match(/^#\/rezept\/(.+)$/);
    if (m) {
      const recipe = RECIPES.find((r) => r.id === decodeURIComponent(m[1]));
      if (recipe) {
        if (state.page !== "recipe") returnPage = state.page;
        showRecipePage(recipe);
        return;
      }
    }
    setPage(returnPage || "home");
  }

  function applySearch() {
    state.query = search.value.trim().toLowerCase();
    searchClear.hidden = search.value.length === 0;
    render();
  }

  function clearSearch() {
    search.value = "";
    state.query = "";
    searchClear.hidden = true;
    render();
    search.focus();
  }

  searchClear.addEventListener("click", clearSearch);
  search.addEventListener("input", applySearch);
  search.addEventListener("search", applySearch);

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (link.dataset.category) {
        state.view = "all";
        state.category = link.dataset.category;
      } else {
        state.view = link.dataset.view;
        state.category = "Alle";
      }
      if (state.page !== "recipes") setPage("recipes");
      render();
    });
  });

  tabHome.addEventListener("click", () => {
    setPage("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  tabRecipes.addEventListener("click", () => {
    setPage("recipes");
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  tabNutrition.addEventListener("click", () => {
    setPage("nutrition");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  if (sortSelect) {
    sortSelect.addEventListener("change", render);
  }

  recipeBack.addEventListener("click", () => {
    location.hash = "";
  });

  ingCopy.addEventListener("click", shareIngredients);

  // Carrousel Weiterlesen : un glissement = une recette
  if (continueTiles) {
    let swipeX = 0;
    let swipeY = 0;
    let tracking = false;
    continueTiles.addEventListener("pointerdown", (e) => {
      swipeX = e.clientX;
      swipeY = e.clientY;
      tracking = true;
      carouselDragged = false;
    });
    continueTiles.addEventListener("pointermove", (e) => {
      if (!tracking) return;
      if (Math.abs(e.clientX - swipeX) > 12) carouselDragged = true;
    });
    continueTiles.addEventListener("pointerup", (e) => {
      if (!tracking) return;
      tracking = false;
      const dx = e.clientX - swipeX;
      const dy = e.clientY - swipeY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        const count = continueTiles.querySelectorAll(".home-tile").length;
        carouselIndex = dx < 0 ? Math.min(count - 1, carouselIndex + 1) : Math.max(0, carouselIndex - 1);
        applyCarousel();
      }
      setTimeout(() => {
        carouselDragged = false;
      }, 60);
    });
    continueTiles.addEventListener("pointercancel", () => {
      tracking = false;
      setTimeout(() => {
        carouselDragged = false;
      }, 60);
    });
  }

  if (continueHead) {
    continueHead.addEventListener("click", () => setPage("laufend"));
  }

  // Navigation par glissement entre les onglets (ordre de la barre du bas)
  const TAB_ORDER = ["recipes", "home", "nutrition"];

  if ("ontouchstart" in window) {
    let tsX = 0;
    let tsY = 0;
    let tsTime = 0;
    let tsOk = false;

    document.addEventListener("touchstart", (e) => {
      if (state.page !== "home" && state.page !== "recipes" && state.page !== "nutrition") {
        tsOk = false;
        return;
      }
      if (document.body.style.overflow === "hidden") {
        tsOk = false;
        return;
      }
      const t = e.target;
      if (!t || typeof t.closest !== "function" || t.closest("#continue-tiles, .drawer, .drawer-backdrop, .bottom-bar, button, a, input, select, textarea, .nav, .sort-select")) {
        tsOk = false;
        return;
      }
      tsX = e.touches[0].clientX;
      tsY = e.touches[0].clientY;
      tsTime = Date.now();
      tsOk = true;
    }, { passive: true });

    document.addEventListener("touchend", (e) => {
      if (!tsOk) return;
      tsOk = false;
      const dx = e.changedTouches[0].clientX - tsX;
      const dy = e.changedTouches[0].clientY - tsY;
      const dt = Date.now() - tsTime;
      if (dt > 900 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      const idx = TAB_ORDER.indexOf(state.page);
      if (idx === -1) return;
      const nextIdx = dx < 0 ? idx + 1 : idx - 1;
      if (nextIdx < 0 || nextIdx >= TAB_ORDER.length) return;
      const target = TAB_ORDER[nextIdx];
      if (target === "recipes") render();
      setPage(target);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, { passive: true });
  }

  laufendClear.addEventListener("click", () => {
    reading = [];
    saveReading();
    renderLaufendPage();
  });

  servMinus.addEventListener("click", () => {
    if (recipeServCur > 1) {
      recipeServCur -= 1;
      renderRecipePage();
    }
  });

  servPlus.addEventListener("click", () => {
    if (recipeServCur < 24) {
      recipeServCur += 1;
      renderRecipePage();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (drawer.classList.contains("open")) closeDrawer();
  });

  drawerClose.addEventListener("click", closeDrawer);
  drawerBackdrop.addEventListener("click", closeDrawer);

  // ===== Patch-Notes-Overlay (file : Asie 2.4.7 puis Europe 2.4.8 puis Afrique 2.4.9) =====
  const patchOverlay = document.getElementById("patch-overlay");
  const PATCH_NOTES = [
    { key: "gutapp-patchnotes-2.4.7", el: "patch-note-asie" },
    { key: "gutapp-patchnotes-2.4.8", el: "patch-note-europe" },
    { key: "gutapp-patchnotes-2.4.9", el: "patch-note-afrique" },
    { key: "gutapp-patchnotes-2.4.10", el: "patch-note-moyenorient" },
    { key: "gutapp-patchnotes-2.4.12", el: "patch-note-v2412" },
    { key: "gutapp-patchnotes-2.4.13", el: "patch-note-v2413" },
    { key: "gutapp-patchnotes-2.4.14", el: "patch-note-v2414" },
    { key: "gutapp-patchnotes-2.4.15", el: "patch-note-v2415" },
  ];
  let patchShown = false;
  let currentNote = null;
  function nextPatchNote() {
    for (const n of PATCH_NOTES) {
      try {
        if (sessionStorage.getItem(n.key)) continue;
      } catch (e) {}
      return n;
    }
    return null;
  }
  function showPatchNotes() {
    if (patchShown) return;
    const n = nextPatchNote();
    if (!n) return;
    patchShown = true;
    currentNote = n;
    PATCH_NOTES.forEach((x) => { document.getElementById(x.el).hidden = x !== n; });
    patchOverlay.hidden = false;
  }
  function closePatchNotes() {
    patchOverlay.hidden = true;
    patchShown = false;
    if (currentNote) {
      try {
        sessionStorage.setItem(currentNote.key, "1");
      } catch (e) {}
      currentNote = null;
      setTimeout(showPatchNotes, 350);
    }
  }
  const patchClose1 = document.getElementById("patch-close");
  const patchClose2 = document.getElementById("patch-close-2");
  const patchClose3 = document.getElementById("patch-close-3");
  const patchClose4 = document.getElementById("patch-close-4");
  const patchClose5 = document.getElementById("patch-close-5");
  const patchClose6 = document.getElementById("patch-close-6");
  const patchClose7 = document.getElementById("patch-close-7");
  const patchClose8 = document.getElementById("patch-close-8");
  if (patchClose1) patchClose1.addEventListener("click", closePatchNotes);
  if (patchClose2) patchClose2.addEventListener("click", closePatchNotes);
  if (patchClose3) patchClose3.addEventListener("click", closePatchNotes);
  if (patchClose4) patchClose4.addEventListener("click", closePatchNotes);
  if (patchClose5) patchClose5.addEventListener("click", closePatchNotes);
  if (patchClose6) patchClose6.addEventListener("click", closePatchNotes);
  if (patchClose7) patchClose7.addEventListener("click", closePatchNotes);
  if (patchClose8) patchClose8.addEventListener("click", closePatchNotes);
  patchOverlay.addEventListener("click", (event) => {
    if (event.target === patchOverlay) closePatchNotes();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!patchOverlay.hidden) closePatchNotes();
  });

  render();
  renderAuth();
  route();
  searchClear.hidden = true;
  showPatchNotes();
})();
