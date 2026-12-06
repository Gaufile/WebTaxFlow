const user = requireAuth();
let currentQuarter = 'Q4';
let currentExpenseRecords = [];

window.onload = function() {
  if (!user) return;
  document.getElementById('expenseDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('expenseQuarter').value = currentQuarter;
  loadExpenses();
};

document.getElementById('expenseQuarter').addEventListener('change', function(e) {
  currentQuarter = e.target.value;
  cancelExpenseEdit();
  loadExpenses();
});

function loadExpenses() {
  fetch(`api.php?action=records&user_id=${user.userId}&type=expense&quarter=${currentQuarter}`)
    .then(res => res.json())
    .then(data => {
      currentExpenseRecords = Array.isArray(data) ? data : [];
      renderExpenses(currentExpenseRecords);
    })
    .catch(err => console.error("Error loading expenses:", err));
}

function renderExpenses(records) {
  const tbody = document.getElementById('expenseTableBody');
  const emptyNotice = document.getElementById('emptyExpenseNotice');
  let total = 0;

  tbody.innerHTML = '';
  if (!records || records.length === 0) {
    emptyNotice.style.display = 'block';
  } else {
    emptyNotice.style.display = 'none';
  }

  const rows = (records || []).map(r => {
    const amountVal = parseFloat(r.amount);
    total += amountVal;
    return `
      <tr>
        <td>${escapeHtml(r.date)}</td>
        <td>${escapeHtml(r.description)}</td>
        <td style="text-align: right; font-family: monospace;">₱ ${amountVal.toFixed(2)}</td>
        <td>
          <button class="btn-edit" title="Edit" onclick="startEditExpense(${r.id})">✎</button>
          <button class="btn-delete" title="Delete" onclick="deleteExpense(${r.id})">✖</button>
        </td>
      </tr>
    `;
  }).join('');

  tbody.innerHTML = rows;
  document.getElementById('totalExpenseBadge').innerText = 'Total: ₱ ' + total.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

function startEditExpense(id) {
  const record = currentExpenseRecords.find(r => parseInt(r.id) === parseInt(id));
  if (!record) return;

  document.getElementById('editExpenseId').value = record.id;
  document.getElementById('expenseQuarter').value = record.quarter;
  document.getElementById('expenseDate').value = record.date;
  document.getElementById('expenseDesc').value = record.description;
  document.getElementById('expenseAmount').value = record.amount;

  document.getElementById('btnExpenseSubmit').innerText = "Update Expense";
  document.getElementById('btnCancelExpenseEdit').style.display = "block";
}

function cancelExpenseEdit() {
  document.getElementById('editExpenseId').value = '';
  document.getElementById('expenseDesc').value = '';
  document.getElementById('expenseAmount').value = '';
  document.getElementById('expenseDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('btnExpenseSubmit').innerText = "Save Expense";
  document.getElementById('btnCancelExpenseEdit').style.display = "none";
}

document.getElementById('expenseForm').addEventListener('submit', function(e) {
  e.preventDefault();

  const editId = document.getElementById('editExpenseId').value;
  const quarter = document.getElementById('expenseQuarter').value;
  const date = document.getElementById('expenseDate').value;
  const desc = document.getElementById('expenseDesc').value.trim();
  const amount = parseFloat(document.getElementById('expenseAmount').value);

  if (!date || !desc || isNaN(amount) || amount <= 0) return;

  const isEditing = Boolean(editId);
  const method = isEditing ? 'PUT' : 'POST';
  const url = isEditing 
    ? `api.php?action=records&user_id=${user.userId}&id=${editId}`
    : `api.php?action=records&user_id=${user.userId}`;

  fetch(url, {
    method: method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quarter, type: 'expense', date, desc, amount })
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === 'success' || data.status === 'updated') {
      cancelExpenseEdit();
      loadExpenses();
    } else {
      alert("Error: " + (data.error || "Failed to save"));
    }
  })
  .catch(err => alert("Error saving: " + err));
});

function deleteExpense(id) {
  if (confirm("Delete this expense record?")) {
    fetch(`api.php?action=records&user_id=${user.userId}&id=${id}`, { method: 'DELETE' })
      .then(res => res.json())
      .then(() => {
        cancelExpenseEdit();
        loadExpenses();
      })
      .catch(err => alert("Error deleting: " + err));
  }
}