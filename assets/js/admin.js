const AdminApp = {
  // يمكنك تغيير الرمز السري هنا قبل حفظ الملف
  pinCode: "2026",
  unlockedKey: "mahdawi_admin_unlocked",

  init() {
    this.checkLock();
    this.bindAuth();
    this.bindBookBuilder();
    this.bindBackupTools();
  },

  checkLock() {
    const isUnlocked = sessionStorage.getItem(this.unlockedKey) === "1";
    const lockBox = document.getElementById("admin-lock");
    const panelBox = document.getElementById("admin-panel");
    if (lockBox) lockBox.style.display = isUnlocked ? "none" : "block";
    if (panelBox) panelBox.style.display = isUnlocked ? "block" : "none";
  },

  bindAuth() {
    const form = document.getElementById("unlock-form");
    const input = document.getElementById("pin-input");
    const errEl = document.getElementById("pin-error");

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      if ((input?.value || "").trim() === this.pinCode) {
        sessionStorage.setItem(this.unlockedKey, "1");
        if (errEl) errEl.textContent = "";
        this.checkLock();
      } else if (errEl) {
        errEl.textContent = "الرمز غير صحيح.";
      }
    });
  },

  bindBookBuilder() {
    const epubInput = document.getElementById("epub-file-input");
    const rawTextArea = document.getElementById("raw-text-input");
    const generateBtn = document.getElementById("generate-book-btn");

    epubInput?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file || !rawTextArea) return;
      rawTextArea.value = "جاري استخراج النص...";
      try {
        const text = await EpubImporter.extractTextFromEpub(file);
        rawTextArea.value = text || "تعذر استخراج نص واضح، يمكنك لصق النص يدوياً هنا.";
      } catch {
        rawTextArea.value = "تعذر قراءة الملف، يمكنك لصق النص يدوياً هنا.";
      }
    });

    generateBtn?.addEventListener("click", () => {
      const id = (document.getElementById("book-id")?.value || "").trim();
      const title = (document.getElementById("book-title-input")?.value || "").trim();
      const author = (document.getElementById("book-author-input")?.value || "").trim();
      const category = (document.getElementById("book-category-input")?.value || "literature").trim();
      const summary = (document.getElementById("book-summary-input")?.value || "").trim();
      const rawText = rawTextArea?.value || "";

      if (!id || !title || !rawText.trim()) {
        alert("يرجى إدخال المعرف (ID بالإنجليزية)، عنوان الكتاب، ونص الكتاب.");
        return;
      }

      const chapters = EpubImporter.parseRawTextToChapters(rawText);
      const bookJsonObj = {
        id,
        title,
        author: author || "غير محدد",
        chapters
      };

      const indexEntryObj = {
        id,
        title,
        author: author || "غير محدد",
        category,
        cover: LIBRARY_CONFIG.paths.defaultCover,
        summary
      };

      const bookJsonStr = JSON.stringify(bookJsonObj, null, 2);
      const entryJsonStr = JSON.stringify(indexEntryObj, null, 2);

      const bookOut = document.getElementById("book-json-output");
      const entryOut = document.getElementById("index-entry-output");
      if (bookOut) bookOut.value = bookJsonStr;
      if (entryOut) entryOut.value = entryJsonStr;

      this.downloadFile(`${id}.json`, bookJsonStr, "application/json");
    });
  },

  bindBackupTools() {
    const exportBtn = document.getElementById("export-highlights-btn");
    const importInput = document.getElementById("import-highlights-input");
    const statusEl = document.getElementById("backup-status");

    exportBtn?.addEventListener("click", () => {
      const dump = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("mahdawi_")) {
          dump[key] = localStorage.getItem(key);
        }
      }
      this.downloadFile("mahdawi-backup.json", JSON.stringify(dump, null, 2), "application/json");
      if (statusEl) statusEl.textContent = "تم تصدير نسخة التظليل والإعدادات.";
    });

    importInput?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        Object.keys(data).forEach((k) => {
          if (k.startsWith("mahdawi_")) {
            localStorage.setItem(k, data[k]);
          }
        });
        if (statusEl) statusEl.textContent = "تمت استعادة التظليلات والإعدادات بنجاح.";
      } catch {
        if (statusEl) statusEl.textContent = "ملف النسخة الاحتياطية غير صالح.";
      }
    });
  },

  downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
};

document.addEventListener("DOMContentLoaded", () => AdminApp.init());
