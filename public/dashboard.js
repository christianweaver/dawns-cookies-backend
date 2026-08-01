// This page is served from the SAME backend (same origin), at /dashboard,
// behind basic auth. Because it's same-origin, the browser automatically
// resends the login credentials you already entered when it fetches
// /api/orders and /api/suggestions below — no extra login step needed.

const tabButtons = document.querySelectorAll('.tab-btn');
const panels = {
  orders: document.getElementById('orders-panel'),
  suggestions: document.getElementById('suggestions-panel')
};

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    tabButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    Object.entries(panels).forEach(([key, panel]) => {
      panel.hidden = key !== btn.dataset.tab;
    });
  });
});

function formatDate(iso) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
  });
}

function formatUSD(n) {
  return Number(n).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

async function loadOrders() {
  const list = document.getElementById('orders-list');
  try {
    const res = await fetch('/api/orders');
    if (!res.ok) throw new Error('Request failed: ' + res.status);
    const orders = await res.json();

    document.getElementById('orders-count').textContent = orders.length;

    if (orders.length === 0) {
      list.innerHTML = '<p class="empty">No orders yet.</p>';
      return;
    }

    list.innerHTML = orders.map(o => `
      <div class="card" data-id="${o.id}">
        <div class="card-top">
          <span class="card-name">${escapeHTML(o.name)} — ${formatUSD(o.total)}</span>
          <span class="card-time">${formatDate(o.created_at)}</span>
        </div>
        <div class="card-meta">
          ${escapeHTML(o.contact_method)}: ${escapeHTML(o.contact)} &middot;
          Drop-off: ${escapeHTML(o.location)} &middot;
          ${escapeHTML(o.preferred_date || 'no date')} ${escapeHTML(o.preferred_time || '')}
        </div>
        <div class="card-body">${escapeHTML(o.order_text)}</div>
        <select class="status-select" data-id="${o.id}">
          ${['new', 'confirmed', 'done', 'cancelled'].map(s =>
            `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`
          ).join('')}
        </select>
      </div>
    `).join('');

    list.querySelectorAll('.status-select').forEach(select => {
      select.addEventListener('change', async () => {
        const id = select.dataset.id;
        await fetch(`/api/orders/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: select.value })
        });
      });
    });
  } catch (err) {
    list.innerHTML = `<p class="empty">Couldn't load orders: ${err.message}</p>`;
  }
}

async function loadSuggestions() {
  const list = document.getElementById('suggestions-list');
  try {
    const res = await fetch('/api/suggestions');
    if (!res.ok) throw new Error('Request failed: ' + res.status);
    const suggestions = await res.json();

    document.getElementById('suggestions-count').textContent = suggestions.length;

    if (suggestions.length === 0) {
      list.innerHTML = '<p class="empty">No suggestions yet.</p>';
      return;
    }

    list.innerHTML = suggestions.map(s => `
      <div class="card">
        <div class="card-top">
          <span class="card-name">${escapeHTML(s.name || 'Anonymous')}</span>
          <span class="card-time">${formatDate(s.created_at)}</span>
        </div>
        <div class="card-body">${escapeHTML(s.message)}</div>
      </div>
    `).join('');
  } catch (err) {
    list.innerHTML = `<p class="empty">Couldn't load suggestions: ${err.message}</p>`;
  }
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function loadAll() {
  loadOrders();
  loadSuggestions();
}

document.getElementById('refresh-btn').addEventListener('click', loadAll);
loadAll();
