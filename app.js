(function () {
  "use strict";

  const FAV_KEY = "gutapp-favoriten";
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
  const favCount = document.getElementById("fav-count");
  const modal = document.getElementById("modal");
  const modalContent = document.getElementById("modal-content");
  const modalClose = document.getElementById("modal-close");
  const navLinks = document.querySelectorAll(".nav-link");
  const pageHome = document.getElementById("page-home");
  const pageRecipes = document.getElementById("page-recipes");
  const pageNutrition = document.getElementById("page-nutrition");
  const nutritionList = document.getElementById("nutrition-list");
  const greeting = document.getElementById("greeting");
  const homeStats = document.getElementById("home-stats");
  const homeTiles = document.getElementById("home-tiles");
  const tabHome = document.getElementById("tab-home");
  const tabRecipes = document.getElementById("tab-recipes");
  const tabNutrition = document.getElementById("tab-nutrition");
  const bottomTabs = [tabHome, tabRecipes, tabNutrition];
  const bottomIndicator = document.getElementById("bottom-indicator");
  const sortSelect = document.getElementById("sort");
  const authArea = document.getElementById("auth-area");

  function loadFavorites() {
    try {
      return new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));
    } catch {
      return new Set();
    }
  }

  function saveFavorites(favorites) {
    localStorage.setItem(FAV_KEY, JSON.stringify([...favorites]));
  }

  let favorites = loadFavorites();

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

  let user = loadUser();

  function renderAuth() {
    if (user) {
      const avatar = user.picture
        ? `<img class="auth-avatar" src="${user.picture}" alt="" onerror="this.outerHTML='<span class=\"auth-avatar auth-initial\">${(user.name || "G")[0].toUpperCase()}</span>'">`
        : `<span class="auth-avatar auth-initial">${(user.name || "G")[0].toUpperCase()}</span>`;
      authArea.innerHTML = `
        <div class="auth-user" id="auth-user">
          ${avatar}
          <span class="auth-name">${user.name}</span>
        </div>
        <button class="auth-logout" id="auth-logout">Abmelden</button>`;
      document.getElementById("auth-logout").addEventListener("click", () => {
        user = null;
        saveUser(null);
        renderAuth();
      });
    } else {
      authArea.innerHTML = `<button class="auth-btn" id="auth-login">Anmelden</button>`;
      document.getElementById("auth-login").addEventListener("click", openLoginModal);
    }
  }

  function setUser(u) {
    user = u;
    saveUser(u);
    closeModal();
    renderAuth();
  }

  function openLoginModal() {
    if (GOOGLE_CLIENT_ID) {
      modalContent.innerHTML = `
        <h2>Anmelden</h2>
        <p class="login-hint">Melde dich mit deinem Google-Konto an.</p>
        <div id="google-btn" class="login-google"></div>`;
      modal.hidden = false;
      document.body.style.overflow = "hidden";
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
            setUser({ name: payload.name || payload.email, email: payload.email, picture: payload.picture, provider: "google" });
          },
        });
        window.google.accounts.id.renderButton(document.getElementById("google-btn"), {
          theme: "outline",
          size: "large",
          text: "signin_with",
          shape: "pill",
          locale: "de",
        });
      };
      document.head.appendChild(s);
    } else {
      modalContent.innerHTML = `
        <h2>Anmelden</h2>
        <p class="login-hint">Gib deinen Namen ein, um dich anzumelden.</p>
        <form id="login-form" class="login-form">
          <input id="login-name" type="text" placeholder="Dein Name" maxlength="40" required />
          <button type="submit" class="login-submit">Anmelden</button>
        </form>`;
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      document.getElementById("login-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("login-name").value.trim() || "Gast";
        setUser({ name, provider: "lokal" });
      });
      document.getElementById("login-name").focus();
    }
  }

  function toggleFavorite(id, event) {
    event.stopPropagation();
    if (favorites.has(id)) {
      favorites.delete(id);
    } else {
      favorites.add(id);
    }
    saveFavorites(favorites);
    render();
  }

  function visibleRecipes() {
    return RECIPES.filter((recipe) => {
      if (state.view === "favorites" && !favorites.has(recipe.id)) return false;
      if (state.view === "deutsch" && !recipe.tags.includes("Deutsch")) return false;
      if (state.view === "franzoesisch" && !recipe.tags.includes("Frankreich")) return false;
      if (state.view === "englisch" && !recipe.tags.includes("England")) return false;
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
      } else if (link.dataset.view === "favorites") {
        link.classList.toggle("active", state.view === "favorites");
      } else if (link.dataset.view === "deutsch") {
        link.classList.toggle("active", state.view === "deutsch");
      } else if (link.dataset.view === "franzoesisch") {
        link.classList.toggle("active", state.view === "franzoesisch");
      } else if (link.dataset.view === "englisch") {
        link.classList.toggle("active", state.view === "englisch");
      }
    });
  }

  function mediaHTML(recipe, withModalClass) {
    const cls = withModalClass ? " modal-media" : "";
    if (recipe.image) {
      return `
        <div class="card-media${cls}">
          <img src="${recipe.image}" alt="${recipe.title}" loading="lazy"
            onerror="this.parentElement.classList.add('no-img')" />
          <div class="card-emoji">${recipe.emoji}</div>
        </div>`;
    }
    return `<div class="card-media no-img${cls}"><div class="card-emoji">${recipe.emoji}</div></div>`;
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
            ${isFav ? "❤️" : "🤍"}
          </button>
        </div>
        <p class="card-desc">${recipe.description}</p>
        <div class="card-meta">
          <span>${recipe.time} Min</span>
          <span class="card-stars" title="${recipe.difficulty}">${difficultyStars(recipe)}</span>
        </div>
      </div>`;
  }

  function makeCard(recipe) {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = cardHTML(recipe);
    card.addEventListener("click", () => openModal(recipe.id));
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
    const grouped = !state.query && state.category === "Alle" && sort === "default";
    if (grouped) {
      ["Vorspeisen", "Hauptgerichte", "Desserts", "Getränke"].forEach((cat) => {
        const group = list.filter((recipe) => recipe.category === cat);
        if (group.length === 0) return;
        const section = document.createElement("section");
        section.className = "grid-section";
        const title = document.createElement("h2");
        title.className = "grid-section-title";
        title.textContent = cat;
        const inner = document.createElement("div");
        inner.className = "grid";
        group.forEach((recipe) => inner.appendChild(makeCard(recipe)));
        section.appendChild(title);
        section.appendChild(inner);
        grid.appendChild(section);
      });
    } else {
      list.forEach((recipe) => grid.appendChild(makeCard(recipe)));
    }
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
      item.addEventListener("click", () => openModal(item.dataset.id));
    });
  }

  function renderHome() {
    const hour = new Date().getHours();
    greeting.textContent = hour < 11 ? "Guten Morgen!" : hour < 18 ? "Guten Tag!" : "Guten Abend!";
    const stats = [
      { value: 0, label: "Rezepte" },
      { value: 0, label: "Spezialitäten" },
      { value: 0, label: "Favoriten" },
      { value: 0, label: "Geplant" },
    ];
    homeStats.innerHTML = stats
      .map((s) => `<div class="stat-card"><span class="stat-value">${s.value}</span><span class="stat-label">${s.label}</span></div>`)
      .join("");
    homeTiles.innerHTML = RECIPES.slice(0, 8)
      .map(
        (recipe) => `
        <div class="home-tile" data-id="${recipe.id}">
          <img src="${recipe.image}" alt="${recipe.title}" loading="lazy"
            onerror="this.style.display='none'" />
          <span>${recipe.title}</span>
        </div>`
      )
      .join("");
    homeTiles.querySelectorAll(".home-tile").forEach((tile) => {
      tile.addEventListener("click", () => openModal(tile.dataset.id));
    });
  }

  function setPage(page) {
    state.page = page;
    document.body.dataset.page = page;
    pageHome.hidden = page !== "home";
    pageRecipes.hidden = page !== "recipes";
    pageNutrition.hidden = page !== "nutrition";
    bottomTabs.forEach((tab) => tab.classList.remove("active"));
    if (page === "home") {
      tabHome.classList.add("active");
      renderHome();
    } else if (page === "nutrition") {
      tabNutrition.classList.add("active");
      renderNutrition();
    } else {
      tabRecipes.classList.add("active");
    }
    requestAnimationFrame(moveIndicator);
  }

  function moveIndicator() {
    const active = document.querySelector(".bottom-tab.active");
    if (!active || !bottomIndicator) return;
    bottomIndicator.style.left = active.offsetLeft + "px";
    bottomIndicator.style.width = active.offsetWidth + "px";
  }

  window.addEventListener("resize", moveIndicator);

  function render() {
    favCount.textContent = favorites.size;
    favCount.hidden = favorites.size === 0;
    syncNavLinks();
    renderGrid();
    if (state.page === "home") renderHome();
  }

  function openModal(id) {
    const recipe = RECIPES.find((r) => r.id === id);
    if (!recipe) return;
    modalContent.innerHTML = `
      ${mediaHTML(recipe, true)}
      <h2>${recipe.title}</h2>
      <div class="meta-row">
        <span>${recipe.time} Min</span>
        <span>${recipe.difficulty}</span>
        <span>${recipe.servings} Portionen</span>
        <span>${recipe.kcal} kcal/Portion</span>
        <span>${recipe.category}</span>
      </div>
      <div>${recipe.tags.map((tag) => `<span class="tag">${tag}</span>`).join("")}</div>
      <h3>Zutaten</h3>
      <ul>${recipe.ingredients.map((item) => `<li>${item}</li>`).join("")}</ul>
      <h3>Zubereitung</h3>
      <ol>${recipe.steps.map((step) => `<li>${step}</li>`).join("")}</ol>
    `;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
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
  search.addEventListener("change", applySearch);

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

  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });

  render();
  renderAuth();
  setPage("home");
  searchClear.hidden = true;
})();
