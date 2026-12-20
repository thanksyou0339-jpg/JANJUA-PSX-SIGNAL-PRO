
/* =========================================
   JANJUA PSX SIGNAL PRO
   FILE: storage.js
   Local Data Storage Management
========================================= */

const PSXStorage = (() => {

  const KEYS = {
    prices: "janjuaPSX_prices",
    fundamentals: "janjuaPSX_fundamentals",
    portfolio: "janjuaPSX_portfolio",
    lastScan: "janjuaPSX_lastScan"
  };

  // Save data safely
  function save(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error("Storage save error:", error);
      return false;
    }
  }

  // Read saved data
  function load(key, fallback = null) {
    try {
      const value = localStorage.getItem(key);

      if (value === null) {
        return fallback;
      }

      return JSON.parse(value);

    } catch (error) {
      console.error("Storage read error:", error);
      return fallback;
    }
  }

  // Remove selected data
  function remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error("Storage remove error:", error);
      return false;
    }
  }

  // Price data
  function savePrices(data) {
    return save(KEYS.prices, data);
  }

  function getPrices() {
    return load(KEYS.prices, []);
  }

  // Fundamental data
  function saveFundamentals(data) {
    return save(KEYS.fundamentals, data);
  }

  function getFundamentals() {
    return load(KEYS.fundamentals, []);
  }

  // Portfolio data
  function savePortfolio(data) {
    return save(KEYS.portfolio, data);
  }

  function getPortfolio() {
    return load(KEYS.portfolio, []);
  }

  // Scanner results
  function saveLastScan(data) {
    return save(KEYS.lastScan, data);
  }

  function getLastScan() {
    return load(KEYS.lastScan, []);
  }

  // Clear all app data
  function clearAll() {
    Object.values(KEYS).forEach(key => remove(key));
  }

  // Storage information
  function getStorageInfo() {
    let total = 0;

    Object.values(KEYS).forEach(key => {
      const value = localStorage.getItem(key);
      if (value) {
        total += value.length;
      }
    });

    return {
      characters: total,
      approximateKB: (total * 2 / 1024).toFixed(2)
    };
  }

  return {
    save,
    load,
    remove,
    savePrices,
    getPrices,
    saveFundamentals,
    getFundamentals,
    savePortfolio,
    getPortfolio,
    saveLastScan,
    getLastScan,
    clearAll,
    getStorageInfo
  };

})();

window.PSXStorage = PSXStorage;

