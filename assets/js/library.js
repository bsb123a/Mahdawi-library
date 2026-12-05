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
    if (typeof LIBRARY_CONFIG !== "undefined") {
      if (titleEl) titleEl.textContent = LIBRARY_CONFIG.name;
      if (subtitleEl) subtitleEl.textContent = LIBRARY_CONFIG.subtitle;
      document.title = LIBRARY_CONFIG.name;
    }
  },

  async loadCategories() {
    try {
      const res = await fetch(LIBRARY_CONFIG.paths.categories, { cache: "no-store" });
      const data = await res.json();
      this.state.categories = Array.isArray(data) && data.length ? data : [{ id: "all", name: "الكل" }];
    } catch (err) {
      this.state.categories = [{ id: "all", name: "الكل" }];
    }
  },

  async loadBooks() {
    try {
      const res = await fetch(LIBRARY_CONFIG.paths.books, { cache: "no-store" });
      const data = await res.json();
      this.state.books = Array.isArray(data) ? data : [];
    } catch (err) {
      this.state.books = [];
    }
  },

  getProgress(bookId) {
    try {
      const raw = localStorage.getItem("mahdawi_progress_" + bookId);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  escapeHtml(text = "") {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  extractPartBadge(title = "") {
    const match = String(title).match(/(ج\s*\d+|الجزء\s*\S+)/);
    return match ? match[0].replace(/\s+/g, "") : "";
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
          type="button"
          class="cat-btn ${cat.id === this.state.activeCategory ? "active" : ""}"
          data-id="${this.escapeHtml(cat.id)}">
          ${this.escapeHtml(cat.name)}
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
    return found ? found.name : "الحديث والرواية";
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
      countEl.textContent = `${filtered.length} كتاب`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-state">لا توجد كتب مطابقة للعنوان أو الجزء المطلوب.</div>`;
      return;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach((book) => {
      const prog = this.getProgress(book.id);
      const pageIdx = prog && typeof prog.chapterIndex === "number" ? prog.chapterIndex : 0;
      const hasProg = Boolean(prog && typeof prog.chapterIndex === "number" && prog.chapterIndex > 0);
      const url = `reader.html?id=${encodeURIComponent(book.id)}${hasProg ? `&p=${pageIdx}` : ""}`;

      const safeTitle = this.escapeHtml(book.title || "كتاب بدون عنوان");
      const safeAuthor = this.escapeHtml(book.author || "");
      const safeSummary = this.escapeHtml(book.summary || "");
      const safeCat = this.escapeHtml(this.getCategoryName(book.category));
      const partTag = this.extractPartBadge(book.title || "");
      const safePart = partTag ? this.escapeHtml(partTag) : "";

      const card = document.createElement("article");
      card.className = "book-card-pro";

      card.innerHTML = `
        <div class="book-spine-strip" aria-hidden="true"></div>
        <div class="book-card-body">
          <div class="book-card-top">
            <span class="book-cat-pill">${safeCat}</span>
            ${safePart ? `<span class="book-part-pill">${safePart}</span>` : ""}
          </div>

          <h2 class="book-card-title">${safeTitle}</h2>
          ${safeAuthor ? `<div class="book-card-author">${safeAuthor}</div>` : ""}
          ${safeSummary ? `<p class="book-card-summary">${safeSummary}</p>` : ""}

          <div class="book-card-footer">
            <a href="${url}" class="book-open-link ${hasProg ? "is-resume" : ""}">
              ${hasProg ? `متابعة · ص ${pageIdx + 1}` : "فتح الكتاب"}
            </a>
          </div>
        </div>
      `;

      fragment.appendChild(card);
    });

    grid.innerHTML = "";
    grid.appendChild(fragment);
  }
};

document.addEventListener("DOMContentLoaded", () => LibraryApp.init());
