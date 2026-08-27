// Fixed Total Income
const TOTAL_INCOME = 50000;
const STORAGE_KEY = 'SMART_EXPENSES_COMBINED_DATA';

// Default Pre-loaded expenses
const initialDataset = [
  { id: '1', desc: 'Apartment Rent', amount: 15000, category: 'Rent & Housing', date: '2026-08-01' },
  { id: '2', desc: 'Supermarket & Groceries', amount: 8000, category: 'Food & Groceries', date: '2026-08-04' },
  { id: '3', desc: 'Fuel & Transportation', amount: 3500, category: 'Transportation', date: '2026-08-07' },
  { id: '4', desc: 'Electricity & Internet Bills', amount: 2500, category: 'Utilities & Bills', date: '2026-08-10' }
];

let expenses = JSON.parse(localStorage.getItem(STORAGE_KEY)) || initialDataset;
let quickChart = null;
let detailedChart = null;

// Distinct Subtle Color Palette
const categoryColors = {
  'Rent & Housing': '#6366f1',     // Soft Indigo
  'Food & Groceries': '#0ea5e9',   // Soft Sky Blue
  'Transportation': '#10b981',     // Soft Emerald
  'Utilities & Bills': '#f59e0b',   // Soft Amber
  'Entertainment': '#ec4899',      // Soft Rose
  'Health & Personal': '#8b5cf6',  // Soft Violet
  'Miscellaneous': '#94a3b8'       // Soft Slate
};

document.getElementById('dateInput').valueAsDate = new Date();

function formatINR(val) {
  return '₹' + parseFloat(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Tab Navigation
function switchPage(pageId, btnEl) {
  document.querySelectorAll('.tab-page').forEach(page => page.classList.remove('active'));
  document.querySelectorAll('.nav-pills-custom .nav-link').forEach(btn => btn.classList.remove('active'));
  
  document.getElementById(`page-${pageId}`).classList.add('active');
  btnEl.classList.add('active');

  if (pageId === 'analytics' || pageId === 'dashboard') {
    renderCharts();
  }
}

// Live Typing Alert Event
function checkLiveBudget(inputValue) {
  const liveAlert = document.getElementById('liveTypingAlert');
  const liveAlertText = document.getElementById('liveTypingAlertText');
  const enteredAmount = parseFloat(inputValue) || 0;

  const currentTotal = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const projectedTotal = currentTotal + enteredAmount;
  const projectedPercent = (projectedTotal / TOTAL_INCOME) * 100;

  if (enteredAmount <= 0) {
    liveAlert.style.display = 'none';
    return;
  }

  if (projectedPercent >= 100) {
    liveAlert.className = 'alert alert-danger border-0 py-2 px-3 small rounded-3 mb-3';
    liveAlertText.innerHTML = `<strong>Critical:</strong> This entry will exceed your budget by ${formatINR(projectedTotal - TOTAL_INCOME)} (${projectedPercent.toFixed(1)}% total)!`;
    liveAlert.style.display = 'block';
  } else if (projectedPercent >= 85) {
    liveAlert.className = 'alert alert-warning border-0 py-2 px-3 small rounded-3 mb-3';
    liveAlertText.innerHTML = `<strong>Warning:</strong> This entry pushes budget usage to ${projectedPercent.toFixed(1)}% (Remaining: ${formatINR(TOTAL_INCOME - projectedTotal)}).`;
    liveAlert.style.display = 'block';
  } else {
    liveAlert.style.display = 'none';
  }
}

// Refresh UI, Lists & Metrics
function updateApp() {
  let totalSpent = 0;
  const listContainer = document.getElementById('fullTransactionList');
  listContainer.innerHTML = '';

  if (expenses.length === 0) {
    listContainer.innerHTML = `<div class="text-center text-muted py-5 small"><i class="bi bi-inbox fs-2 mb-2 d-block"></i>No expenses recorded yet.</div>`;
  } else {
    expenses.forEach(item => {
      totalSpent += item.amount;
      const percentOfIncome = ((item.amount / TOTAL_INCOME) * 100).toFixed(1);

      const row = document.createElement('div');
      row.className = 'tx-item';
      row.innerHTML = `
        <div class="d-flex align-items-center gap-3">
          <span style="width: 12px; height: 12px; border-radius: 50%; background-color: ${categoryColors[item.category] || '#94a3b8'};"></span>
          <div>
            <strong class="d-block text-dark">${item.desc}</strong>
            <span class="small text-muted">${item.category} &bull; ${item.date} (${percentOfIncome}% of ₹50k)</span>
          </div>
        </div>
        <div class="d-flex align-items-center gap-3">
          <span class="fw-bold text-danger">-${formatINR(item.amount)}</span>
          <button class="btn-delete" onclick="deleteExpense('${item.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
        </div>
      `;
      listContainer.appendChild(row);
    });
  }

  const balance = TOTAL_INCOME - totalSpent;
  const spentPercent = (totalSpent / TOTAL_INCOME) * 100;

  // Update Top Metrics
  document.getElementById('displayIncome').innerText = formatINR(TOTAL_INCOME);
  document.getElementById('displayExpense').innerText = formatINR(totalSpent);
  document.getElementById('displayBalance').innerText = formatINR(balance);
  document.getElementById('spentPercentageText').innerText = `${spentPercent.toFixed(1)}%`;

  // Update Progress Bar
  const pBar = document.getElementById('budgetProgressBar');
  pBar.style.width = `${Math.min(spentPercent, 100)}%`;

  // Static Threshold Alert Banner
  const banner = document.getElementById('budgetAlertBanner');
  const bannerTitle = document.getElementById('alertTitle');
  const bannerMessage = document.getElementById('alertMessage');

  if (spentPercent >= 100) {
    pBar.className = 'progress-bar bg-danger';
    banner.className = 'alert alert-danger border-0 shadow-sm d-flex align-items-center justify-content-between p-3 rounded-4 mb-4';
    bannerTitle.innerText = 'Extreme Budget Exceeded!';
    bannerMessage.innerText = `You have exceeded your ₹50,000 budget by ${formatINR(totalSpent - TOTAL_INCOME)} (${spentPercent.toFixed(1)}% total).`;
    banner.style.display = 'flex';
  } else if (spentPercent >= 85) {
    pBar.className = 'progress-bar bg-warning';
    banner.className = 'alert alert-warning border-0 shadow-sm d-flex align-items-center justify-content-between p-3 rounded-4 mb-4';
    bannerTitle.innerText = 'High Budget Warning';
    bannerMessage.innerText = `You have spent ${spentPercent.toFixed(1)}% of your monthly allocation. Only ${formatINR(balance)} remains.`;
    banner.style.display = 'flex';
  } else {
    pBar.className = 'progress-bar bg-success';
    banner.style.display = 'none';
  }

  calculateAnalytics(totalSpent, balance);
  renderCharts();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

// Calculate Analytics Page Metrics
function calculateAnalytics(totalSpent, balance) {
  const catTotals = {};
  expenses.forEach(e => catTotals[e.category] = (catTotals[e.category] || 0) + e.amount);

  let topCat = 'None';
  let max = 0;
  for (const [cat, amt] of Object.entries(catTotals)) {
    if (amt > max) {
      max = amt;
      topCat = `${cat} (${formatINR(amt)})`;
    }
  }
  document.getElementById('topCategoryDisplay').innerText = topCat;

  const avg = expenses.length > 0 ? (totalSpent / expenses.length) : 0;
  document.getElementById('avgExpenseDisplay').innerText = formatINR(avg);

  const savingsRate = Math.max(0, ((balance / TOTAL_INCOME) * 100)).toFixed(1);
  document.getElementById('savingsRateDisplay').innerText = `${savingsRate}%`;
}

// Pie Chart Visualizations
function renderCharts() {
  const catTotals = {};
  expenses.forEach(e => catTotals[e.category] = (catTotals[e.category] || 0) + e.amount);

  const labels = Object.keys(catTotals);
  const data = Object.values(catTotals);
  const colors = labels.map(l => categoryColors[l] || '#94a3b8');
  const totalSpent = data.reduce((a, b) => a + b, 0);

  const chartConfig = {
    type: 'pie',
    data: {
      labels: labels.length ? labels : ['No Expenses'],
      datasets: [{
        data: data.length ? data : [1],
        backgroundColor: data.length ? colors : ['#e2e8f0'],
        borderColor: '#ffffff',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 12,
            font: { family: 'Plus Jakarta Sans', size: 11 },
            color: '#64748b'
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const val = context.raw;
              const percentOfExpenses = totalSpent > 0 ? ((val / totalSpent) * 100).toFixed(1) : 0;
              const percentOfIncome = ((val / TOTAL_INCOME) * 100).toFixed(1);
              return ` ${context.label}: ${formatINR(val)} (${percentOfExpenses}% of expenses, ${percentOfIncome}% of ₹50k)`;
            }
          }
        }
      }
    }
  };

  // Quick Chart
  const qCtx = document.getElementById('quickPieChart').getContext('2d');
  if (quickChart) quickChart.destroy();
  quickChart = new Chart(qCtx, chartConfig);

  // Detailed Chart
  const dCtx = document.getElementById('detailedPieChart').getContext('2d');
  if (detailedChart) detailedChart.destroy();
  detailedChart = new Chart(dCtx, chartConfig);
}

// Submission Handler
document.getElementById('expenseForm').addEventListener('submit', (e) => {
  e.preventDefault();

  const newExpense = {
    id: Date.now().toString(),
    desc: document.getElementById('descInput').value.trim(),
    amount: parseFloat(document.getElementById('amountInput').value),
    category: document.getElementById('catInput').value,
    date: document.getElementById('dateInput').value
  };

  expenses.unshift(newExpense);
  updateApp();

  document.getElementById('descInput').value = '';
  document.getElementById('amountInput').value = '';
  document.getElementById('liveTypingAlert').style.display = 'none';
});

window.deleteExpense = function(id) {
  expenses = expenses.filter(e => e.id !== id);
  updateApp();
};

window.resetAllData = function() {
  if (confirm('Are you sure you want to clear all expenses?')) {
    expenses = [];
    updateApp();
  }
};

// Initial Execution
updateApp();