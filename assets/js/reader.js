const ReaderApp = {
  state: {
    bookId: null,
    bookData: null,
    chapterIndex: 0,
    fontSize: LIBRARY_CONFIG.readerDefaults.fontSize,
    theme: LIBRARY_CONFIG.readerDefaults.theme
  },

  async init() {
    const params = new URLSearchParams(window.location.search);
    this.state.bookId = params.get("id") || "sample";

    this.loadPreferences();
    this.applyPreferences();
    this.bindControls();

    await this.loadBook();
  },

  loadPreferences() {
    const savedSize = localStorage.getItem("mahdawi_font_size");
    const savedTheme = localStorage.getItem("mahdawi_theme");
    const savedChapter = localStorage.getItem(`mahdawi_progress_${this.state.bookId}`);

    if (savedSize) this.state.fontSize = parseInt(savedSize, 10);
    if (savedTheme) this.state.theme = savedTheme;
    if (savedChapter) this.state.chapterIndex = parseInt(savedChapter, 10);
  },

  applyPreferences() {
    document.body.className = `theme-${this.state.theme}`;
    const contentEl = document.getElementById("reader-content");
    if (contentEl) {
      contentEl.style.fontSize = `${this.state.fontSize}px`;
      contentEl.style.lineHeight = LIBRARY_CONFIG.readerDefaults.lineHeight;
    }
  },

  bindControls() {
    document.getElementById("font-inc")?.addEventListener("click", () => {
      if (this.state.fontSize < 32) {
        this.state.fontSize += 2;
        localStorage.setItem("mahdawi_font_size", this.state.fontSize);
        this.applyPreferences();
      }
    });

    document.getElementById("font-dec")?.addEventListener("click", () => {
      if (this.state.fontSize > 14) {
        this.state.fontSize -= 2;
        localStorage.setItem("mahdawi_font_size", this.state.fontSize);
        this.applyPreferences();
      }
    });

    document.querySelectorAll("[data-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.state.theme = btn.dataset.theme;
        localStorage.setItem("mahdawi_theme", this.state.theme);
        this.applyPreferences();
      });
    });

    document.getElementById("prev-chapter")?.addEventListener("click", () => {
      if (this.state.chapterIndex > 0) {
        this.goToChapter(this.state.chapterIndex - 1);
      }
    });

    document.getElementById("next-chapter")?.addEventListener("click", () => {
      if (this.state.bookData && this.state.chapterIndex < this.state.bookData.chapters.length - 1) {
        this.goToChapter(this.state.chapterIndex + 1);
      }
    });
  },

  async loadBook() {
    const contentEl = document.getElementById("reader-content");
    try {
      const url = `${LIBRARY_CONFIG.paths.bookDetailPrefix}${encodeURIComponent(this.state.bookId)}.json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("الكتاب غير موجود");
      this.state.bookData = await res.json();

      document.title = `${this.state.bookData.title} | ${LIBRARY_CONFIG.name}`;
      document.getElementById("book-title").textContent = this.state.bookData.title;
      document.getElementById("book-author").textContent = this.state.bookData.author;

      if (this.state.chapterIndex >= this.state.bookData.chapters.length) {
        this.state.chapterIndex = 0;
      }

      this.renderChapterSelect();
      this.renderChapter();
    } catch (err) {
      if (contentEl) {
        contentEl.innerHTML = `<p>تعذر تحميل محتوى الكتاب. تأكد من وجود ملف الكتاب في مجلد البيانات.</p>`;
      }
    }
  },

  renderChapterSelect() {
    const select = document.getElementById("chapter-select");
    if (!select || !this.state.bookData) return;

    select.innerHTML = this.state.bookData.chapters
      .map((ch, idx) => `<option value="${idx}">${ch.title}</option>`)
      .join("");

    select.value = this.state.chapterIndex;
    select.addEventListener("change", (e) => {
      this.goToChapter(parseInt(e.target.value, 10));
    });
  },

  goToChapter(index) {
    this.state.chapterIndex = index;
    localStorage.setItem(`mahdawi_progress_${this.state.bookId}`, index);
    const select = document.getElementById("chapter-select");
    if (select) select.value = index;
    this.renderChapter();
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  renderChapter() {
    const chapter = this.state.bookData.chapters[this.state.chapterIndex];
    const titleEl = document.getElementById("chapter-title");
    const contentEl = document.getElementById("reader-content");

    if (titleEl) titleEl.textContent = chapter.title;

    if (contentEl) {
      contentEl.innerHTML = chapter.paragraphs
        .map((text, pIdx) => {
          const paraKey = `${chapter.id}_p${pIdx}`;
          const active = ReaderHighlight.isHighlighted(this.state.bookId, paraKey) ? "highlighted" : "";
          return `<p class="${active}" data-key="${paraKey}" title="اضغط للتظليل">${text}</p>`;
        })
        .join("");

      contentEl.querySelectorAll("p").forEach((p) => {
        p.addEventListener("click", () => {
          const isNowHighlighted = ReaderHighlight.toggle(this.state.bookId, p.dataset.key);
          p.classList.toggle("highlighted", isNowHighlighted);
        });
      });
    }

    const prevBtn = document.getElementById("prev-chapter");
    const nextBtn = document.getElementById("next-chapter");
    if (prevBtn) prevBtn.disabled = this.state.chapterIndex === 0;
    if (nextBtn) nextBtn.disabled = this.state.chapterIndex >= this.state.bookData.chapters.length - 1;
  }
};

document.addEventListener("DOMContentLoaded", () => ReaderApp.init());
