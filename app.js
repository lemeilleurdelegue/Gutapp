(function () {
  "use strict";

  const FAV_KEY = "gourmet-favorites";

  let state = {
    view: "all",
    category: "Tout",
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
  const tabRecipes = document.getElementById("tab-recipes");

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
      if (state.category !== "Tout" && recipe.category !== state.category) return false;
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
        render();
      });
      filters.appendChild(button);
    });
  }

  function cardHTML(recipe) {
    const isFav = favorites.has(recipe.id);
    return `
      <div class="card-emoji">${recipe.emoji}</div>
      <div class="card-body">
        <span class="card-category">${recipe.category}</span>
        <h3 class="card-title">${recipe.title}</h3>
        <p class="card-desc">${recipe.description}</p>
        <div class="card-meta">
          <span>⏱ ${recipe.time} min</span>
          <span>📊 ${recipe.difficulty}</span>
          <button class="fav-btn ${isFav ? "on" : ""}" data-id="${recipe.id}"
            aria-label="${isFav ? "Retirer des favoris" : "Ajouter aux favoris"}">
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

  function render() {
    favCount.textContent = favorites.size;
    favCount.hidden = favorites.size === 0;
    renderFilters();
    renderGrid();
  }

  function openModal(id) {
    const recipe = RECIPES.find((r) => r.id === id);
    if (!recipe) return;
    modalContent.innerHTML = `
      <div class="modal-emoji">${recipe.emoji}</div>
      <h2>${recipe.title}</h2>
      <div class="meta-row">
        <span>⏱ ${recipe.time} min</span>
        <span>📊 ${recipe.difficulty}</span>
        <span>🍽 ${recipe.servings} pers.</span>
        <span>📁 ${recipe.category}</span>
      </div>
      <div>${recipe.tags.map((tag) => `<span class="tag">${tag}</span>`).join("")}</div>
      <h3>Ingrédients</h3>
      <ul>${recipe.ingredients.map((item) => `<li>${item}</li>`).join("")}</ul>
      <h3>Préparation</h3>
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
  document.addEventListener("search", applySearch, true);

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.forEach((l) => l.classList.remove("active"));
      link.classList.add("active");
      state.view = link.dataset.view;
      render();
    });
  });

  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });

  tabRecipes.addEventListener("click", () => {
    state.view = "all";
    state.category = "Tout";
    state.query = "";
    search.value = "";
    searchClear.hidden = true;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  render();
  searchClear.hidden = true;
})();
