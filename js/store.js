/* Shared data layer: localStorage-backed transactions + categories.
   Loaded on every page before the page-specific script. */
(function (global) {
  const TX_KEY = 'budget.transactions';
  const CAT_KEY = 'budget.categories';

  const DEFAULT_CATEGORIES = [
    { id: 'cat-salary', name: 'Salary', type: 'income', color: '#2e7d32' },
    { id: 'cat-freelance', name: 'Freelance', type: 'income', color: '#558b2f' },
    { id: 'cat-other-income', name: 'Other Income', type: 'income', color: '#00897b' },
    { id: 'cat-food', name: 'Food', type: 'expense', color: '#e64980' },
    { id: 'cat-transport', name: 'Transport', type: 'expense', color: '#f08c00' },
    { id: 'cat-housing', name: 'Housing', type: 'expense', color: '#5c7cfa' },
    { id: 'cat-utilities', name: 'Utilities', type: 'expense', color: '#7048e8' },
    { id: 'cat-entertainment', name: 'Entertainment', type: 'expense', color: '#12b886' },
    { id: 'cat-health', name: 'Health', type: 'expense', color: '#e03131' },
    { id: 'cat-shopping', name: 'Shopping', type: 'expense', color: '#1c7ed6' },
    { id: 'cat-other-expense', name: 'Other', type: 'expense', color: '#868e96' },
  ];

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.error('Failed to read ' + key, err);
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
    global.dispatchEvent(new CustomEvent('budget:change', { detail: { key } }));
  }

  function ensureSeeded() {
    if (localStorage.getItem(CAT_KEY) === null) {
      write(CAT_KEY, DEFAULT_CATEGORIES);
    }
    if (localStorage.getItem(TX_KEY) === null) {
      write(TX_KEY, []);
    }
  }

  ensureSeeded();

  const Store = {
    // Transactions
    getTransactions() {
      return read(TX_KEY, []);
    },
    addTransaction(tx) {
      const all = Store.getTransactions();
      all.push(Object.assign({ id: uid() }, tx));
      write(TX_KEY, all);
    },
    updateTransaction(id, patch) {
      const all = Store.getTransactions().map((t) =>
        t.id === id ? Object.assign({}, t, patch) : t
      );
      write(TX_KEY, all);
    },
    deleteTransaction(id) {
      const all = Store.getTransactions().filter((t) => t.id !== id);
      write(TX_KEY, all);
    },

    // Categories
    getCategories() {
      return read(CAT_KEY, DEFAULT_CATEGORIES);
    },
    addCategory(cat) {
      const all = Store.getCategories();
      const name = cat.name.trim();
      if (!name) throw new Error('Category name required');
      if (all.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
        throw new Error('A category with that name already exists');
      }
      all.push({
        id: 'cat-' + uid(),
        name,
        type: cat.type || 'expense',
        color: cat.color || '#868e96',
      });
      write(CAT_KEY, all);
    },
    deleteCategory(id) {
      const inUse = Store.getTransactions().some((t) => t.categoryId === id);
      if (inUse) {
        throw new Error('Cannot delete a category that has transactions. Reassign or delete those transactions first.');
      }
      const all = Store.getCategories().filter((c) => c.id !== id);
      write(CAT_KEY, all);
    },
    getCategory(id) {
      return Store.getCategories().find((c) => c.id === id);
    },

    // Helpers
    onChange(fn) {
      global.addEventListener('budget:change', fn);
      global.addEventListener('storage', fn);
    },
    formatCurrency(n) {
      const sign = n < 0 ? '-' : '';
      return sign + '$' + Math.abs(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    },
    monthKey(dateStr) {
      return dateStr.slice(0, 7); // YYYY-MM
    },
    monthLabel(monthKey) {
      const [y, m] = monthKey.split('-').map(Number);
      const d = new Date(y, m - 1, 1);
      return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
    },
  };

  global.Store = Store;

  // Custom-styled confirm dialog (native confirm() is unreliable across
  // browser automation/embedded contexts and doesn't match the app's theme).
  global.confirmDialog = function (message) {
    return new Promise((resolve) => {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML =
        '<div class="modal" role="alertdialog" aria-modal="true">' +
        '<h2>Please confirm</h2>' +
        '<p style="color:var(--text-secondary); font-size:14px;">' + message + '</p>' +
        '<div class="modal-actions">' +
        '<button type="button" class="btn-secondary" data-choice="cancel">Cancel</button>' +
        '<button type="button" class="btn-danger" data-choice="ok">Confirm</button>' +
        '</div></div>';
      document.body.appendChild(backdrop);

      function cleanup(result) {
        backdrop.remove();
        document.removeEventListener('keydown', onKey);
        resolve(result);
      }
      function onKey(e) {
        if (e.key === 'Escape') cleanup(false);
        if (e.key === 'Enter') cleanup(true);
      }
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) cleanup(false);
        const btn = e.target.closest('button[data-choice]');
        if (btn) cleanup(btn.dataset.choice === 'ok');
      });
      document.addEventListener('keydown', onKey);
      backdrop.querySelector('[data-choice="ok"]').focus();
    });
  };
})(window);
