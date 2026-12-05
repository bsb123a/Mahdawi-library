const LibrarySearch = {
  normalizePartQuery(str = "") {
    return String(str)
      .replace(/الجزء\s*/g, "ج")
      .replace(/\s*-\s*/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  },

  filterBooks(books, { query = "", category = "all" } = {}) {
    const cleanQuery = query.trim();
    const normQuery = this.normalizePartQuery(cleanQuery);

    return books.filter((book) => {
      const matchesCategory = category === "all" || book.category === category;
      if (!matchesCategory) return false;

      if (!cleanQuery) return true;

      const title = book.title || "";
      const normTitle = this.normalizePartQuery(title);

      if (typeof ArabicUtils !== "undefined" && typeof ArabicUtils.matches === "function") {
        return ArabicUtils.matches(title, cleanQuery) || ArabicUtils.matches(normTitle, normQuery);
      }

      return (
        title.toLowerCase().includes(cleanQuery.toLowerCase()) ||
        normTitle.toLowerCase().includes(normQuery.toLowerCase())
      );
    });
  }
};
