const LibraryApp = {
  state: {
    categories: [],
    books: [],
    activeCategory: "all",
    searchQuery: ""
  },

  async init() {
    this.setupHeader();
    await Promise.all([this.loadCategories(), this.loadBooks()]);
    this.bindEvents();
    this.renderCategories();
    this.renderBooks();
  },

  setupHeader() {
    const titleEl = document.getElementById("library-title");
    const subtitleEl = document.getElementById("library-subtitle");
    if (titleEl) titleEl.textContent = LIBRARY_CONFIG.name;
    if (subtitleEl) subtitleEl.textContent = LIBRARY_CONFIG.subtitle;
    document.title = LIBRARY_CONFIG.name;
  },

  async loadCategories() {
    try {
      const res = await fetch(LIBRARY_CONFIG.paths.categories);
      this.state.categories = await res.json();
    } catch (err) {
      console.error("فشل تحميل الأقسام:", err);
      this.state.categories = [{ id: "all", name: "الكل" }];
    }
  },

  async loadBooks() {
    try {
      const res = await fetch(LIBRARY_CONFIG.paths.books);
      this.state.books = await res.json();
    } catch (err) {
      console.error("فشل تحميل الكتب:", err);
      this.state.books = [];
    }
  },

  bindEvents() {
    const searchInput = document.getElementById("search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.state.searchQuery = e.target.value;
        this.renderBooks();
      });
    }
  },

  renderCategories() {
    const container = document.getElementById("categories-bar");
    if (!container) return;

    container.innerHTML = this.state.categories
      .map(
        (cat) => `
        <button 
          class="cat-btn ${cat.id === this.state.activeCategory ? "active" : ""}" 
          data-id="${cat.id}">
          ${cat.name}
        </button>`
      )
      .join("");

    container.querySelectorAll(".cat-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.state.activeCategory = btn.dataset.id;
        this.renderCategories();
        this.renderBooks();
      });
    });
  },

  getCategoryName(catId) {
    const found = this.state.categories.find((c) => c.id === catId);
    return found ? found.name : "عام";
  },

  renderBooks() {
    const grid = document.getElementById("books-grid");
    const countEl = document.getElementById("books-count");
    if (!grid) return;

    const filtered = LibrarySearch.filterBooks(this.state.books, {
      query: this.state.searchQuery,
      category: this.state.activeCategory
    });

    if (countEl) {
      countEl.textContent = `عدد الكتب: ${filtered.length}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-state">لا توجد كتب مطابقة لبحثك حالياً.</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map(
        (book) => `
        <article class="book-card">
          <div class="book-cover-wrap">
            <span class="book-badge">${this.getCategoryName(book.category)}</span>
            <div class="book-cover-fallback">${book.title}</div>
          </div>
          <div class="book-info">
            <h3 class="book-title">${book.title}</h3>
            <p class="book-author">${book.author}</p>
            <p class="book-summary">${book.summary || ""}</p>
            <a href="reader.html?id=${encodeURIComponent(book.id)}" class="read-btn">
              اقرأ الكتاب
            </a>
          </div>
        </article>`
      )
      .join("");
  }
};

document.addEventListener("DOMContentLoaded", () => LibraryApp.init());
