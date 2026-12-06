const user = requireAuth();
let currentFilterQuarter = 'Q4';
let rawSales = [];
let rawExpenses = [];

window.onload = function() {
  if (!user) return;
  setupEventListeners();
  loadAllData();
};

function setupEventListeners() {
  document.getElementById('filterQuarter').addEventListener('change', function(e) {
    currentFilterQuarter = e.target.value;
    updateAllowanceForQuarter();
    loadAllData();
  });

  document.getElementById('taxFormType').addEventListener('change', function(e) {
    const isCustom = e.target.value === 'custom';
    document.getElementById('customRateContainer').style.display = isCustom ? 'block' : 'none';
    updateAllowanceForQuarter();
    recalculateTax();
  });

  document.getElementById('customTaxRate').addEventListener('input', recalculateTax);
  document.getElementById('allowanceDeduction').addEventListener('input', recalculateTax);
}

function updateAllowanceForQuarter() {
  const regime = document.getElementById('taxFormType').value;
  const allowanceInput = document.getElementById('allowanceDeduction');

  if (regime === '1701Q_8') {
    allowanceInput.value = (currentFilterQuarter === 'ALL') ? 250000 : 62500;
  } else if (regime === 'percentage') {
    allowanceInput.value = 0;
  }
}

async function loadAllData() {
  try {
    let query = supabaseClient
      .from('records')
      .select('*')
      .eq('user_id', user.userId)
      .order('date', { ascending: false })
      .order('id', { ascending: false });

    if (currentFilterQuarter !== 'ALL') {
      query = query.eq('quarter', currentFilterQuarter);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching records:", error);
      return;
    }

    const records = Array.isArray(data) ? data : [];
    rawSales = records.filter(r => r.type === 'sale');
    rawExpenses = records.filter(r => r.type === 'expense');

    renderLedgers();
    recalculateTax();
  } catch (err) {
    console.error("Error fetching records:", err);
  }
}

function renderLedgers() {
  const salesBody = document.getElementById('allSalesBody');
  const expensesBody = document.getElementById('allExpensesBody');
  const emptySales = document.getElementById('emptyAllSales');
  const emptyExpenses = document.getElementById('emptyAllExpenses');

  salesBody.innerHTML = '';
  emptySales.style.display = rawSales.length === 0 ? 'block' : 'none';
  salesBody.innerHTML = rawSales.map(r => `
    <tr>
      <td>${escapeHtml(r.date)}</td>
      <td>${escapeHtml(r.description)}</td>
      <td style="text-align: right; font-family: monospace;">₱ ${parseFloat(r.amount).toFixed(2)}</td>
    </tr>
  `).join('');

  expensesBody.innerHTML = '';
  emptyExpenses.style.display = rawExpenses.length === 0 ? 'block' : 'none';
  expensesBody.innerHTML = rawExpenses.map(r => `
    <tr>
      <td>${escapeHtml(r.date)}</td>
      <td>${escapeHtml(r.description)}</td>
      <td style="text-align: right; font-family: monospace;">₱ ${parseFloat(r.amount).toFixed(2)}</td>
    </tr>
  `).join('');
}

function recalculateTax() {
  const grossSales = rawSales.reduce((acc, item) => acc + parseFloat(item.amount), 0);
  const totalExpenses = rawExpenses.reduce((acc, item) => acc + parseFloat(item.amount), 0);

  const regime = document.getElementById('taxFormType').value;
  const allowance = parseFloat(document.getElementById('allowanceDeduction').value) || 0;
  const customRate = (parseFloat(document.getElementById('customTaxRate').value) || 0) / 100;

  let taxableBase = 0;
  let taxDue = 0;

  if (regime === '1701Q_8') {
    taxableBase = Math.max(0, grossSales - allowance);
    taxDue = taxableBase * 0.08;
  } else if (regime === 'percentage') {
    taxableBase = grossSales;
    taxDue = taxableBase * 0.03;
  } else if (regime === 'graduated') {
    taxableBase = Math.max(0, grossSales - totalExpenses);
    taxDue = computeGraduatedTax(taxableBase);
  } else if (regime === 'custom') {
    taxableBase = Math.max(0, grossSales - allowance);
    taxDue = taxableBase * customRate;
  }

  document.getElementById('salesSumBadge').innerText = '₱ ' + grossSales.toLocaleString('en-US', { minimumFractionDigits: 2 });
  document.getElementById('expensesSumBadge').innerText = '₱ ' + totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2 });
  document.getElementById('calcGrossSales').innerText = '₱ ' + grossSales.toLocaleString('en-US', { minimumFractionDigits: 2 });
  document.getElementById('calcTotalExpenses').innerText = '₱ ' + totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2 });
  document.getElementById('calcTaxableBase').innerText = '₱ ' + taxableBase.toLocaleString('en-US', { minimumFractionDigits: 2 });
  document.getElementById('calcTaxDue').innerText = '₱ ' + taxDue.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

function computeGraduatedTax(netIncome) {
  if (netIncome <= 250000) return 0;
  if (netIncome <= 400000) return (netIncome - 250000) * 0.15;
  if (netIncome <= 800000) return 22500 + (netIncome - 400000) * 0.20;
  if (netIncome <= 2000000) return 102500 + (netIncome - 800000) * 0.25;
  if (netIncome <= 8000000) return 402500 + (netIncome - 2000000) * 0.30;
  return 2202500 + (netIncome - 8000000) * 0.35;
}

function exportCombinedCSV() {
  if (rawSales.length === 0 && rawExpenses.length === 0) {
    alert("No records to export.");
    return;
  }

  let csv = "ID,Quarter,Type,Date,Description,Amount_PHP\n";

  rawSales.forEach(r => {
    const desc = r.description.replace(/"/g, '""');
    csv += `"${r.id}","${r.quarter}","SALE","${r.date}","${desc}",${r.amount}\n`;
  });

  rawExpenses.forEach(r => {
    const desc = r.description.replace(/"/g, '""');
    csv += `"${r.id}","${r.quarter}","EXPENSE","${r.date}","${desc}",${r.amount}\n`;
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `TaxFlow_${currentFilterQuarter}_Ledger.csv`;
  link.click();
}