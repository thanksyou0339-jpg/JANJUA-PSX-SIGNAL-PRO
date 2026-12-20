
/* =========================================
   JANJUA PSX SIGNAL PRO
   FILE: app.js
   Main Application Controller
========================================= */

// Load all application files in dependency order
await import("./storage.js");
await import("./psx-data.js");
await import("./technical.js");
await import("./fundamental.js");
await import("./scanner.js");
await import("./portfolio.js");

const App = (() => {

  const $ = id => document.getElementById(id);

  let scanResults = [];

  // Format numbers
  function money(value) {

    if (value === null || value === undefined ||
        !Number.isFinite(Number(value))) {
      return "--";
    }

    return Number(value).toLocaleString("en-PK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

  }

  function percent(value) {

    if (value === null || value === undefined ||
        !Number.isFinite(Number(value))) {
      return "--";
    }

    return Number(value).toFixed(2) + "%";

  }

  // Safe HTML escaping
  function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);

  }

  // Signal styling
  function signalClass(signal) {

    if (signal === "BUY") return "signal-buy";
    if (signal === "SELL") return "signal-sell";

    return "signal-wait";

  }

  // Update dashboard statistics
  function updateDashboard(results = null) {

    const total = PSXData.getTotalStocks();

    $("totalStocks").textContent = total;

    if (results) {

      const stats = PSXScanner.getStatistics(results);

      $("buyCount").textContent = stats.buy;
      $("sellCount").textContent = stats.sell;
      $("waitCount").textContent = stats.wait;

    } else {

      const previous = PSXStorage.getLastScan();

      if (previous.length) {

        const stats = PSXScanner.getStatistics(previous);

        $("buyCount").textContent = stats.buy;
        $("sellCount").textContent = stats.sell;
        $("waitCount").textContent = stats.wait;

      } else {

        $("buyCount").textContent = "0";
        $("sellCount").textContent = "0";
        $("waitCount").textContent = "0";

      }

    }

    $("dataStatus").textContent =
      total > 0
        ? `${total} شیئرز کا ڈیٹا محفوظ ہے`
        : "ڈیٹا امپورٹ کریں";

  }

  // Import price CSV
  async function importPrices() {

    const file = $("priceFile").files[0];

    $("priceImportStatus").textContent = "ڈیٹا امپورٹ ہو رہا ہے...";

    try {

      const result = await PSXData.importPriceFile(file);

      $("priceImportStatus").textContent =
        `کامیابی! ${result.count} ریکارڈ محفوظ ہوگئے۔` +
        (result.errors.length
          ? ` غلط ریکارڈ: ${result.errors.length}`
          : "");

      updateDashboard();

    } catch (error) {

      $("priceImportStatus").textContent =
        "خرابی: " + error.message;

    }

  }

  // Import fundamental CSV
  async function importFundamentals() {

    const file = $("fundamentalFile").files[0];

    $("fundamentalImportStatus").textContent =
      "مالیاتی ڈیٹا امپورٹ ہو رہا ہے...";

    try {

      const result =
        await PSXData.importFundamentalFile(file);

      $("fundamentalImportStatus").textContent =
        `کامیابی! ${result.count} کمپنیوں کا ڈیٹا محفوظ ہوگیا۔` +
        (result.errors.length
          ? ` غلط ریکارڈ: ${result.errors.length}`
          : "");

    } catch (error) {

      $("fundamentalImportStatus").textContent =
        "خرابی: " + error.message;

    }

  }

  // Render scanner table
  function renderScanner(results) {

    const filter = $("signalFilter").value;

    const filtered =
      PSXScanner.filterResults(results, filter);

    const tbody = $("scannerResults");

    if (!filtered.length) {

      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-row">
            اس فلٹر کے مطابق کوئی ریکارڈ نہیں ملا۔
          </td>
        </tr>
      `;

      return;

    }

    tbody.innerHTML = filtered.map(item => {

      const changeClass =
        item.change > 0 ? "green" :
        item.change < 0 ? "red" : "";

      return `
        <tr>
          <td><strong>${escapeHTML(item.symbol)}</strong></td>

          <td>${money(item.price)}</td>

          <td class="${changeClass}">
            ${percent(item.change)}
          </td>

          <td class="${signalClass(item.signal)}">
            ${item.signal}
          </td>

          <td>${item.score ?? "--"}/100</td>

          <td>
            <button
              class="secondary-btn"
              data-stock="${escapeHTML(item.symbol)}"
              type="button">
              تفصیل
            </button>
          </td>
        </tr>
      `;

    }).join("");

    tbody.querySelectorAll("[data-stock]").forEach(button => {

      button.addEventListener("click", () => {
        showStockDetails(button.dataset.stock);
      });

    });

  }

  // Render best BUY candidates
  function renderBestBuys(results) {

    const candidates = PSXScanner.getBestBuys(results, 5);

    const container = $("bestBuyList");

    if (!candidates.length) {

      container.innerHTML = `
        <p class="empty-row">
          فی الحال کوئی واضح BUY امیدوار نہیں ملا۔
        </p>
      `;

      return;

    }

    container.innerHTML = candidates.map(item => `

      <div class="candidate-item">

        <div>
          <strong>${escapeHTML(item.symbol)}</strong>

          <div class="small-info">
            قیمت: ${money(item.price)}
            | اسکور: ${item.score}/100
          </div>

        </div>

        <button
          type="button"
          data-candidate="${escapeHTML(item.symbol)}">
          تفصیل دیکھیں
        </button>

      </div>

    `).join("");

    container.querySelectorAll("[data-candidate]").forEach(button => {

      button.addEventListener("click", () => {
        showStockDetails(button.dataset.candidate);
      });

    });

  }

  // Show selected stock details
  function showStockDetails(symbol) {

    const item = scanResults.find(
      result => result.symbol === symbol
    );

    const prices = PSXData.getStockPrices(symbol);

    if (!prices.length) {
      $("stockDetails").textContent = "شیئر کا ڈیٹا دستیاب نہیں۔";
      return;
    }

    const latest = prices[prices.length - 1];

    const technical = PSXTechnical.analyze(
      prices,
      $("scanMode").value
    );

    const fundamentalData = PSXData.getFundamentals(symbol);

    const fundamental =
      PSXFundamental.analyze(fundamentalData);

    const score = item ? item.score : "--";

    const signal = item ? item.signal : "WAIT";

    $("stockDetails").innerHTML = `

      <h3>${escapeHTML(symbol)}</h3>

      <div class="detail-grid">

        <div class="detail-item">
          <span>آخری دستیاب قیمت</span>
          <strong>${money(latest.close)}</strong>
        </div>

        <div class="detail-item">
          <span>سگنل</span>
          <strong class="${signalClass(signal)}">
            ${signal}
          </strong>
        </div>

        <div class="detail-item">
          <span>اسکور</span>
          <strong>${score}/100</strong>
        </div>

        <div class="detail-item">
          <span>RSI</span>
          <strong>${money(technical.rsi)}</strong>
        </div>

        <div class="detail-item">
          <span>EMA 9</span>
          <strong>${money(technical.ema9)}</strong>
        </div>

        <div class="detail-item">
          <span>EMA 21</span>
          <strong>${money(technical.ema21)}</strong>
        </div>

        <div class="detail-item">
          <span>EMA 50</span>
          <strong>${money(technical.ema50)}</strong>
        </div>

        <div class="detail-item">
          <span>مارکیٹ ٹرینڈ</span>
          <strong>${technical.trend}</strong>
        </div>

        <div class="detail-item">
          <span>تکنیکی اسکور</span>
          <strong>${technical.score}/100</strong>
        </div>

        <div class="detail-item">
          <span>بنیادی مالیاتی اسکور</span>
          <strong>
            ${fundamental.valid
              ? fundamental.score + "/100"
              : "ڈیٹا دستیاب نہیں"}
          </strong>
        </div>

        <div class="detail-item">
          <span>EPS</span>
          <strong>${money(fundamental.eps)}</strong>
        </div>

        <div class="detail-item">
          <span>P/E Ratio</span>
          <strong>${money(fundamental.pe)}</strong>
        </div>

        <div class="detail-item">
          <span>Dividend Yield</span>
          <strong>${percent(fundamental.dividend_yield)}</strong>
        </div>

        <div class="detail-item">
          <span>رسک لیول</span>
          <strong>${item ? item.risk : "--"}</strong>
        </div>

        <div class="detail-item">
          <span>Entry Price</span>
          <strong>${item ? money(item.entry) : "--"}</strong>
        </div>

        <div class="detail-item">
          <span>Stop Loss</span>
          <strong>${item ? money(item.stopLoss) : "--"}</strong>
        </div>

        <div class="detail-item">
          <span>Target 1</span>
          <strong>${item ? money(item.target1) : "--"}</strong>
        </div>

        <div class="detail-item">
          <span>Target 2</span>
          <strong>${item ? money(item.target2) : "--"}</strong>
        </div>

      </div>

      <p class="help-text">
        ${item
          ? escapeHTML(item.message)
          : "اس شیئر کا مکمل اسکین ابھی نہیں ہوا۔"}
      </p>

      <p class="help-text">
        آخری ڈیٹا تاریخ: ${escapeHTML(latest.date)}
      </p>

    `;

  }

  // Run complete stock scanner
  function runScanner() {

    const mode = $("scanMode").value;

    $("scanStatus").textContent =
      "تمام دستیاب شیئرز کا تجزیہ جاری ہے...";

    if (PSXData.getTotalStocks() === 0) {

      $("scanStatus").textContent =
        "پہلے قیمتوں والی CSV فائل امپورٹ کریں۔";

      return;

    }

    try {

      scanResults = PSXScanner.scanAll(mode);

      renderScanner(scanResults);

      renderBestBuys(scanResults);

      updateDashboard(scanResults);

      $("scanStatus").textContent =
        `اسکین مکمل! ${scanResults.length} شیئرز کا تجزیہ کیا گیا۔`;

    } catch (error) {

      $("scanStatus").textContent =
        "اسکین میں خرابی: " + error.message;

    }

  }

  // Refresh portfolio display
  function renderPortfolio() {

    const summary = PSXPortfolio.getSummary();

    $("portfolioInvestment").textContent =
      money(summary.totalInvestment);

    $("portfolioHoldings").textContent =
      money(summary.totalQuantity);

    const tbody = $("portfolioTable");

    const history = PSXPortfolio.getTransactionHistory();

    if (!history.length) {

      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="empty-row">
            ابھی کوئی ٹرانزیکشن نہیں۔
          </td>
        </tr>
      `;

      return;

    }

    tbody.innerHTML = history.map(item => `

      <tr>

        <td>${escapeHTML(item.symbol)}</td>

        <td class="${item.type === "BUY" ? "green" : "red"}">
          ${item.type}
        </td>

        <td>${money(item.quantity)}</td>

        <td>${money(item.price)}</td>

        <td>${new Date(item.date).toLocaleDateString("en-PK")}</td>

      </tr>

    `).join("");

  }

  // Add portfolio transaction
  function addPortfolioTransaction() {

    try {

      const transaction = PSXPortfolio.addTransaction(

        $("portfolioSymbol").value,

        $("portfolioType").value,

        $("portfolioQty").value,

        $("portfolioPrice").value

      );

      alert(
        `${transaction.symbol} کی ${transaction.type} ٹرانزیکشن محفوظ ہوگئی۔`
      );

      $("portfolioSymbol").value = "";
      $("portfolioQty").value = "";
      $("portfolioPrice").value = "";

      renderPortfolio();

    } catch (error) {

      alert(error.message);

    }

  }

  // Event listeners
  function bindEvents() {

    $("importPriceBtn").addEventListener(
      "click",
      importPrices
    );

    $("importFundamentalBtn").addEventListener(
      "click",
      importFundamentals
    );

    $("scanBtn").addEventListener(
      "click",
      runScanner
    );

    $("signalFilter").addEventListener(
      "change",
      () => renderScanner(scanResults)
    );

    $("addPortfolioBtn").addEventListener(
      "click",
      addPortfolioTransaction
    );

  }

  // Initialize application
  function init() {

    bindEvents();

    updateDashboard();

    renderPortfolio();

    const savedResults = PSXStorage.getLastScan();

    if (savedResults.length) {

      scanResults = savedResults;

      renderScanner(scanResults);

      renderBestBuys(scanResults);

    }

  }

  return {
    init,
    runScanner,
    showStockDetails,
    renderPortfolio
  };

})();

// Start application
document.addEventListener("DOMContentLoaded", () => {
  App.init();
});

window.PSXApp = App;

