
/* =========================================
   JANJUA PSX SIGNAL PRO
   FILE: fundamental.js
   Fundamental Analysis Engine
========================================= */

const PSXFundamental = (() => {

  // Check whether value is a valid number
  function validNumber(value) {
    return (
      value !== null &&
      value !== undefined &&
      value !== "" &&
      Number.isFinite(Number(value))
    );
  }

  // Get financial health score
  function analyze(data) {

    if (!data) {
      return {
        valid: false,
        score: null,
        rating: "NO DATA",
        message: "مالیاتی معلومات دستیاب نہیں۔"
      };
    }

    const eps = data.eps;
    const pe = data.pe;
    const debt = data.debt_equity;
    const revenueGrowth = data.revenue_growth;
    const profitGrowth = data.profit_growth;
    const dividendYield = data.dividend_yield;

    let score = 50;
    let availableFields = 0;

    const observations = [];

    // EPS Analysis
    if (validNumber(eps)) {

      availableFields++;

      if (Number(eps) > 0) {
        score += 10;
        observations.push("EPS مثبت ہے۔");
      } else {
        score -= 15;
        observations.push("EPS منفی ہے۔");
      }

    }

    // P/E Ratio Analysis
    if (validNumber(pe)) {

      availableFields++;

      if (Number(pe) > 0 && Number(pe) <= 15) {
        score += 15;
        observations.push("P/E مناسب سطح پر ہے۔");
      }

      else if (Number(pe) > 15 && Number(pe) <= 25) {
        score += 5;
        observations.push("P/E درمیانی سطح پر ہے۔");
      }

      else if (Number(pe) > 25) {
        score -= 5;
        observations.push("P/E نسبتاً زیادہ ہے۔");
      }

      else {
        score -= 10;
        observations.push("P/E منفی یا غیر معمولی ہے۔");
      }

    }

    // Debt to Equity Analysis
    if (validNumber(debt)) {

      availableFields++;

      if (Number(debt) < 0.5 && Number(debt) >= 0) {
        score += 10;
        observations.push("قرض کا تناسب کم ہے۔");
      }

      else if (Number(debt) <= 1) {
        score += 5;
        observations.push("قرض کا تناسب قابلِ توجہ ہے۔");
      }

      else {
        score -= 10;
        observations.push("قرض کا تناسب زیادہ ہے۔");
      }

    }

    // Revenue Growth
    if (validNumber(revenueGrowth)) {

      availableFields++;

      if (Number(revenueGrowth) > 15) {
        score += 10;
        observations.push("آمدنی میں اچھی گروتھ ہے۔");
      }

      else if (Number(revenueGrowth) > 0) {
        score += 5;
        observations.push("آمدنی میں اضافہ ہوا ہے۔");
      }

      else {
        score -= 10;
        observations.push("آمدنی میں کمی ہوئی ہے۔");
      }

    }

    // Profit Growth
    if (validNumber(profitGrowth)) {

      availableFields++;

      if (Number(profitGrowth) > 15) {
        score += 15;
        observations.push("منافع میں اچھی گروتھ ہے۔");
      }

      else if (Number(profitGrowth) > 0) {
        score += 5;
        observations.push("منافع میں اضافہ ہوا ہے۔");
      }

      else {
        score -= 10;
        observations.push("منافع میں کمی ہوئی ہے۔");
      }

    }

    // Dividend Yield
    if (validNumber(dividendYield)) {

      availableFields++;

      if (Number(dividendYield) >= 5) {
        score += 10;
        observations.push("ڈیویڈنڈ ییلڈ اچھی ہے۔");
      }

      else if (Number(dividendYield) > 0) {
        score += 5;
        observations.push("ڈیویڈنڈ دستیاب ہے۔");
      }

      else {
        observations.push("ڈیویڈنڈ دستیاب نہیں یا صفر ہے۔");
      }

    }

    score = Math.max(0, Math.min(100, score));

    let rating = "AVERAGE";

    if (score >= 75) {
      rating = "STRONG";
    }

    else if (score < 40) {
      rating = "WEAK";
    }

    return {

      valid: availableFields > 0,

      score,

      rating,

      availableFields,

      observations,

      eps,
      pe,
      debt_equity: debt,
      revenue_growth: revenueGrowth,
      profit_growth: profitGrowth,
      dividend_yield: dividendYield,

      message: availableFields
        ? "دستیاب مالیاتی معلومات کا تجزیہ مکمل ہے۔"
        : "مالیاتی معلومات ناکافی ہیں۔"

    };

  }

  // Format financial values
  function formatValue(value, suffix = "") {

    if (!validNumber(value)) {
      return "--";
    }

    return Number(value).toFixed(2) + suffix;

  }

  // Fundamental rating in Urdu
  function getRatingText(rating) {

    const ratings = {

      STRONG: "مالیاتی پوزیشن مضبوط",

      AVERAGE: "مالیاتی پوزیشن درمیانی",

      WEAK: "مالیاتی پوزیشن کمزور",

      "NO DATA": "ڈیٹا دستیاب نہیں"

    };

    return ratings[rating] || "نامعلوم";

  }

  return {

    analyze,

    formatValue,

    getRatingText

  };

})();

window.PSXFundamental = PSXFundamental;

