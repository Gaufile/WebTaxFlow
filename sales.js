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

async function loadSales() {
  const { data, error } = await supabaseClient
    .from('records')
    .select('*')
    .eq('user_id', user.userId)
    .eq('type', 'sale')
    .eq('quarter', currentQuarter)
    .order('date', { ascending: false })
    .order('id', { ascending: false });

  if (error) {
    console.error("Error loading sales:", error);
    return;
  }

  currentSaleRecords = Array.isArray(data) ? data : [];
  renderSales(currentSaleRecords);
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

document.getElementById('saleForm').addEventListener('submit', async function(e) {
  e.preventDefault();

  const editId = document.getElementById('editSaleId').value;
  const quarter = document.getElementById('saleQuarter').value;
  const date = document.getElementById('saleDate').value;
  const desc = document.getElementById('saleDesc').value.trim();
  const amount = parseFloat(document.getElementById('saleAmount').value);

  if (!date || !desc || isNaN(amount) || amount <= 0) return;

  try {
    let error;
    if (editId) {
      ({ error } = await supabaseClient
        .from('records')
        .update({ quarter, date, description: desc, amount })
        .eq('id', editId)
        .eq('user_id', user.userId));
    } else {
      ({ error } = await supabaseClient
        .from('records')
        .insert([{ user_id: user.userId, quarter, type: 'sale', date, description: desc, amount }]));
    }

    if (error) {
      alert("Error: " + error.message);
      return;
    }

    cancelSaleEdit();
    loadSales();
  } catch (err) {
    alert("Error saving: " + err.message);
  }
});

async function deleteSale(id) {
  if (confirm("Delete this sale record?")) {
    try {
      const { error } = await supabaseClient
        .from('records')
        .delete()
        .eq('id', id)
        .eq('user_id', user.userId);

      if (error) {
        alert("Error deleting: " + error.message);
        return;
      }

      cancelSaleEdit();
      loadSales();
    } catch (err) {
      alert("Error deleting: " + err.message);
    }
  }
}