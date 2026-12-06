const user = requireAuth();
let currentQuarter = 'Q4';
let currentSaleRecords = [];

window.onload = function() {
  if (!user) return;
  document.getElementById('saleDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('saleQuarter').value = currentQuarter;
  loadSales();
};

document.getElementById('saleQuarter').addEventListener('change', function(e) {
  currentQuarter = e.target.value;
  cancelSaleEdit();
  loadSales();
});

function loadSales() {
  fetch(`api.php?action=records&user_id=${user.userId}&type=sale&quarter=${currentQuarter}`)
    .then(res => res.json())
    .then(data => {
      currentSaleRecords = Array.isArray(data) ? data : [];
      renderSales(currentSaleRecords);
    })
    .catch(err => console.error("Error loading sales:", err));
}

function renderSales(records) {
  const tbody = document.getElementById('saleTableBody');
  const emptyNotice = document.getElementById('emptySaleNotice');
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
          <button class="btn-edit" title="Edit" onclick="startEditSale(${r.id})">✎</button>
          <button class="btn-delete" title="Delete" onclick="deleteSale(${r.id})">✖</button>
        </td>
      </tr>
    `;
  }).join('');

  tbody.innerHTML = rows;
  document.getElementById('totalSaleBadge').innerText = 'Total: ₱ ' + total.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

function startEditSale(id) {
  const record = currentSaleRecords.find(r => parseInt(r.id) === parseInt(id));
  if (!record) return;

  document.getElementById('editSaleId').value = record.id;
  document.getElementById('saleQuarter').value = record.quarter;
  document.getElementById('saleDate').value = record.date;
  document.getElementById('saleDesc').value = record.description;
  document.getElementById('saleAmount').value = record.amount;

  document.getElementById('btnSaleSubmit').innerText = "Update Sale";
  document.getElementById('btnCancelSaleEdit').style.display = "block";
}

function cancelSaleEdit() {
  document.getElementById('editSaleId').value = '';
  document.getElementById('saleDesc').value = '';
  document.getElementById('saleAmount').value = '';
  document.getElementById('saleDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('btnSaleSubmit').innerText = "Save Sale";
  document.getElementById('btnCancelSaleEdit').style.display = "none";
}

document.getElementById('saleForm').addEventListener('submit', function(e) {
  e.preventDefault();

  const editId = document.getElementById('editSaleId').value;
  const quarter = document.getElementById('saleQuarter').value;
  const date = document.getElementById('saleDate').value;
  const desc = document.getElementById('saleDesc').value.trim();
  const amount = parseFloat(document.getElementById('saleAmount').value);

  if (!date || !desc || isNaN(amount) || amount <= 0) return;

  const isEditing = Boolean(editId);
  const method = isEditing ? 'PUT' : 'POST';
  const url = isEditing 
    ? `api.php?action=records&user_id=${user.userId}&id=${editId}`
    : `api.php?action=records&user_id=${user.userId}`;

  fetch(url, {
    method: method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quarter, type: 'sale', date, desc, amount })
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === 'success' || data.status === 'updated') {
      cancelSaleEdit();
      loadSales();
    } else {
      alert("Error: " + (data.error || "Failed to save"));
    }
  })
  .catch(err => alert("Error saving: " + err));
});

function deleteSale(id) {
  if (confirm("Delete this sale record?")) {
    fetch(`api.php?action=records&user_id=${user.userId}&id=${id}`, { method: 'DELETE' })
      .then(res => res.json())
      .then(() => {
        cancelSaleEdit();
        loadSales();
      })
      .catch(err => alert("Error deleting: " + err));
  }
}