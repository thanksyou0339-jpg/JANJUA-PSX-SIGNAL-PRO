
/* =========================================
   JANJUA PSX SIGNAL PRO
   FILE: psx-data.js
   CSV Import & Market Data Management
========================================= */

const PSXData = (() => {

  // Convert CSV text into rows
  function parseCSV(text) {

    const rows = [];
    let row = [];
    let cell = "";
    let insideQuotes = false;

    text = text.replace(/^\uFEFF/, "");

    for (let i = 0; i < text.length; i++) {

      const char = text[i];
      const next = text[i + 1];

      if (char === '"' && insideQuotes && next === '"') {
        cell += '"';
        i++;
      }

      else if (char === '"') {
        insideQuotes = !insideQuotes;
      }

      else if (char === "," && !insideQuotes) {
        row.push(cell.trim());
        cell = "";
      }

      else if ((char === "\n" || char === "\r") && !insideQuotes) {

        if (char === "\r" && next === "\n") {
          i++;
        }

        row.push(cell.trim());

        if (row.some(value => value !== "")) {
          rows.push(row);
        }

        row = [];
        cell = "";
      }

      else {
        cell += char;
      }
    }

    row.push(cell.trim());

    if (row.some(value => value !== "")) {
      rows.push(row);
    }

    if (rows.length < 2) {
      throw new Error("CSV فائل خالی ہے یا درست فارمیٹ میں نہیں۔");
    }

    const headers = rows[0].map(header =>
      header.trim().toLowerCase()
    );

    return rows.slice(1).map(values => {

      const item = {};

      headers.forEach((header, index) => {
        item[header] = values[index] ?? "";
      });

      return item;

    });
  }

  // Convert numeric values
  function number(value) {

    if (value === undefined || value === null || value === "") {
      return null;
    }

    const result = Number(
      String(value).replace(/,/g, "").replace(/%/g, "").trim()
    );

    return Number.isFinite(result) ? result : null;
  }

  // Validate price records
  function validatePriceRows(rows) {

    const required = [
      "symbol",
      "date",
      "open",
      "high",
      "low",
      "close",
      "volume"
    ];

    const errors = [];
    const valid = [];

    rows.forEach((row, index) => {

      const missing = required.filter(key =>
        row[key] === undefined || row[key] === ""
      );

      if (missing.length) {
        errors.push(`Row ${index + 2}: Missing ${missing.join(", ")}`);
        return;
      }

      const symbol = String(row.symbol).trim().toUpperCase();

      const date = String(row.date).trim();

      const open = number(row.open);
      const high = number(row.high);
      const low = number(row.low);
      const close = number(row.close);
      const volume = number(row.volume);

      if (!/^[A-Z0-9._-]+$/.test(symbol)) {
        errors.push(`Row ${index + 2}: Invalid symbol`);
        return;
      }

      if (
        open === null ||
        high === null ||
        low === null ||
        close === null ||
        volume === null
      ) {
        errors.push(`Row ${index + 2}: Invalid numeric value`);
        return;
      }

      if (
        open <= 0 ||
        high <= 0 ||
        low <= 0 ||
        close <= 0 ||
        volume < 0 ||
        high < Math.max(open, close, low) ||
        low > Math.min(open, close, high)
      ) {
        errors.push(`Row ${index + 2}: Invalid price or volume`);
        return;
      }

      if (Number.isNaN(Date.parse(date))) {
        errors.push(`Row ${index + 2}: Invalid date`);
        return;
      }

      valid.push({
        symbol,
        date,
        open,
        high,
        low,
        close,
        volume
      });

    });

    return {
      valid,
      errors
    };
  }

  // Validate fundamentals
  function validateFundamentalRows(rows) {

    const valid = [];
    const errors = [];

    rows.forEach((row, index) => {

      const symbol = String(row.symbol || "")
        .trim()
        .toUpperCase();

      if (!symbol) {
        errors.push(`Row ${index + 2}: Symbol missing`);
        return;
      }

      const eps = number(row.eps);
      const pe = number(row.pe);
      const debtEquity = number(row.debt_equity);
      const revenueGrowth = number(row.revenue_growth);
      const profitGrowth = number(row.profit_growth);
      const dividendYield = number(row.dividend_yield);

      if (
        [eps, pe, debtEquity, revenueGrowth, profitGrowth, dividendYield]
          .every(value => value === null)
      ) {
        errors.push(`Row ${index + 2}: No financial information`);
        return;
      }

      valid.push({
        symbol,
        eps,
        pe,
        debt_equity: debtEquity,
        revenue_growth: revenueGrowth,
        profit_growth: profitGrowth,
        dividend_yield: dividendYield
      });

    });

    return {
      valid,
      errors
    };
  }

  // Import price CSV
  async function importPriceFile(file) {

    if (!file) {
      throw new Error("براہ کرم قیمتوں کی CSV فائل منتخب کریں۔");
    }

    const text = await file.text();
    const rows = parseCSV(text);
    const result = validatePriceRows(rows);

    if (!result.valid.length) {
      throw new Error("کوئی درست قیمتوں کا ریکارڈ نہیں ملا۔");
    }

    const saved = PSXStorage.savePrices(result.valid);

    if (!saved) {
      throw new Error("ڈیٹا محفوظ نہیں ہو سکا۔");
    }

    return {
      count: result.valid.length,
      errors: result.errors,
      data: result.valid
    };
  }

  // Import fundamental CSV
  async function importFundamentalFile(file) {

    if (!file) {
      throw new Error("براہ کرم مالیاتی CSV فائل منتخب کریں۔");
    }

    const text = await file.text();
    const rows = parseCSV(text);
    const result = validateFundamentalRows(rows);

    if (!result.valid.length) {
      throw new Error("کوئی درست مالیاتی ریکارڈ نہیں ملا۔");
    }

    const saved = PSXStorage.saveFundamentals(result.valid);

    if (!saved) {
      throw new Error("مالیاتی ڈیٹا محفوظ نہیں ہو سکا۔");
    }

    return {
      count: result.valid.length,
      errors: result.errors,
      data: result.valid
    };
  }

  // Get all imported stock symbols
  function getSymbols() {

    const prices = PSXStorage.getPrices();

    return [
      ...new Set(
        prices.map(item => item.symbol)
      )
    ].sort();
  }

  // Get prices for one stock
  function getStockPrices(symbol) {

    symbol = String(symbol).toUpperCase();

    return PSXStorage.getPrices()
      .filter(item => item.symbol === symbol)
      .sort((a, b) =>
        new Date(a.date) - new Date(b.date)
      );
  }

  // Get latest price for one stock
  function getLatestPrice(symbol) {

    const prices = getStockPrices(symbol);

    return prices.length
      ? prices[prices.length - 1]
      : null;
  }

  // Get financial information
  function getFundamentals(symbol) {

    symbol = String(symbol).toUpperCase();

    return PSXStorage.getFundamentals()
      .find(item => item.symbol === symbol) || null;
  }

  // Get total imported stocks
  function getTotalStocks() {
    return getSymbols().length;
  }

  return {
    parseCSV,
    validatePriceRows,
    validateFundamentalRows,
    importPriceFile,
    importFundamentalFile,
    getSymbols,
    getStockPrices,
    getLatestPrice,
    getFundamentals,
    getTotalStocks
  };

})();

window.PSXData = PSXData;

