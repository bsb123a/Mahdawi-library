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
    if (titleEl && typeof LIBRARY_CONFIG !== "undefined") titleEl.textContent = LIBRARY_CONFIG.name;
    if (subtitleEl && typeof LIBRARY_CONFIG !== "undefined") subtitleEl.textContent = LIBRARY_CONFIG.subtitle;
    if (typeof LIBRARY_CONFIG !== "undefined") document.title = LIBRARY_CONFIG.name;
  },

  async loadCategories() {
    try {
      const res = await fetch(LIBRARY_CONFIG.paths.categories, { cache: "no-store" });
      const data = await res.json();
      this.state.categories = Array.isArray(data) && data.length ? data : [{ id: "all", name: "الكل" }];
    } catch (err) {
      console.error("فشل تحميل الأقسام:", err);
      this.state.categories = [{ id: "all", name: "الكل" }];
    }
  },

  async loadBooks() {
    try {
      const res = await fetch(LIBRARY_CONFIG.paths.books, { cache: "no-store" });
      const data = await res.json();
      this.state.books = Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("فشل تحميل الكتب:", err);
      this.state.books = [];
    }
  },

  getReadingProgress(bookId) {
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
      countEl.textContent = `عدد الكتب: ${filtered.length}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-state">لا توجد كتب مطابقة للعنوان أو الجزء المطلوب.</div>`;
      return;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach((book) => {
      const progress = this.getReadingProgress(book.id);
      const chapterIndex = progress && typeof progress.chapterIndex === "number" ? progress.chapterIndex : 0;
      const hasProgress = Boolean(progress && typeof progress.chapterIndex === "number" && progress.chapterIndex > 0);
      const readerUrl = `reader.html?id=${encodeURIComponent(book.id)}${hasProgress ? `&ch=${chapterIndex}` : ""}`;

      const card = document.createElement("article");
      card.className = "book-card";
      card.style.cssText = `
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        background: #ffffff;
        border: 1px solid rgba(15, 61, 46, 0.16);
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 6px 18px rgba(15, 61, 46, 0.06);
      `;

      const safeTitle = this.escapeHtml(book.title || "كتاب بدون عنوان");
      const safeAuthor = this.escapeHtml(book.author || "");
      const safeSummary = this.escapeHtml(book.summary || "");
      const safeCat = this.escapeHtml(this.getCategoryName(book.category));

      card.innerHTML = `
        <div class="book-cover-wrap" style="
          position: relative;
          min-height: 155px;
          padding: 18px 16px;
          background: linear-gradient(145deg, #0b2e22 0%, #144d39 65%, #1d634a 100%);
          color: #ffffff;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border-bottom: 3px solid #c59b27;
        ">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span class="book-badge" style="
              background: rgba(197, 155, 39, 0.22);
              color: #fae39c;
              border: 1px solid rgba(197, 155, 39, 0.55);
              padding: 3px 10px;
              border-radius: 999px;
              font-size: 0.78rem;
              font-weight: 700;
            ">${safeCat}</span>
            <span style="color:#e5be53; font-size:0.85rem;">✦</span>
          </div>

          <div class="book-cover-fallback" style="
            margin: 12px 0 4px;
            font-size: 1.15rem;
            font-weight: 800;
            line-height: 1.5;
            color: #ffffff;
            text-align: center;
          ">${safeTitle}</div>

          <div style="
            font-size: 0.82rem;
            color: rgba(255,255,255,0.82);
            text-align: center;
          ">${safeAuthor}</div>
        </div>

        <div class="book-info" style="padding: 14px 16px 16px; display:flex; flex-direction:column; gap:10px; flex:1;">
          <h3 class="book-title" style="margin:0; font-size:1.02rem; color:#0f3d2e;">${safeTitle}</h3>
          <p class="book-author" style="margin:0; font-size:0.86rem; color:#4b5e56; font-weight:600;">${safeAuthor}</p>
          <p class="book-summary" style="margin:0; font-size:0.84rem; color:#5e7068; line-height:1.55;">${safeSummary}</p>
          <div style="margin-top:auto; padding-top:6px; display:flex; gap:8px;">
            <a href="${readerUrl}" class="read-btn" style="
              flex:1;
              text-align:center;
              text-decoration:none;
              background:#0f3d2e;
              color:#ffffff;
              padding:9px 12px;
              border-radius:10px;
              font-weight:700;
              font-size:0.9rem;
              border:1px solid #c59b27;
            ">${hasProgress ? `استئناف (فصل ${chapterIndex + 1})` : "اقرأ الكتاب"}</a>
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
