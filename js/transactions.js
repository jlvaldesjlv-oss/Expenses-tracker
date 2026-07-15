(function () {
  const form = document.getElementById('tx-form');
  const idField = document.getElementById('tx-id');
  const typeField = document.getElementById('tx-type');
  const amountField = document.getElementById('tx-amount');
  const categoryField = document.getElementById('tx-category');
  const dateField = document.getElementById('tx-date');
  const noteField = document.getElementById('tx-note');
  const errorEl = document.getElementById('tx-error');
  const submitBtn = document.getElementById('tx-submit');
  const cancelBtn = document.getElementById('tx-cancel');
  const formTitle = document.getElementById('form-title');
  const monthFilter = document.getElementById('filter-month');
  const typeFilter = document.getElementById('filter-type');

  dateField.value = new Date().toISOString().slice(0, 10);

  function populateCategoryOptions() {
    const cats = Store.getCategories().filter((c) => c.type === typeField.value);
    const prev = categoryField.value;
    categoryField.innerHTML = cats.map((c) => '<option value="' + c.id + '">' + c.name + '</option>').join('');
    if (cats.some((c) => c.id === prev)) categoryField.value = prev;
  }

  typeField.addEventListener('change', populateCategoryOptions);

  function populateMonthFilter() {
    const txs = Store.getTransactions();
    const months = Array.from(new Set(txs.map((t) => Store.monthKey(t.date)))).sort().reverse();
    const prev = monthFilter.value;
    monthFilter.innerHTML =
      '<option value="all">All months</option>' +
      months.map((m) => '<option value="' + m + '">' + Store.monthLabel(m) + '</option>').join('');
    if (months.includes(prev)) monthFilter.value = prev;
  }

  function resetForm() {
    idField.value = '';
    form.reset();
    dateField.value = new Date().toISOString().slice(0, 10);
    populateCategoryOptions();
    formTitle.textContent = 'Add Transaction';
    submitBtn.textContent = 'Add Transaction';
    cancelBtn.classList.add('hidden');
    errorEl.textContent = '';
  }

  function startEdit(tx) {
    idField.value = tx.id;
    typeField.value = tx.type;
    populateCategoryOptions();
    amountField.value = tx.amount;
    categoryField.value = tx.categoryId;
    dateField.value = tx.date;
    noteField.value = tx.note || '';
    formTitle.textContent = 'Edit Transaction';
    submitBtn.textContent = 'Save Changes';
    cancelBtn.classList.remove('hidden');
    errorEl.textContent = '';
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  cancelBtn.addEventListener('click', resetForm);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    const amount = parseFloat(amountField.value);
    if (!amount || amount <= 0) {
      errorEl.textContent = 'Enter an amount greater than 0.';
      return;
    }
    if (!categoryField.value) {
      errorEl.textContent = 'Choose a category (create one on the Categories page if needed).';
      return;
    }
    const payload = {
      type: typeField.value,
      amount,
      categoryId: categoryField.value,
      date: dateField.value,
      note: noteField.value.trim(),
    };
    if (idField.value) {
      Store.updateTransaction(idField.value, payload);
    } else {
      Store.addTransaction(payload);
    }
    resetForm();
  });

  function renderStats(txs) {
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    document.getElementById('stat-balance').textContent = Store.formatCurrency(income - expense);
    document.getElementById('stat-balance').className = 'value ' + (income - expense >= 0 ? 'good' : 'critical');
    document.getElementById('stat-income').textContent = Store.formatCurrency(income);
    document.getElementById('stat-expense').textContent = Store.formatCurrency(expense);
  }

  function renderList() {
    const catById = Object.fromEntries(Store.getCategories().map((c) => [c.id, c]));
    const allTxs = Store.getTransactions();
    renderStats(allTxs);
    populateMonthFilter();

    let txs = [...allTxs];
    if (monthFilter.value !== 'all') txs = txs.filter((t) => Store.monthKey(t.date) === monthFilter.value);
    if (typeFilter.value !== 'all') txs = txs.filter((t) => t.type === typeFilter.value);
    txs.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

    const el = document.getElementById('tx-list');
    if (txs.length === 0) {
      el.innerHTML = '<div class="empty-state">No transactions match this filter.</div>';
      return;
    }

    el.innerHTML =
      '<table><thead><tr><th>Date</th><th>Category</th><th>Type</th><th>Note</th><th style="text-align:right">Amount</th><th></th></tr></thead><tbody>' +
      txs
        .map((t) => {
          const cat = catById[t.categoryId];
          const name = cat ? cat.name : 'Uncategorized';
          const swatch = cat ? cat.color : '#898781';
          return (
            '<tr data-id="' + t.id + '">' +
            '<td>' + t.date + '</td>' +
            '<td><span class="pill-dot" style="display:inline-block;background:' + swatch + '"></span> ' + name + '</td>' +
            '<td><span class="pill ' + t.type + '">' + t.type + '</span></td>' +
            '<td>' + (t.note ? escapeHtml(t.note) : '<span style="color:var(--text-muted)">—</span>') + '</td>' +
            '<td class="amount">' + (t.type === 'expense' ? '-' : '+') + Store.formatCurrency(t.amount) + '</td>' +
            '<td class="actions">' +
            '<button class="btn-secondary btn-small" data-action="edit">Edit</button> ' +
            '<button class="btn-danger btn-small" data-action="delete">Delete</button>' +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table>';
  }

  function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  document.getElementById('tx-list').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const row = btn.closest('tr');
    const id = row.getAttribute('data-id');
    if (btn.dataset.action === 'edit') {
      const tx = Store.getTransactions().find((t) => t.id === id);
      if (tx) startEdit(tx);
    } else if (btn.dataset.action === 'delete') {
      if (await confirmDialog('Delete this transaction? This cannot be undone.')) {
        Store.deleteTransaction(id);
      }
    }
  });

  monthFilter.addEventListener('change', renderList);
  typeFilter.addEventListener('change', renderList);

  populateCategoryOptions();
  Store.onChange(renderList);
  renderList();
})();
