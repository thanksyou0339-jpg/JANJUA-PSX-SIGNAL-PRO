
(async function () {
  "use strict";

  // Load all application modules
  try {
    await import("./storage.js");
    await import("./psx-data.js");
    await import("./technical.js");
    await import("./fundamental.js");
    await import("./scanner.js");
    await import("./portfolio.js");
  } catch (error) {
    console.error("Module loading error:", error);
    alert("ایپ کے ماڈیول لوڈ نہیں ہو سکے۔ براہ کرم دوبارہ کوشش کریں۔");
    return;
  }

  const $ = id => document.getElementById(id);

  const state = {
    results: [],
    selectedStock: null,
    scanMode: "both",
    signalFilter: "ALL"
  };

  // Safe text helper
  function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function number(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  function status(message, id = "scanStatus") {
    setText(id, message);
  }

  function showError(message) {
    console.error(message);
    status(message);
  }

  // Import price CSV
  function importPriceFile() {
    const input = $("priceFile");
    const file = input?.files?.[0];

    if (!file) {
      status("براہ کرم پہلے Price CSV فائل منتخب کریں۔", "priceImportStatus");
      return;
    }

    const reader = new FileReader();

    reader.onload = event => {
      try {
        const result = PSXData.importPriceCSV(event.target.result);

        if (result === false || result?.success === false) {
          throw new Error(result.message || "CSV import ناکام ہوگیا۔");
        }

        status("Price data کامیابی سے محفوظ ہوگیا۔", "priceImportStatus");
        updateDashboard();
      } catch (error) {
        status("Price CSV میں مسئلہ: " + error.message, "priceImportStatus");
      }
    };

    reader.onerror = () => {
      status("فائل پڑھنے میں مسئلہ پیش آیا۔", "priceImportStatus");
    };

    reader.readAsText(file);
  }

  // Import fundamental CSV
  function importFundamentalFile() {
    const input = $("fundamentalFile");
    const file = input?.files?.[0];

    if (!file) {
      status("براہ کرم Fundamental CSV فائل منتخب کریں۔", "fundamentalImportStatus");
      return;
    }

    const reader = new FileReader();

    reader.onload = event => {
      try {
        const result = PSXData.importFundamentalCSV(event.target.result);

        if (result === false || result?.success === false) {
          throw new Error(result.message || "Fundamental import ناکام ہوگیا۔");
        }

        status("Fundamental data کامیابی سے محفوظ ہوگیا۔", "fundamentalImportStatus");
        updateDashboard();
      } catch (error) {
        status("Fundamental CSV میں مسئلہ: " + error.message, "fundamentalImportStatus");
      }
    };

    reader.onerror = () => {
      status("فائل پڑھنے میں مسئلہ پیش آیا۔", "fundamentalImportStatus");
    };

    reader.readAsText(file);
  }

  // Run stock scanner
  function runScanner() {
    try {
      status("اسٹاک اسکین ہو رہے ہیں، انتظار کریں...");

      const mode = $("scanMode")?.value || "both";
      const filter = $("signalFilter")?.value || "ALL";

      state.scanMode = mode;
      state.signalFilter = filter;

      const results = PSXScanner.scan({
        mode: mode
      });

      state.results = Array.isArray(results) ? results : [];

      const filtered = filter === "ALL"
        ? state.results
        : state.results.filter(item =>
            String(item.signal || "").toUpperCase() === filter
          );

      renderResults(filtered);
      updateDashboard();

      status(
        state.results.length
          ? `${filtered.length} نتائج موصول ہوئے۔`
          : "اسکین مکمل: پہلے Price CSV ڈیٹا امپورٹ کریں۔"
      );
    } catch (error) {
      showError("Scanner Error: " + error.message);
    }
  }

  // Dashboard counters
  function updateDashboard() {
    const total = state.results.length;

    const buys = state.results.filter(
      item => String(item.signal).toUpperCase() === "BUY"
    ).length;

    const sells = state.results.filter(
      item => String(item.signal).toUpperCase() === "SELL"
    ).length;

    const waits = state.results.filter(
      item => String(item.signal).toUpperCase() === "WAIT"
    ).length;

    setText("totalStocks", total);
    setText("buyCount", buys);
    setText("sellCount", sells);
    setText("waitCount", waits);

    const data = PSXData.getAllStocks?.() || [];
    setText(
      "dataStatus",
      data.length ? "ڈیٹا دستیاب ہے" : "CSV ڈیٹا درکار ہے"
    );

    renderBestBuys();
    renderPortfolio();
  }

  // Scanner result cards
  function renderResults(results) {
    const container = $("scannerResults");
    if (!container) return;

    if (!results.length) {
      container.innerHTML =
        '<p class="empty-state">کوئی نتیجہ دستیاب نہیں۔ پہلے CSV ڈیٹا امپورٹ کریں۔</p>';
      return;
    }

    container.innerHTML = results.map(item => {
      const signal = String(item.signal || "WAIT").toUpperCase();
      const cls = signal.toLowerCase();

      return `
        <article class="stock-card">
          <div class="stock-card-header">
            <strong>${safe(item.symbol)}</strong>
            <span class="signal ${safe(cls)}">${safe(signal)}</span>
          </div>

          <p>قیمت: ${number(item.price).toFixed(2)}</p>
          <p>انٹری: ${number(item.entry).toFixed(2)}</p>
          <p>اسٹاپ لاس: ${number(item.stopLoss).toFixed(2)}</p>
          <p>ٹارگٹ: ${number(item.target).toFixed(2)}</p>
          <p>اسکور: ${number(item.score).toFixed(1)}</p>

          <button type="button" data-symbol="${safe(item.symbol)}">
            تفصیل دیکھیں
          </button>
        </article>
      `;
    }).join("");

    container.querySelectorAll("[data-symbol]").forEach(button => {
      button.addEventListener("click", () => {
        showStockDetails(button.dataset.symbol);
      });
    });
  }

  // Best BUY stocks
  function renderBestBuys() {
    const container = $("bestBuyList");
    if (!container) return;

    const buys = state.results
      .filter(item => String(item.signal).toUpperCase() === "BUY")
      .sort((a, b) => number(b.score) - number(a.score))
      .slice(0, 5);

    if (!buys.length) {
      container.innerHTML = "<p>فی الحال کوئی BUY اسٹاک نہیں ملا۔</p>";
      return;
    }

    container.innerHTML = buys.map(item => `
      <div class="best-buy-item">
        <strong>${safe(item.symbol)}</strong>
        <span>اسکور: ${number(item.score).toFixed(1)}</span>
      </div>
    `).join("");
  }

  // Stock details
  function showStockDetails(symbol) {
    const item = state.results.find(
      stock => stock.symbol === symbol
    );

    if (!item) return;

    state.selectedStock = item;

    const container = $("stockDetails");
    if (!container) return;

    container.innerHTML = `
      <h3>${safe(item.symbol)}</h3>
      <p>سگنل: ${safe(item.signal)}</p>
      <p>موجودہ قیمت: ${number(item.price).toFixed(2)}</p>
      <p>انٹری: ${number(item.entry).toFixed(2)}</p>
      <p>اسٹاپ لاس: ${number(item.stopLoss).toFixed(2)}</p>
      <p>ٹارگٹ: ${number(item.target).toFixed(2)}</p>
      <p>اسکور: ${number(item.score).toFixed(1)}</p>
      <p>رسک: ${safe(item.risk || "دستیاب نہیں")}</p>
    `;
  }

  // Portfolio
  function addPortfolioTransaction() {
    try {
      const symbol = $("portfolioSymbol")?.value?.trim().toUpperCase();
      const quantity = number($("portfolioQty")?.value);
      const price = number($("portfolioPrice")?.value);
      const type = $("portfolioType")?.value || "BUY";

      if (!symbol || quantity <= 0 || price <= 0) {
        alert("براہ کرم درست Symbol، Quantity اور Price درج کریں۔");
        return;
      }

      PSXPortfolio.addTransaction({
        symbol,
        quantity,
        price,
        type
      });

      $("portfolioQty").value = "";
      $("portfolioPrice").value = "";

      renderPortfolio();
    } catch (error) {
      alert("Portfolio Error: " + error.message);
    }
  }

  function renderPortfolio() {
    try {
      const summary = PSXPortfolio.getSummary();
      const holdings = PSXPortfolio.getHoldings();

      setText("portfolioInvestment", number(summary.investment).toFixed(2));
      setText("portfolioHoldings", holdings.length);

      const table = $("portfolioTable");
      if (!table) return;

      const body = table.tagName === "TBODY"
        ? table
        : table.querySelector("tbody");

      if (!body) return;

      body.innerHTML = holdings.map(item => `
        <tr>
          <td>${safe(item.symbol)}</td>
          <td>${number(item.quantity).toFixed(2)}</td>
          <td>${number(item.averagePrice).toFixed(2)}</td>
          <td>${number(item.investment).toFixed(2)}</td>
        </tr>
      `).join("");
    } catch (error) {
      console.error("Portfolio render error:", error);
    }
  }

  // Event listeners
  function setupEvents() {
    $("importPriceBtn")?.addEventListener("click", importPriceFile);
    $("importFundamentalBtn")?.addEventListener("click", importFundamentalFile);
    $("scanBtn")?.addEventListener("click", runScanner);
    $("addPortfolioBtn")?.addEventListener("click", addPortfolioTransaction);

    $("signalFilter")?.addEventListener("change", () => {
      const filter = $("signalFilter").value;
      const results = filter === "ALL"
        ? state.results
        : state.results.filter(item =>
            String(item.signal).toUpperCase() === filter
          );

      renderResults(results);
    });
  }

  // Start application
  function init() {
    setupEvents();
    updateDashboard();
    renderPortfolio();

    status("JANJUA PSX SIGNAL PRO تیار ہے۔ CSV ڈیٹا امپورٹ کریں۔");
  }

  // Public application interface
  window.PSXApp = {
    runScanner,
    updateDashboard,
    showStockDetails,
    renderPortfolio
  };

  // Service Worker registration
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", async () => {
      try {
        await navigator.serviceWorker.register("./sw.js");
        console.log("JANJUA PSX: Offline support activated.");
      } catch (error) {
        console.error("Service Worker registration failed:", error);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
