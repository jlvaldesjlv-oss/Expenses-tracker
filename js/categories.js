(function () {
  const form = document.getElementById('cat-form');
  const nameField = document.getElementById('cat-name');
  const typeField = document.getElementById('cat-type');
  const colorField = document.getElementById('cat-color');
  const errorEl = document.getElementById('cat-error');

  function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  function renderList() {
    const cats = Store.getCategories();
    const txs = Store.getTransactions();
    const countByCat = {};
    for (const t of txs) countByCat[t.categoryId] = (countByCat[t.categoryId] || 0) + 1;

    function itemHtml(c) {
      const count = countByCat[c.id] || 0;
      return (
        '<div class="cat-item" data-id="' + c.id + '">' +
        '<span class="cat-swatch" style="background:' + c.color + '"></span>' +
        '<div class="cat-info"><div class="cat-name">' + escapeHtml(c.name) + '</div>' +
        '<div class="cat-type">' + count + ' transaction' + (count === 1 ? '' : 's') + '</div></div>' +
        '<button class="btn-danger btn-small" data-action="delete" title="Delete category">Delete</button>' +
        '</div>'
      );
    }

    const expenseList = cats.filter((c) => c.type === 'expense');
    const incomeList = cats.filter((c) => c.type === 'income');

    document.getElementById('expense-cat-list').innerHTML =
      expenseList.length ? expenseList.map(itemHtml).join('') : '<div class="empty-state">No expense categories yet.</div>';
    document.getElementById('income-cat-list').innerHTML =
      incomeList.length ? incomeList.map(itemHtml).join('') : '<div class="empty-state">No income categories yet.</div>';
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    try {
      Store.addCategory({ name: nameField.value, type: typeField.value, color: colorField.value });
      form.reset();
      colorField.value = '#2a78d6';
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });

  document.body.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action="delete"]');
    if (!btn) return;
    const id = btn.closest('.cat-item').getAttribute('data-id');
    const cat = Store.getCategory(id);
    if (!(await confirmDialog('Delete category "' + (cat ? cat.name : '') + '"?'))) return;
    try {
      Store.deleteCategory(id);
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });

  Store.onChange(renderList);
  renderList();
})();
