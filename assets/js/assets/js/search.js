const LibrarySearch = {
  filterBooks(books, { query = "", category = "all" } = {}) {
    return books.filter((book) => {
      const matchesCategory = category === "all" || book.category === category;
      if (!matchesCategory) return false;

      if (!query.trim()) return true;

      return (
        ArabicUtils.matches(book.title, query) ||
        ArabicUtils.matches(book.author, query) ||
        ArabicUtils.matches(book.summary, query)
      );
    });
  }
};
