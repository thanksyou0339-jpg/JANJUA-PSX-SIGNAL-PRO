
/* =========================================
   JANJUA PSX SIGNAL PRO
   FILE: scanner.js
   Complete Stock Scanner
========================================= */

const PSXScanner = (() => {

  // Round number
  function round(value, decimals = 2) {
    if (value === null || !Number.isFinite(Number(value))) {
      return null;
    }

    return Number(Number(value).toFixed(decimals));
  }

  // Calculate entry, stop loss and targets
  function calculateTradeLevels(price, signal, trend) {

    if (!Number.isFinite(price) || price <= 0) {
      return {
        entry: null,
        stopLoss: null,
        target1: null,
        target2: null
      };
    }

    if (signal !== "BUY") {
      return {
        entry: null,
        stopLoss: null,
        target1: null,
        target2: null
      };
    }

    const riskPercent = trend === "BULLISH" ? 3 : 2;

    const stopLoss = price * (1 - riskPercent / 100);

    const risk = price - stopLoss;

    return {
      entry: round(price),
      stopLoss: round(stopLoss),
      target1: round(price + risk * 1.5),
      target2: round(price + risk * 2.5)
    };
  }

  // Analyze one stock
  function analyzeStock(symbol, mode = "both") {

    const prices = PSXData.getStockPrices(symbol);

    if (!prices || prices.length < 22) {
      return {
        symbol,
        valid: false,
        signal: "WAIT",
        message: "تکنیکی تجزیے کے لیے ڈیٹا ناکافی ہے۔"
      };
    }

    const technical = PSXTechnical.analyze(prices, mode);

    if (!technical.valid) {
      return {
        symbol,
        valid: false,
        signal: "WAIT",
        message: technical.message
      };
    }

    const fundamentalData = PSXData.getFundamentals(symbol);

    const fundamental = PSXFundamental.analyze(fundamentalData);

    // Technical analysis gets 70% weight
    // Fundamental analysis gets 30% weight
    let combinedScore = technical.score;

    if (fundamental.valid) {
      combinedScore =
        technical.score * 0.70 +
        fundamental.score * 0.30;
    }

    combinedScore = Math.max(
      0,
      Math.min(100, Math.round(combinedScore))
    );

    let signal = "WAIT";

    // BUY condition
    if (
      technical.signal === "BUY" &&
      combinedScore >= 65 &&
      technical.trend === "BULLISH"
    ) {
      signal = "BUY";
    }

    // SELL condition
    else if (
      technical.signal === "SELL" &&
      combinedScore <= 35 &&
      technical.trend === "BEARISH"
    ) {
      signal = "SELL";
    }

    // Trade levels
    const tradeLevels = calculateTradeLevels(
      technical.currentPrice,
      signal,
      technical.trend
    );

    let risk = "MEDIUM";

    if (
      technical.rsi !== null &&
      technical.rsi > 70
    ) {
      risk = "HIGH";
    }

    if (
      technical.rsi !== null &&
      technical.rsi < 30
    ) {
      risk = "HIGH";
    }

    if (
      fundamental.valid &&
      fundamental.rating === "WEAK"
    ) {
      risk = "HIGH";
    }

    return {

      symbol,

      valid: true,

      signal,

      score: combinedScore,

      price: technical.currentPrice,

      change: technical.change,

      rsi: technical.rsi,

      ema9: technical.ema9,

      ema21: technical.ema21,

      ema50: technical.ema50,

      trend: technical.trend,

      volumeRatio: technical.volumeRatio,

      technicalScore: technical.score,

      fundamentalScore: fundamental.valid
        ? fundamental.score
        : null,

      fundamentalRating: fundamental.rating,

      fundamentalAvailable: fundamental.valid,

      risk,

      entry: tradeLevels.entry,

      stopLoss: tradeLevels.stopLoss,

      target1: tradeLevels.target1,

      target2: tradeLevels.target2,

      analysisMode: mode,

      message: signal === "BUY"
        ? "خرید کا ممکنہ سگنل ملا ہے۔"
        : signal === "SELL"
          ? "فروخت کا ممکنہ سگنل ملا ہے۔"
          : "فی الحال واضح ٹریڈنگ موقع نہیں۔"

    };

  }

  // Scan all available stocks
  function scanAll(mode = "both") {

    const symbols = PSXData.getSymbols();

    const results = [];

    symbols.forEach(symbol => {

      try {

        const result = analyzeStock(symbol, mode);

        results.push(result);

      } catch (error) {

        console.error(
          "Scanner error for " + symbol,
          error
        );

      }

    });

    // Highest score first
    results.sort((a, b) => b.score - a.score);

    PSXStorage.saveLastScan(results);

    return results;

  }

  // Filter results
  function filterResults(results, filter = "ALL") {

    if (filter === "ALL") {
      return results;
    }

    return results.filter(item =>
      item.signal === filter
    );

  }

  // Get best BUY candidates
  function getBestBuys(results, limit = 5) {

    return results
      .filter(item =>
        item.valid &&
        item.signal === "BUY"
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

  }

  // Get long term watchlist
  function getWatchlist(results, limit = 10) {

    return results
      .filter(item =>
        item.valid &&
        item.score >= 55
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

  }

  // Get scanner statistics
  function getStatistics(results) {

    return {

      total: results.length,

      buy: results.filter(
        item => item.signal === "BUY"
      ).length,

      sell: results.filter(
        item => item.signal === "SELL"
      ).length,

      wait: results.filter(
        item => item.signal === "WAIT"
      ).length,

      invalid: results.filter(
        item => !item.valid
      ).length

    };

  }

  return {

    analyzeStock,

    scanAll,

    filterResults,

    getBestBuys,

    getWatchlist,

    getStatistics,

    calculateTradeLevels

  };

})();

window.PSXScanner = PSXScanner;

