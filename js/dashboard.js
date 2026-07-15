(function () {
  const SERIES = ['--series-1', '--series-2', '--series-3', '--series-4', '--series-5', '--series-6', '--series-7', '--series-8'];

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  let pieChart, barChart;

  function render() {
    const txs = Store.getTransactions();
    const categories = Store.getCategories();
    const catById = Object.fromEntries(categories.map((c) => [c.id, c]));

    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const balance = income - expense;

    document.getElementById('stat-balance').textContent = Store.formatCurrency(balance);
    document.getElementById('stat-balance').className = 'value ' + (balance >= 0 ? 'good' : 'critical');
    document.getElementById('stat-income').textContent = Store.formatCurrency(income);
    document.getElementById('stat-expense').textContent = Store.formatCurrency(expense);
    document.getElementById('stat-count').textContent = txs.length;

    renderPie(txs, catById);
    renderBar(txs);
    renderRecent(txs, catById);
  }

  function renderPie(txs, catById) {
    const expenses = txs.filter((t) => t.type === 'expense');
    const totals = {};
    for (const t of expenses) {
      const key = t.categoryId;
      totals[key] = (totals[key] || 0) + t.amount;
    }
    let entries = Object.entries(totals)
      .map(([id, amount]) => ({ id, name: (catById[id] && catById[id].name) || 'Uncategorized', amount }))
      .sort((a, b) => b.amount - a.amount);

    const empty = document.getElementById('pie-empty');
    const canvas = document.getElementById('chart-pie');
    const legendEl = document.getElementById('pie-legend');

    if (entries.length === 0) {
      empty.classList.remove('hidden');
      canvas.classList.add('hidden');
      legendEl.innerHTML = '';
      if (pieChart) { pieChart.destroy(); pieChart = null; }
      return;
    }
    empty.classList.add('hidden');
    canvas.classList.remove('hidden');

    // Fold anything past the 8-slot categorical palette into "Other".
    if (entries.length > 8) {
      const top = entries.slice(0, 7);
      const rest = entries.slice(7).reduce((s, e) => s + e.amount, 0);
      entries = top.concat([{ id: 'other', name: 'Other', amount: rest }]);
    }

    const colors = entries.map((_, i) => cssVar(SERIES[i % SERIES.length]));
    const total = entries.reduce((s, e) => s + e.amount, 0);

    if (pieChart) pieChart.destroy();
    pieChart = new Chart(canvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: entries.map((e) => e.name),
        datasets: [{ data: entries.map((e) => e.amount), backgroundColor: colors, borderWidth: 2, borderColor: cssVar('--surface-1') }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const pct = ((ctx.parsed / total) * 100).toFixed(1);
                return ctx.label + ': ' + Store.formatCurrency(ctx.parsed) + ' (' + pct + '%)';
              },
            },
          },
        },
      },
    });

    legendEl.innerHTML = entries
      .map((e, i) => {
        const pct = ((e.amount / total) * 100).toFixed(0);
        return '<span class="legend-item"><span class="legend-swatch" style="background:' + colors[i] + '"></span>' +
          e.name + ' — ' + pct + '%</span>';
      })
      .join('');
  }

  function renderBar(txs) {
    const empty = document.getElementById('bar-empty');
    const canvas = document.getElementById('chart-bar');
    const legendEl = document.getElementById('bar-legend');

    if (txs.length === 0) {
      empty.classList.remove('hidden');
      canvas.classList.add('hidden');
      legendEl.innerHTML = '';
      if (barChart) { barChart.destroy(); barChart = null; }
      return;
    }
    empty.classList.add('hidden');
    canvas.classList.remove('hidden');

    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
    }

    const incomeByMonth = Object.fromEntries(months.map((m) => [m, 0]));
    const expenseByMonth = Object.fromEntries(months.map((m) => [m, 0]));
    for (const t of txs) {
      const mk = Store.monthKey(t.date);
      if (t.type === 'income' && mk in incomeByMonth) incomeByMonth[mk] += t.amount;
      if (t.type === 'expense' && mk in expenseByMonth) expenseByMonth[mk] += t.amount;
    }

    const incomeColor = cssVar('--good');
    const expenseColor = cssVar('--critical');

    if (barChart) barChart.destroy();
    barChart = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: months.map(Store.monthLabel),
        datasets: [
          { label: 'Income', data: months.map((m) => incomeByMonth[m]), backgroundColor: incomeColor, borderRadius: 4, maxBarThickness: 28 },
          { label: 'Expenses', data: months.map((m) => expenseByMonth[m]), backgroundColor: expenseColor, borderRadius: 4, maxBarThickness: 28 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => ctx.dataset.label + ': ' + Store.formatCurrency(ctx.parsed.y) } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: cssVar('--text-muted') } },
          y: { grid: { color: cssVar('--gridline') }, ticks: { color: cssVar('--text-muted') }, beginAtZero: true },
        },
      },
    });

    legendEl.innerHTML =
      '<span class="legend-item"><span class="legend-swatch" style="background:' + incomeColor + '"></span>Income</span>' +
      '<span class="legend-item"><span class="legend-swatch" style="background:' + expenseColor + '"></span>Expenses</span>';
  }

  function renderRecent(txs, catById) {
    const el = document.getElementById('recent-list');
    const recent = [...txs].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 8);
    if (recent.length === 0) {
      el.innerHTML = '<div class="empty-state">No transactions yet. <a href="transactions.html">Add your first one.</a></div>';
      return;
    }
    el.innerHTML =
      '<table><thead><tr><th>Date</th><th>Category</th><th>Type</th><th style="text-align:right">Amount</th></tr></thead><tbody>' +
      recent
        .map((t) => {
          const cat = catById[t.categoryId];
          const name = cat ? cat.name : 'Uncategorized';
          const swatch = cat ? cat.color : '#898781';
          return (
            '<tr><td>' + t.date + '</td>' +
            '<td><span class="pill-dot" style="display:inline-block;background:' + swatch + '"></span> ' + name + '</td>' +
            '<td><span class="pill ' + t.type + '">' + t.type + '</span></td>' +
            '<td class="amount">' + (t.type === 'expense' ? '-' : '+') + Store.formatCurrency(t.amount) + '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table>';
  }

  Store.onChange(render);
  render();
})();
