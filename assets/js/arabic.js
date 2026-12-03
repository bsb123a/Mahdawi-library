const ArabicUtils = {
  normalize(text) {
    if (!text) return "";
    return text
      .toString()
      .toLowerCase()
      // إزالة التشكيل والمد
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      // توحيد الألف
      .replace(/[أإآ]/g, "ا")
      // توحيد الياء والألف المقصورة
      .replace(/ى/g, "ي")
      // توحيد التاء المربوطة والهاء
      .replace(/ة/g, "ه")
      // إزالة المسافات الزائدة
      .replace(/\s+/g, " ")
      .trim();
  },

  matches(sourceText, query) {
    const cleanSource = this.normalize(sourceText);
    const cleanQuery = this.normalize(query);
    if (!cleanQuery) return true;
    return cleanSource.includes(cleanQuery);
  }
};
