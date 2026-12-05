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
    return match ? match[0].replace(/\s+/g, "") : "مجلد";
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
      const prog = this.getProgress(book.id);
      const pageIdx = prog && typeof prog.chapterIndex === "number" ? prog.chapterIndex : 0;
      const hasProg = Boolean(prog && typeof prog.chapterIndex === "number" && prog.chapterIndex > 0);
      const url = `reader.html?id=${encodeURIComponent(book.id)}${hasProg ? `&p=${pageIdx}` : ""}`;

      const safeTitle = this.escapeHtml(book.title || "كتاب بدون عنوان");
      const safeAuthor = this.escapeHtml(book.author || "");
      const safeSummary = this.escapeHtml(book.summary || "");
      const safeCat = this.escapeHtml(this.getCategoryName(book.category));
      const safePart = this.escapeHtml(this.extractPartBadge(book.title || ""));

      const card = document.createElement("article");
      card.className = "book-card";
      card.style.cssText = `
        display: flex;
        flex-direction: column;
        background: #fffdf8;
        border: 1px solid rgba(14, 63, 47, 0.16);
        border-radius: 18px;
        overflow: hidden;
        box-shadow: 0 10px 24px rgba(7, 38, 28, 0.08);
      `;

      card.innerHTML = `
        <div style="
          position: relative;
          display: flex;
          min-height: 176px;
          background: linear-gradient(135deg, #062118 0%, #0e3f2f 60%, #175742 100%);
          color: #ffffff;
          border-bottom: 3px solid #d4af37;
        ">
          <div style="
            width: 18px;
            background: linear-gradient(180deg, #e2c04c 0%, #9c7614 50%, #e2c04c 100%);
            box-shadow: inset -2px 0 5px rgba(0, 0, 0, 0.35);
            flex-shrink: 0;
          "></div>

          <div style="
            flex: 1;
            padding: 16px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            border: 1px solid rgba(212, 175, 55, 0.25);
            margin: 8px 8px 8px 10px;
            border-radius: 12px;
          ">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <span style="
                background: rgba(212, 175, 55, 0.2);
                color: #f7e49e;
                border: 1px solid rgba(212, 175, 55, 0.55);
                padding: 2px 9px;
                border-radius: 999px;
                font-size: 0.74rem;
                font-weight: 700;
              ">${safeCat}</span>

              <span style="
                background: rgba(255, 255, 255, 0.12);
                color: #ffffff;
                border: 1px solid rgba(255, 255, 255, 0.25);
                padding: 2px 9px;
                border-radius: 999px;
                font-size: 0.74rem;
                font-weight: 800;
              ">${safePart}</span>
            </div>

            <div style="
              margin: 12px 0 6px;
              font-family: 'Amiri', 'Cairo', serif;
              font-size: 1.32rem;
              font-weight: 700;
              line-height: 1.45;
              text-align: center;
              color: #ffffff;
            ">${safeTitle}</div>

            <div style="
              text-align: center;
              font-size: 0.82rem;
              color: #f5e29c;
              font-weight: 600;
            ">${safeAuthor}</div>
          </div>
        </div>

        <div style="padding: 15px 16px 17px; display:flex; flex-direction:column; gap:10px; flex:1;">
          <p style="margin:0; font-size:0.84rem; color:#4f6158; line-height:1.6;">${safeSummary}</p>
          <div style="margin-top:auto; padding-top:6px;">
            <a href="${url}" style="
              display: block;
              text-align: center;
              text-decoration: none;
              background: linear-gradient(135deg, #092b20 0%, #0e3f2f 100%);
              color: #ffffff;
              padding: 10px 14px;
              border-radius: 11px;
              font-weight: 800;
              font-size: 0.9rem;
              border: 1px solid #d4af37;
              box-shadow: 0 4px 12px rgba(9, 43, 32, 0.16);
            ">${hasProg ? `استئناف القراءة (صفحة ${pageIdx + 1})` : "مطالعة الكتاب"}</a>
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
