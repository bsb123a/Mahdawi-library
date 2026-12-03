const EpubImporter = {
  parseRawTextToChapters(rawText, defaultChapterTitle = "الفصل الأول") {
    const cleaned = (rawText || "").replace(/\r\n/g, "\n").trim();
    if (!cleaned) return [];

    const blocks = cleaned.split(/\n(?=(?:الفصل|الباب|المبحث)\b[^\n]*)/g);
    const chapters = [];

    blocks.forEach((block, index) => {
      const lines = block
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length === 0) return;

      let title = `${defaultChapterTitle} (${index + 1})`;
      let paragraphs = lines;

      if (/^(الفصل|الباب|المبحث)\b/.test(lines[0])) {
        title = lines[0];
        paragraphs = lines.slice(1);
      }

      if (paragraphs.length === 0) {
        paragraphs = [title];
      }

      chapters.push({
        id: `ch-${index + 1}`,
        title,
        paragraphs
      });
    });

    return chapters;
  },

  async extractTextFromEpub(file) {
    const buffer = await file.arrayBuffer();
    const decoder = new TextDecoder("utf-8", { fatal: false });
    const raw = decoder.decode(buffer);

    const textMatches = raw.match(/<[^>]+>([^<]+)<\/[^>]+>/g) || [];
    const extracted = textMatches
      .map((tag) => tag.replace(/<[^>]+>/g, "").trim())
      .filter((txt) => txt.length > 25 && !/[{}();=<>]/.test(txt));

    return extracted.join("\n\n");
  }
};
