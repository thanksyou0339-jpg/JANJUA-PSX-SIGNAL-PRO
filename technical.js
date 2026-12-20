
/* =========================================
   JANJUA PSX SIGNAL PRO
   FILE: technical.js
   Technical Analysis Engine
========================================= */

const PSXTechnical = (() => {

  // Calculate Exponential Moving Average
  function calculateEMA(values, period) {

    if (!Array.isArray(values) || values.length < period) {
      return null;
    }

    const multiplier = 2 / (period + 1);

    let ema = values
      .slice(0, period)
      .reduce((sum, value) => sum + value, 0) / period;

    for (let i = period; i < values.length; i++) {
      ema = (values[i] - ema) * multiplier + ema;
    }

    return ema;
  }

  // Calculate Relative Strength Index
  function calculateRSI(values, period = 14) {

    if (!Array.isArray(values) || values.length <= period) {
      return null;
    }

    let gains = 0;
    let losses = 0;

    const start = values.length - period;

    for (let i = start; i < values.length; i++) {

      const difference = values[i] - values[i - 1];

      if (difference > 0) {
        gains += difference;
      } else {
        losses += Math.abs(difference);
      }
    }

    const averageGain = gains / period;
    const averageLoss = losses / period;

    if (averageLoss === 0) {
      return averageGain === 0 ? 50 : 100;
    }

    const rs = averageGain / averageLoss;

    return 100 - (100 / (1 + rs));
  }

  // Calculate percentage price change
  function calculateChange(values) {

    if (!values || values.length < 2) {
      return null;
    }

    const previous = values[values.length - 2];
    const current = values[values.length - 1];

    if (!previous) {
      return null;
    }

    return ((current - previous) / previous) * 100;
  }

  // Calculate average volume
  function calculateAverageVolume(volumes, period = 20) {

    if (!Array.isArray(volumes) || volumes.length < period) {
      return null;
    }

    const recent = volumes.slice(-period);

    return recent.reduce((sum, value) => sum + value, 0) / period;
  }

  // Calculate current volume compared with average
  function calculateVolumeRatio(volumes, period = 20) {

    if (!Array.isArray(volumes) || volumes.length < period) {
      return null;
    }

    const average = calculateAverageVolume(volumes, period);
    const current = volumes[volumes.length - 1];

    if (!average || average <= 0) {
      return null;
    }

    return current / average;
  }

  // Determine trend
  function determineTrend(price, ema9, ema21, ema50) {

    if (ema9 === null || ema21 === null) {
      return "UNKNOWN";
    }

    if (
      ema9 > ema21 &&
      (ema50 === null || ema21 > ema50) &&
      price > ema9
    ) {
      return "BULLISH";
    }

    if (
      ema9 < ema21 &&
      (ema50 === null || ema21 < ema50) &&
      price < ema9
    ) {
      return "BEARISH";
    }

    return "SIDEWAYS";
  }

  // Complete technical analysis
  function analyze(prices, mode = "short") {

    if (!Array.isArray(prices) || prices.length < 22) {

      return {
        valid: false,
        message: "کم از کم 22 قیمتوں کا ریکارڈ درکار ہے۔"
      };

    }

    const closes = prices.map(item => Number(item.close));
    const volumes = prices.map(item => Number(item.volume));

    const currentPrice = closes[closes.length - 1];

    const ema9 = calculateEMA(closes, 9);
    const ema21 = calculateEMA(closes, 21);
    const ema50 = calculateEMA(closes, 50);

    const rsi = calculateRSI(closes, 14);

    const change = calculateChange(closes);

    const averageVolume = calculateAverageVolume(volumes, 20);

    const volumeRatio = calculateVolumeRatio(volumes, 20);

    const trend = determineTrend(
      currentPrice,
      ema9,
      ema21,
      ema50
    );

    let score = 50;

    // EMA trend score
    if (ema9 !== null && ema21 !== null) {

      if (ema9 > ema21) {
        score += 15;
      } else {
        score -= 15;
      }

    }

    if (ema50 !== null) {

      if (ema21 > ema50) {
        score += 10;
      } else {
        score -= 10;
      }

    }

    // RSI score
    if (rsi !== null) {

      if (rsi >= 50 && rsi <= 68) {
        score += 15;
      }

      else if (rsi >= 40 && rsi < 50) {
        score += 5;
      }

      else if (rsi > 70) {
        score -= 10;
      }

      else if (rsi < 30) {
        score -= 5;
      }

    }

    // Price momentum
    if (change !== null) {

      if (change > 0) {
        score += 10;
      }

      else if (change < 0) {
        score -= 10;
      }

    }

    // Volume confirmation
    if (volumeRatio !== null) {

      if (volumeRatio >= 1.5 && change > 0) {
        score += 10;
      }

      else if (volumeRatio >= 1.5 && change < 0) {
        score -= 10;
      }

    }

    score = Math.max(0, Math.min(100, score));

    let signal = "WAIT";

    if (
      score >= 70 &&
      trend === "BULLISH" &&
      rsi !== null &&
      rsi >= 50 &&
      rsi <= 70
    ) {
      signal = "BUY";
    }

    else if (
      score <= 30 &&
      trend === "BEARISH"
    ) {
      signal = "SELL";
    }

    return {

      valid: true,

      currentPrice,

      ema9,
      ema21,
      ema50,

      rsi,

      change,

      averageVolume,
      volumeRatio,

      trend,
      score,
      signal,

      mode,

      records: prices.length

    };

  }

  // Format numbers for display
  function formatNumber(value, decimals = 2) {

    if (
      value === null ||
      value === undefined ||
      !Number.isFinite(Number(value))
    ) {
      return "--";
    }

    return Number(value).toFixed(decimals);
  }

  return {

    calculateEMA,
    calculateRSI,
    calculateChange,
    calculateAverageVolume,
    calculateVolumeRatio,
    determineTrend,
    analyze,
    formatNumber

  };

})();

window.PSXTechnical = PSXTechnical;

