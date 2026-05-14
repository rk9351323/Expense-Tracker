// ── State ──────────────────────────────────────────────────────────────────
let transactions = JSON.parse(localStorage.getItem('et-transactions')) || [
  { id: 1, desc: 'Monthly salary',    amount: 85000, type: 'income',  ts: Date.now() - 86400000 * 5 },
  { id: 2, desc: 'Electricity bill',  amount: 2400,  type: 'expense', ts: Date.now() - 86400000 * 3 },
  { id: 3, desc: 'Grocery shopping',  amount: 3200,  type: 'expense', ts: Date.now() - 86400000     },
];

let currentType = 'income';   // 'income' | 'expense'

// ── Helpers ────────────────────────────────────────────────────────────────
function formatINR(amount) {
  return '₹' + Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const m = 60_000, h = 3_600_000, d = 86_400_000;
  if (diff < m)      return 'just now';
  if (diff < h)      return Math.floor(diff / m) + 'm ago';
  if (diff < d)      return Math.floor(diff / h) + 'h ago';
  return Math.floor(diff / d) + 'd ago';
}

function saveToStorage() {
  localStorage.setItem('et-transactions', JSON.stringify(transactions));
}

// ── Type Toggle ────────────────────────────────────────────────────────────
function setType(type) {
  currentType = type;

  const btnIncome  = document.getElementById('btn-income');
  const btnExpense = document.getElementById('btn-expense');
  const submitBtn  = document.getElementById('submit-btn');
  const amtInput   = document.getElementById('inp-amount');

  // Toggle button styles
  btnIncome.className  = 'type-btn' + (type === 'income'  ? ' active-income'  : '');
  btnExpense.className = 'type-btn' + (type === 'expense' ? ' active-expense' : '');

  // Update submit button
  submitBtn.textContent = type === 'income' ? '+ Add Income' : '+ Add Expense';
  submitBtn.className   = 'submit-btn' + (type === 'expense' ? ' expense-mode' : '');

  // Recolor amount input if already filled
  updateAmountColor();
  clearError();
}

function updateAmountColor() {
  const amtInput = document.getElementById('inp-amount');
  const val = parseFloat(amtInput.value);
  amtInput.classList.remove('amount-income', 'amount-expense');
  if (!isNaN(val) && val > 0) {
    amtInput.classList.add(currentType === 'income' ? 'amount-income' : 'amount-expense');
  }
}

// ── Error Helpers ──────────────────────────────────────────────────────────
function showError(msg) {
  document.getElementById('error-msg').textContent = msg;
}

function clearError() {
  document.getElementById('error-msg').textContent = '';
}

// ── Add Transaction ────────────────────────────────────────────────────────
function addTransaction() {
  const descEl = document.getElementById('inp-desc');
  const amtEl  = document.getElementById('inp-amount');

  const desc   = descEl.value.trim();
  const amount = parseFloat(amtEl.value);

  // Validation
  if (!desc) {
    showError('⚠ Description is required.');
    descEl.focus();
    return;
  }
  if (!amtEl.value || isNaN(amount) || amount <= 0) {
    showError('⚠ Enter a valid amount greater than 0.');
    amtEl.focus();
    return;
  }

  clearError();

  transactions.push({
    id:     Date.now(),
    desc,
    amount,
    type:   currentType,
    ts:     Date.now(),
  });

  saveToStorage();

  // Clear inputs
  descEl.value = '';
  amtEl.value  = '';
  amtEl.classList.remove('amount-income', 'amount-expense');
  descEl.focus();

  renderAll();
}

// ── Delete Transaction ─────────────────────────────────────────────────────
function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveToStorage();
  renderAll();
}

// ── Render ─────────────────────────────────────────────────────────────────
function renderSummary() {
  const income  = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = income - expense;

  // Balance
  const balEl = document.getElementById('balance');
  balEl.textContent = (balance < 0 ? '−' : '') + formatINR(balance);
  balEl.className   = 'balance-amount ' + (balance > 0 ? 'positive' : balance < 0 ? 'negative' : '');

  document.getElementById('total-income').textContent  = formatINR(income);
  document.getElementById('total-expense').textContent = formatINR(expense);
}

function renderList() {
  const ul       = document.getElementById('transaction-list');
  const countEl  = document.getElementById('list-count');

  countEl.textContent = transactions.length + ' total';

  if (transactions.length === 0) {
    ul.innerHTML = '<li class="empty-state">No transactions yet. Add one above!</li>';
    return;
  }

  // Newest first
  const sorted = [...transactions].reverse();

  ul.innerHTML = sorted.map(t => {
    const isIncome = t.type === 'income';
    const icon     = isIncome ? '↑' : '↓';
    const sign     = isIncome ? '+' : '−';

    return `
      <li class="txn-item ${t.type}">
        <div class="txn-icon ${t.type}">${icon}</div>
        <div class="txn-info">
          <div class="txn-desc">${escapeHtml(t.desc)}</div>
          <div class="txn-time">${timeAgo(t.ts)}</div>
        </div>
        <div class="txn-amount ${t.type}">${sign}${formatINR(t.amount)}</div>
        <button
          class="del-btn"
          onclick="deleteTransaction(${t.id})"
          title="Delete transaction"
          aria-label="Delete ${escapeHtml(t.desc)}"
        >✕</button>
      </li>
    `;
  }).join('');
}

function renderAll() {
  renderSummary();
  renderList();
}

// ── Security: prevent XSS ──────────────────────────────────────────────────
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Event Listeners ────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Amount input: recolor on change
  document.getElementById('inp-amount').addEventListener('input', updateAmountColor);

  // Clear error on typing
  document.getElementById('inp-desc').addEventListener('input', clearError);

  // Enter key support
  document.getElementById('inp-desc').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('inp-amount').focus();
  });
  document.getElementById('inp-amount').addEventListener('keydown', e => {
    if (e.key === 'Enter') addTransaction();
  });

  // Initial render
  renderAll();
});