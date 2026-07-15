(function () {
  const monthField = document.getElementById('export-month');
  const typeField = document.getElementById('export-type');
  const btn = document.getElementById('export-btn');
  const errorEl = document.getElementById('export-error');

  function populateMonths() {
    const txs = Store.getTransactions();
    const months = Array.from(new Set(txs.map((t) => Store.monthKey(t.date)))).sort().reverse();
    const prev = monthField.value;
    monthField.innerHTML =
      '<option value="all">All months</option>' +
      months.map((m) => '<option value="' + m + '">' + Store.monthLabel(m) + '</option>').join('');
    if (months.includes(prev)) monthField.value = prev;
  }

  function filteredTxs() {
    const catById = Object.fromEntries(Store.getCategories().map((c) => [c.id, c]));
    let txs = Store.getTransactions().map((t) => ({
      ...t,
      categoryName: (catById[t.categoryId] && catById[t.categoryId].name) || 'Uncategorized',
    }));
    if (monthField.value !== 'all') txs = txs.filter((t) => Store.monthKey(t.date) === monthField.value);
    if (typeField.value !== 'all') txs = txs.filter((t) => t.type === typeField.value);
    txs.sort((a, b) => a.date.localeCompare(b.date));
    return txs;
  }

  function csvEscape(value) {
    const s = String(value ?? '');
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function toCsv(txs) {
    const header = ['Date', 'Type', 'Category', 'Amount', 'Note'];
    const rows = txs.map((t) => [t.date, t.type, t.categoryName, t.amount.toFixed(2), t.note || '']);
    return [header, ...rows].map((r) => r.map(csvEscape).join(',')).join('\r\n');
  }

  function renderPreview() {
    populateMonths();
    const txs = filteredTxs();
    document.getElementById('preview-count').textContent = txs.length;
    const el = document.getElementById('export-preview');
    if (txs.length === 0) {
      el.innerHTML = '<div class="empty-state">No transactions match this filter.</div>';
      return;
    }
    const preview = txs.slice(0, 10);
    el.innerHTML =
      '<table><thead><tr><th>Date</th><th>Type</th><th>Category</th><th style="text-align:right">Amount</th><th>Note</th></tr></thead><tbody>' +
      preview
        .map(
          (t) =>
            '<tr><td>' + t.date + '</td><td><span class="pill ' + t.type + '">' + t.type + '</span></td><td>' +
            t.categoryName + '</td><td class="amount">' + (t.type === 'expense' ? '-' : '+') + Store.formatCurrency(t.amount) +
            '</td><td>' + (t.note ? escapeHtml(t.note) : '') + '</td></tr>'
        )
        .join('') +
      '</tbody></table>' +
      (txs.length > 10 ? '<p style="color:var(--text-muted); font-size:13px; margin-top:10px;">Showing first 10 of ' + txs.length + ' records. The full set is included in the download.</p>' : '');
  }

  function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  btn.addEventListener('click', () => {
    errorEl.textContent = '';
    const txs = filteredTxs();
    if (txs.length === 0) {
      errorEl.textContent = 'No transactions to export for this filter.';
      return;
    }
    const csv = toCsv(txs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const scope = monthField.value === 'all' ? 'all' : monthField.value;
    a.href = url;
    a.download = 'transactions-' + scope + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  monthField.addEventListener('change', renderPreview);
  typeField.addEventListener('change', renderPreview);

  Store.onChange(renderPreview);
  renderPreview();
})();
