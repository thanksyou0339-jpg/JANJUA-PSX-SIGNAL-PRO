
/* =========================================
   JANJUA PSX SIGNAL PRO
   FILE: portfolio.js
   Portfolio & Profit/Loss Management
========================================= */

const PSXPortfolio = (() => {

  // Get saved transactions
  function getTransactions() {
    return PSXStorage.getPortfolio();
  }

  // Save transactions
  function saveTransactions(transactions) {
    return PSXStorage.savePortfolio(transactions);
  }

  // Add BUY or SELL transaction
  function addTransaction(symbol, type, quantity, price) {

    symbol = String(symbol || "").trim().toUpperCase();

    type = String(type || "").trim().toUpperCase();

    quantity = Number(quantity);

    price = Number(price);

    if (!symbol) {
      throw new Error("شیئر کا نام درج کریں۔");
    }

    if (!/^[A-Z0-9._-]+$/.test(symbol)) {
      throw new Error("شیئر سمبل درست نہیں۔");
    }

    if (!["BUY", "SELL"].includes(type)) {
      throw new Error("ٹرانزیکشن کی قسم درست نہیں۔");
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error("شیئرز کی تعداد درست درج کریں۔");
    }

    if (!Number.isFinite(price) || price <= 0) {
      throw new Error("قیمت درست درج کریں۔");
    }

    const transactions = getTransactions();

    // Check available holdings before selling
    if (type === "SELL") {

      const holdings = calculateHoldings();

      const available = holdings[symbol]
        ? holdings[symbol].quantity
        : 0;

      if (quantity > available) {
        throw new Error(
          `آپ کے پاس صرف ${available} شیئر موجود ہیں۔`
        );
      }

    }

    const transaction = {

      id: (
        Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8)
      ),

      symbol,

      type,

      quantity,

      price,

      total: quantity * price,

      date: new Date().toISOString()

    };

    transactions.push(transaction);

    if (!saveTransactions(transactions)) {
      throw new Error("ٹرانزیکشن محفوظ نہیں ہو سکی۔");
    }

    return transaction;

  }

  // Calculate holdings using average cost method
  function calculateHoldings() {

    const transactions = getTransactions();

    const holdings = {};

    transactions.forEach(transaction => {

      const symbol = transaction.symbol;

      if (!holdings[symbol]) {

        holdings[symbol] = {

          symbol,

          quantity: 0,

          invested: 0,

          averagePrice: 0,

          realizedProfit: 0

        };

      }

      const item = holdings[symbol];

      if (transaction.type === "BUY") {

        item.quantity += transaction.quantity;

        item.invested +=
          transaction.quantity * transaction.price;

      }

      else if (transaction.type === "SELL") {

        if (item.quantity <= 0) {
          return;
        }

        const averagePrice = item.invested / item.quantity;

        const costOfSoldShares =
          averagePrice * transaction.quantity;

        const saleAmount =
          transaction.price * transaction.quantity;

        item.realizedProfit +=
          saleAmount - costOfSoldShares;

        item.quantity -= transaction.quantity;

        item.invested -= costOfSoldShares;

        if (item.quantity < 0.000001) {

          item.quantity = 0;

          item.invested = 0;

        }

      }

      item.averagePrice = item.quantity > 0
        ? item.invested / item.quantity
        : 0;

    });

    return holdings;

  }

  // Calculate complete portfolio summary
  function getSummary() {

    const holdings = calculateHoldings();

    let totalInvestment = 0;

    let totalMarketValue = 0;

    let realizedProfit = 0;

    let unrealizedProfit = 0;

    let totalQuantity = 0;

    const items = [];

    Object.values(holdings).forEach(item => {

      realizedProfit += item.realizedProfit;

      if (item.quantity <= 0) {
        return;
      }

      const latest = PSXData.getLatestPrice(item.symbol);

      const currentPrice = latest
        ? latest.close
        : null;

      const marketValue = currentPrice !== null
        ? item.quantity * currentPrice
        : null;

      const profit = marketValue !== null
        ? marketValue - item.invested
        : null;

      totalInvestment += item.invested;

      totalQuantity += item.quantity;

      if (marketValue !== null) {
        totalMarketValue += marketValue;
      }

      if (profit !== null) {
        unrealizedProfit += profit;
      }

      items.push({

        symbol: item.symbol,

        quantity: item.quantity,

        averagePrice: item.averagePrice,

        invested: item.invested,

        currentPrice,

        marketValue,

        profit,

        realizedProfit: item.realizedProfit

      });

    });

    return {

      totalInvestment,

      totalMarketValue,

      totalQuantity,

      realizedProfit,

      unrealizedProfit,

      totalProfit: realizedProfit + unrealizedProfit,

      items

    };

  }

  // Get all transaction records
  function getTransactionHistory() {

    return getTransactions().slice().reverse();

  }

  // Delete a transaction and recalculate holdings
  function deleteTransaction(id) {

    const transactions = getTransactions();

    const index = transactions.findIndex(
      item => item.id === id
    );

    if (index === -1) {
      throw new Error("ٹرانزیکشن نہیں ملی۔");
    }

    const updated = transactions.filter(
      item => item.id !== id
    );

    // Validate remaining transactions in chronological order
    const balances = {};

    updated.forEach(item => {

      if (!balances[item.symbol]) {
        balances[item.symbol] = 0;
      }

      if (item.type === "BUY") {
        balances[item.symbol] += item.quantity;
      }

      if (item.type === "SELL") {
        balances[item.symbol] -= item.quantity;
      }

    });

    const invalid = Object.values(balances).some(
      quantity => quantity < -0.000001
    );

    if (invalid) {
      throw new Error(
        "اس ٹرانزیکشن کو حذف کرنے سے فروخت کا ریکارڈ غلط ہو جائے گا۔"
      );
    }

    return saveTransactions(updated);

  }

  // Format PKR values
  function formatMoney(value) {

    if (
      value === null ||
      value === undefined ||
      !Number.isFinite(Number(value))
    ) {
      return "--";
    }

    return Number(value).toLocaleString("en-PK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

  }

  return {

    addTransaction,

    calculateHoldings,

    getSummary,

    getTransactionHistory,

    deleteTransaction,

    formatMoney

  };

})();

window.PSXPortfolio = PSXPortfolio;

