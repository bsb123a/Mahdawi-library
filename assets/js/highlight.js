const ReaderHighlight = {
  getStorageKey(bookId) {
    return `mahdawi_highlights_${bookId}`;
  },

  getHighlights(bookId) {
    try {
      const raw = localStorage.getItem(this.getStorageKey(bookId));
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  toggle(bookId, paraKey) {
    const list = this.getHighlights(bookId);
    const index = list.indexOf(paraKey);
    if (index > -1) {
      list.splice(index, 1);
    } else {
      list.push(paraKey);
    }
    localStorage.setItem(this.getStorageKey(bookId), JSON.stringify(list));
    return index === -1;
  },

  isHighlighted(bookId, paraKey) {
    return this.getHighlights(bookId).includes(paraKey);
  }
};
