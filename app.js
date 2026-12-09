(function () {
  "use strict";

  const FAV_KEY = "gutapp-favoriten";

  const state = {
    page: "recipes",
    view: "all",
    category: "Alle",
    query: "",
  };

  const grid = document.getElementById("grid");
  const empty = document.getElementById("empty");
  const filters = document.getElementById("filters");
  const search = document.getElementById("search");
  const searchClear = document.getElementById("search-clear");
  const favCount = document.getElementById("fav-count");
  const modal = document.getElementById("modal");
  const modalContent = document.getElementById("modal-content");
  const modalClose = document.getElementById("modal-close");
  const navLinks = document.querySelectorAll(".nav-link");
  const pageRecipes = document.getElementById("page-recipes");
  const pageNutrition = document.getElementById("page-nutrition");
  const nutritionList = document.getElementById("nutrition-list");
  const tabHome = document.getElementById("tab-home");
  const tabRecipes = document.getElementById("tab-recipes");
  const tabNutrition = document.getElementById("tab-nutrition");
  const bottomTabs = [tabHome, tabRecipes, tabNutrition];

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

  function renderFilters() {
    filters.innerHTML = "";
    CATEGORIES.forEach((category) => {
      const button = document.createElement("button");
      button.className = "filter-btn" + (category === state.category ? " active" : "");
      button.textContent = category;
      button.addEventListener("click", () => {
        state.category = category;
        state.view = "all";
        render();
      });
      filters.appendChild(button);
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

  function cardHTML(recipe) {
    const isFav = favorites.has(recipe.id);
    return `
      ${mediaHTML(recipe, false)}
      <div class="card-body">
        <span class="card-category">${recipe.category}</span>
        <h3 class="card-title">${recipe.title}</h3>
        <p class="card-desc">${recipe.description}</p>
        <div class="card-meta">
          <span>⏱ ${recipe.time} Min</span>
          <span>🔥 ${recipe.kcal} kcal</span>
          <button class="fav-btn ${isFav ? "on" : ""}" data-id="${recipe.id}"
            aria-label="${isFav ? "Aus Favoriten entfernen" : "Zu Favoriten hinzufügen"}">
            ${isFav ? "❤️" : "🤍"}
          </button>
        </div>
      </div>`;
  }

  function renderGrid() {
    const list = visibleRecipes();
    empty.hidden = list.length > 0;
    grid.innerHTML = "";
    list.forEach((recipe) => {
      const card = document.createElement("article");
      card.className = "card";
      card.innerHTML = cardHTML(recipe);
      card.addEventListener("click", () => openModal(recipe.id));
      card.querySelector(".fav-btn").addEventListener("click", (event) => toggleFavorite(recipe.id, event));
      grid.appendChild(card);
    });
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
          <span class="nutrition-emoji">${recipe.emoji}</span>
          <div class="nutrition-info">
            <strong>${recipe.title}</strong>
            <span>${recipe.category} · ${recipe.servings} Portionen · ${recipe.difficulty}</span>
          </div>
          <span class="nutrition-kcal">${recipe.kcal} kcal</span>
        </div>
      `).join("")}
      <p class="nutrition-note">⚠️ Alle Nährwerte sind Schätzwerte pro Portion und können je nach Zubereitung variieren.</p>
    `;
    nutritionList.querySelectorAll(".nutrition-item").forEach((item) => {
      item.addEventListener("click", () => openModal(item.dataset.id));
    });
  }

  function setPage(page) {
    state.page = page;
    pageRecipes.hidden = page !== "recipes";
    pageNutrition.hidden = page !== "nutrition";
    bottomTabs.forEach((tab) => tab.classList.remove("active"));
    if (page === "nutrition") {
      tabNutrition.classList.add("active");
      renderNutrition();
    } else {
      tabRecipes.classList.add("active");
    }
  }

  function render() {
    favCount.textContent = favorites.size;
    favCount.hidden = favorites.size === 0;
    renderFilters();
    syncNavLinks();
    renderGrid();
  }

  function openModal(id) {
    const recipe = RECIPES.find((r) => r.id === id);
    if (!recipe) return;
    modalContent.innerHTML = `
      ${mediaHTML(recipe, true)}
      <h2>${recipe.title}</h2>
      <div class="meta-row">
        <span>⏱ ${recipe.time} Min</span>
        <span>📊 ${recipe.difficulty}</span>
        <span>🍽 ${recipe.servings} Portionen</span>
        <span>🔥 ${recipe.kcal} kcal/Portion</span>
        <span>📁 ${recipe.category}</span>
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
        if (state.view === "all") state.category = "Alle";
      }
      if (state.page !== "recipes") setPage("recipes");
      render();
    });
  });

  tabHome.addEventListener("click", () => {
    setPage("recipes");
    state.view = "all";
    state.category = "Alle";
    state.query = "";
    search.value = "";
    searchClear.hidden = true;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  tabRecipes.addEventListener("click", () => {
    setPage("recipes");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  tabNutrition.addEventListener("click", () => {
    setPage("nutrition");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });

  render();
  searchClear.hidden = true;
})();
