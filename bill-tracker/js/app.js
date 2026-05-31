// ===== CATEGORY COLORS =====
const CAT_STYLE = {
  'Groceries':  { bg: '#eaf3de', color: '#2d5a0e' },
  'Dining':     { bg: '#faeeda', color: '#7a3f08' },
  'Transport':  { bg: '#e6f1fb', color: '#0c447c' },
  'Utilities':  { bg: '#eeedfe', color: '#3d2f9e' },
  'Healthcare': { bg: '#faece7', color: '#7a2e15' },
  'Entertainment': { bg: '#fbeaf0', color: '#7a2040' },
  'Shopping':   { bg: '#e1f5ee', color: '#085041' },
  'Rent':       { bg: '#fcebeb', color: '#7a2020' },
  'Other':      { bg: '#f1efe8', color: '#4a4a42' },
};

// ===== STATE =====
let bills = [];

function loadBills() {
  try {
    bills = JSON.parse(localStorage.getItem('billtracker_bills') || '[]');
  } catch(e) {
    bills = [];
  }
}

function saveBills() {
  try {
    localStorage.setItem('billtracker_bills', JSON.stringify(bills));
  } catch(e) {
    showToast('Storage error — bill not saved.');
  }
}

// ===== API KEY =====
function getApiKey() {
  return localStorage.getItem('billtracker_apikey') || '';
}

function saveApiKey() {
  const key = document.getElementById('api-key-input').value.trim();
  if (!key.startsWith('sk-ant-')) {
    showToast('Invalid key format. Should start with sk-ant-');
    return;
  }
  localStorage.setItem('billtracker_apikey', key);
  closeApiModal();
  showToast('API key saved!');
}

function closeApiModal() {
  document.getElementById('api-modal').style.display = 'none';
}

function showApiModal() {
  const existing = getApiKey();
  if (existing) document.getElementById('api-key-input').value = existing;
  document.getElementById('api-modal').style.display = 'flex';
}

// ===== UTILS =====
function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function fmt(n) {
  return '$' + parseFloat(n).toFixed(2);
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2800);
}

// ===== TABS =====
function switchTab(name) {
  ['add', 'history', 'insights'].forEach(t => {
    document.getElementById('panel-' + t).classList.toggle('active', t === name);
    document.getElementById('tab-btn-' + t).classList.toggle('active', t === name);
  });
  if (name === 'history') renderHistory();
  if (name === 'insights') renderInsights();
}

// ===== STATS =====
function updateStats() {
  const now = new Date();
  const today = todayStr();
  const weekAgo = new Date(now - 7 * 86400000).toISOString().split('T')[0];
  const monthPrefix = today.slice(0, 7);

  const todayBills = bills.filter(b => b.date === today);
  const weekBills = bills.filter(b => b.date >= weekAgo);
  const monthBills = bills.filter(b => b.date.startsWith(monthPrefix));

  const sum = arr => arr.reduce((a, b) => a + b.amount, 0);

  document.getElementById('s-today').textContent = fmt(sum(todayBills));
  document.getElementById('s-today-count').textContent = todayBills.length + ' bill' + (todayBills.length !== 1 ? 's' : '');
  document.getElementById('s-week').textContent = fmt(sum(weekBills));
  document.getElementById('s-week-count').textContent = weekBills.length + ' bill' + (weekBills.length !== 1 ? 's' : '');
  document.getElementById('s-month').textContent = fmt(sum(monthBills));
  document.getElementById('s-month-count').textContent = monthBills.length + ' bill' + (monthBills.length !== 1 ? 's' : '');

  // Top category
  const catTotals = {};
  bills.forEach(b => {
    catTotals[b.category] = (catTotals[b.category] || 0) + b.amount;
  });
  const top = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
  document.getElementById('s-top').textContent = top ? top[0] : '—';
  document.getElementById('s-top-amt').textContent = top ? fmt(top[1]) : '—';

  populateMonthFilter();
}

function populateMonthFilter() {
  const months = [...new Set(bills.map(b => b.date.slice(0, 7)))].sort().reverse();
  const sel = document.getElementById('filter-month');
  const cur = sel.value;
  sel.innerHTML = '<option value="">All time</option>' +
    months.map(m => `<option value="${m}" ${m === cur ? 'selected' : ''}>${formatMonth(m)}</option>`).join('');
}

function formatMonth(ym) {
  const [y, m] = ym.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return months[parseInt(m) - 1] + ' ' + y;
}

// ===== FILE HANDLING =====
function handleDragOver(e) {
  e.preventDefault();
  document.getElementById('drop-zone').classList.add('drag-over');
}

function handleDragLeave(e) {
  document.getElementById('drop-zone').classList.remove('drag-over');
}

function handleDrop(e) {
  e.preventDefault();
  document.getElementById('drop-zone').classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) processFile(file);
}

function handleFile(e) {
  const file = e.target.files[0];
  if (file) processFile(file);
}

function processFile(file) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
  if (!allowed.includes(file.type)) {
    showToast('Unsupported file type. Use JPG, PNG, or PDF.');
    return;
  }

  const reader = new FileReader();
  reader.onload = async e => {
    const dataUrl = e.target.result;
    const base64 = dataUrl.split(',')[1];

    // Show preview for images
    if (file.type.startsWith('image/')) {
      document.getElementById('preview-box').innerHTML =
        `<img src="${dataUrl}" alt="Bill preview" style="max-height:280px;width:100%;object-fit:contain;">`;
    } else {
      document.getElementById('preview-box').innerHTML =
        `<div class="preview-placeholder"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" opacity="0.4"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg><p>PDF uploaded</p></div>`;
    }

    await scanWithAI(base64, file.type);
  };
  reader.readAsDataURL(file);
}

// ===== AI SCANNING =====
async function scanWithAI(base64, mimeType) {
  const apiKey = getApiKey();
  if (!apiKey) {
    showApiModal();
    return;
  }

  const status = document.getElementById('scan-status');
  status.style.display = 'flex';
  status.className = 'scan-status loading';
  status.innerHTML = '<div class="spinner"></div><span>Reading bill with AI...</span>';

  const imageContent = mimeType === 'application/pdf'
    ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: base64 } }
    : { type: 'image', source: { type: 'base64', media_type: mimeType, data: base64 } };

  const prompt = `Extract information from this bill/receipt. Return ONLY a JSON object with no markdown, no explanation. Use this exact format:
{"merchant":"store name","amount":0.00,"date":"YYYY-MM-DD","category":"one of: Groceries|Dining|Transport|Utilities|Healthcare|Entertainment|Shopping|Rent|Other","payment":"payment method if visible or empty string","notes":"brief description of items if useful or empty string"}
For date: use today's date if not visible: ${todayStr()}. For amount: use the final/total amount as a number.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: [imageContent, { type: 'text', text: prompt }]
        }]
      })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      if (response.status === 401) {
        status.className = 'scan-status error';
        status.innerHTML = '⚠ Invalid API key. <button onclick="showApiModal()" style="background:none;border:none;cursor:pointer;text-decoration:underline;font-size:13px;color:inherit;font-family:inherit;">Update key</button>';
        return;
      }
      throw new Error(err.error?.message || 'API error ' + response.status);
    }

    const data = await response.json();
    const text = data.content?.map(c => c.text || '').join('') || '';
    const clean = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    if (parsed.merchant) document.getElementById('f-merchant').value = parsed.merchant;
    if (parsed.amount) document.getElementById('f-amount').value = parseFloat(parsed.amount).toFixed(2);
    if (parsed.date) document.getElementById('f-date').value = parsed.date;
    if (parsed.category) document.getElementById('f-category').value = parsed.category;
    if (parsed.payment) document.getElementById('f-payment').value = parsed.payment;
    if (parsed.notes) document.getElementById('f-notes').value = parsed.notes;

    status.className = 'scan-status success';
    status.innerHTML = '✓ Bill scanned! Review the details below and save.';

  } catch (err) {
    console.error('Scan error:', err);
    status.className = 'scan-status error';
    status.innerHTML = '⚠ Could not read bill automatically. Please fill in the details manually.';
  }
}

// ===== SAVE BILL =====
function saveBill() {
  const merchant = document.getElementById('f-merchant').value.trim();
  const amountRaw = document.getElementById('f-amount').value;
  const amount = parseFloat(amountRaw);
  const date = document.getElementById('f-date').value;
  const category = document.getElementById('f-category').value || 'Other';
  const payment = document.getElementById('f-payment').value;
  const notes = document.getElementById('f-notes').value.trim();

  if (!merchant) { showToast('Please enter a merchant name.'); return; }
  if (!amountRaw || isNaN(amount) || amount <= 0) { showToast('Please enter a valid amount.'); return; }
  if (!date) { showToast('Please select a date.'); return; }

  const bill = {
    id: Date.now(),
    merchant,
    amount,
    date,
    category,
    payment,
    notes,
    addedAt: new Date().toISOString()
  };

  bills.unshift(bill);
  saveBills();
  updateStats();
  clearForm();
  showToast('Bill saved successfully!');
}

// ===== CLEAR FORM =====
function clearForm() {
  document.getElementById('f-merchant').value = '';
  document.getElementById('f-amount').value = '';
  document.getElementById('f-date').value = todayStr();
  document.getElementById('f-category').value = '';
  document.getElementById('f-payment').value = '';
  document.getElementById('f-notes').value = '';
  document.getElementById('scan-status').style.display = 'none';
  document.getElementById('preview-box').innerHTML =
    `<div class="preview-placeholder"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" opacity="0.3"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg><p>Bill preview</p></div>`;
  document.getElementById('file-input').value = '';
}

// ===== DELETE BILL =====
function deleteBill(id) {
  if (!confirm('Delete this bill?')) return;
  bills = bills.filter(b => b.id !== id);
  saveBills();
  updateStats();
  renderHistory();
  showToast('Bill deleted.');
}

// ===== HISTORY =====
function renderHistory() {
  const q = document.getElementById('search').value.toLowerCase();
  const cat = document.getElementById('filter-cat').value;
  const mo = document.getElementById('filter-month').value;

  const filtered = bills.filter(b => {
    if (q && !b.merchant.toLowerCase().includes(q) && !b.notes.toLowerCase().includes(q)) return false;
    if (cat && b.category !== cat) return false;
    if (mo && !b.date.startsWith(mo)) return false;
    return true;
  });

  const el = document.getElementById('bills-list');

  if (!filtered.length) {
    el.innerHTML = `<div class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
      </svg>
      <p>${bills.length === 0 ? 'No bills yet. Add your first one!' : 'No bills match your filters.'}</p>
    </div>`;
    return;
  }

  el.innerHTML = filtered.map(b => {
    const cs = CAT_STYLE[b.category] || CAT_STYLE['Other'];
    return `
    <div class="bill-row">
      <span class="cat-badge" style="background:${cs.bg};color:${cs.color}">${b.category}</span>
      <div class="bill-info">
        <div class="bill-name">${escHtml(b.merchant)}</div>
        <div class="bill-meta">${b.date}${b.payment ? ' · ' + b.payment : ''}${b.notes ? ' · ' + escHtml(b.notes) : ''}</div>
      </div>
      <div class="bill-amount">${fmt(b.amount)}</div>
      <button class="icon-btn" onclick="deleteBill(${b.id})" title="Delete bill" aria-label="Delete bill">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
        </svg>
      </button>
    </div>`;
  }).join('');
}

function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ===== INSIGHTS =====
function renderInsights() {
  const el = document.getElementById('insights-content');

  if (!bills.length) {
    el.innerHTML = `<div class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
      <p>Add some bills to see spending insights.</p>
    </div>`;
    return;
  }

  // Category totals
  const catTotals = {};
  bills.forEach(b => { catTotals[b.category] = (catTotals[b.category] || 0) + b.amount; });
  const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const maxCat = sortedCats[0][1];

  // Monthly totals (last 6 months)
  const monthly = {};
  bills.forEach(b => { const m = b.date.slice(0,7); monthly[m] = (monthly[m] || 0) + b.amount; });
  const sortedMonths = Object.entries(monthly).sort((a,b) => a[0].localeCompare(b[0])).slice(-6);
  const maxMonth = sortedMonths.reduce((a, b) => b[1] > a ? b[1] : a, 0);

  el.innerHTML = `
    <div class="insights-grid">
      <div class="chart-card">
        <div class="chart-title">By category</div>
        ${sortedCats.map(([cat, amt]) => `
          <div class="bar-row">
            <div class="bar-label">${cat}</div>
            <div class="bar-track"><div class="bar-fill" style="width:${(amt/maxCat*100).toFixed(1)}%"></div></div>
            <div class="bar-val">${fmt(amt)}</div>
          </div>`).join('')}
      </div>
      <div class="chart-card">
        <div class="chart-title">Monthly trend</div>
        ${sortedMonths.length < 2
          ? '<p style="font-size:13px;color:var(--text3)">Add bills across multiple months to see the trend.</p>'
          : sortedMonths.map(([m, amt]) => `
            <div class="bar-row">
              <div class="bar-label">${formatMonth(m)}</div>
              <div class="bar-track"><div class="bar-fill" style="width:${(amt/maxMonth*100).toFixed(1)}%"></div></div>
              <div class="bar-val">${fmt(amt)}</div>
            </div>`).join('')}
      </div>
    </div>
    <div class="insights-export">
      <button class="btn-secondary" onclick="exportExcel()">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Export all bills to Excel
      </button>
    </div>`;
}

// ===== EXCEL EXPORT =====
function exportExcel() {
  if (!bills.length) {
    showToast('No bills to export.');
    return;
  }

  // Build worksheet data
  const headers = ['Date', 'Merchant', 'Amount ($)', 'Category', 'Payment Method', 'Notes', 'Added At'];
  const rows = bills.map(b => [
    b.date,
    b.merchant,
    b.amount,
    b.category,
    b.payment || '',
    b.notes || '',
    new Date(b.addedAt).toLocaleString()
  ]);

  const wsData = [headers, ...rows];

  // Add summary rows
  const total = bills.reduce((a, b) => a + b.amount, 0);
  wsData.push([]);
  wsData.push(['TOTAL', '', total, '', '', '', '']);

  // Category breakdown
  wsData.push([]);
  wsData.push(['CATEGORY SUMMARY', '', '', '', '', '', '']);
  const catTotals = {};
  bills.forEach(b => { catTotals[b.category] = (catTotals[b.category] || 0) + b.amount; });
  Object.entries(catTotals).sort((a,b) => b[1]-a[1]).forEach(([cat, amt]) => {
    wsData.push([cat, '', amt, '', '', '', '']);
  });

  // Create workbook
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Column widths
  ws['!cols'] = [
    { wch: 12 }, { wch: 22 }, { wch: 12 }, { wch: 15 },
    { wch: 16 }, { wch: 30 }, { wch: 20 }
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Bills');

  // Monthly summary sheet
  const monthly = {};
  bills.forEach(b => { const m = b.date.slice(0,7); monthly[m] = (monthly[m] || 0) + b.amount; });
  const monthRows = [['Month', 'Total ($)']];
  Object.entries(monthly).sort((a,b) => a[0].localeCompare(b[0])).forEach(([m, amt]) => {
    monthRows.push([formatMonth(m), amt]);
  });

  const wsMonth = XLSX.utils.aoa_to_sheet(monthRows);
  wsMonth['!cols'] = [{ wch: 14 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsMonth, 'Monthly Summary');

  // Download
  const fileName = `bills_${todayStr()}.xlsx`;
  XLSX.writeFile(wb, fileName);
  showToast('Excel file downloaded!');
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  loadBills();
  document.getElementById('f-date').value = todayStr();
  updateStats();

  // Close modal on overlay click
  document.getElementById('api-modal').addEventListener('click', e => {
    if (e.target === document.getElementById('api-modal')) closeApiModal();
  });

  // Add API key settings button to header
  const headerLeft = document.querySelector('.header-left');
  const keyBtn = document.createElement('button');
  keyBtn.className = 'api-key-btn';
  keyBtn.title = 'Set Anthropic API key for bill scanning';
  keyBtn.onclick = showApiModal;
  keyBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:-2px;margin-right:4px"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/></svg>API key`;
  document.querySelector('.header').appendChild(keyBtn);
});
