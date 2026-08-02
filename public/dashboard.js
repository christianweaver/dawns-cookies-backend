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

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

// ---------- "Hide from dashboard" (local only, per-browser) ----------
function getHiddenIds(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function hideId(key, id) {
  const hidden = getHiddenIds(key);
  if (!hidden.includes(id)) {
    hidden.push(id);
    localStorage.setItem(key, JSON.stringify(hidden));
  }
}

const HIDDEN_ORDERS_KEY = 'dawnsCookiesHiddenOrders';
const HIDDEN_SUGGESTIONS_KEY = 'dawnsCookiesHiddenSuggestions';

// ---------- Orders ----------
async function loadOrders() {
  const list = document.getElementById('orders-list');
  try {
    const res = await fetch('/api/orders');
    if (!res.ok) throw new Error('Request failed: ' + res.status);
    let orders = await res.json();

    const hiddenIds = getHiddenIds(HIDDEN_ORDERS_KEY);
    orders = orders.filter(o => !hiddenIds.includes(o.id));

    document.getElementById('orders-count').textContent = orders.length;

    if (orders.length === 0) {
      list.innerHTML = '<p class="empty">No orders to show.</p>';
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
        <div class="card-actions">
          <button type="button" class="btn-hide" data-id="${o.id}">Hide from dashboard</button>
          <button type="button" class="btn-delete" data-id="${o.id}">Delete permanently</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.btn-hide').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        hideId(HIDDEN_ORDERS_KEY, id);
        loadOrders();
      });
    });

    list.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const confirmed = confirm('Permanently delete this order? This cannot be undone.');
        if (!confirmed) return;

        const res = await fetch(`/api/orders/${id}`, { method: 'DELETE' });
        if (res.ok) {
          loadOrders();
        } else {
          alert('Could not delete this order. Check the server logs.');
        }
      });
    });
  } catch (err) {
    list.innerHTML = `<p class="empty">Couldn't load orders: ${err.message}</p>`;
  }
}

// ---------- Suggestions ----------
async function loadSuggestions() {
  const list = document.getElementById('suggestions-list');
  try {
    const res = await fetch('/api/suggestions');
    if (!res.ok) throw new Error('Request failed: ' + res.status);
    let suggestions = await res.json();

    const hiddenIds = getHiddenIds(HIDDEN_SUGGESTIONS_KEY);
    suggestions = suggestions.filter(s => !hiddenIds.includes(s.id));

    document.getElementById('suggestions-count').textContent = suggestions.length;

    if (suggestions.length === 0) {
      list.innerHTML = '<p class="empty">No suggestions to show.</p>';
      return;
    }

    list.innerHTML = suggestions.map(s => `
      <div class="card" data-id="${s.id}">
        <div class="card-top">
          <span class="card-name">${escapeHTML(s.name || 'Anonymous')}</span>
          <span class="card-time">${formatDate(s.created_at)}</span>
        </div>
        <div class="card-body">${escapeHTML(s.message)}</div>
        <div class="card-actions">
          <button type="button" class="btn-hide" data-id="${s.id}">Hide from dashboard</button>
          <button type="button" class="btn-delete" data-id="${s.id}">Delete permanently</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.btn-hide').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        hideId(HIDDEN_SUGGESTIONS_KEY, id);
        loadSuggestions();
      });
    });

    list.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const confirmed = confirm('Permanently delete this suggestion? This cannot be undone.');
        if (!confirmed) return;

        const res = await fetch(`/api/suggestions/${id}`, { method: 'DELETE' });
        if (res.ok) {
          loadSuggestions();
        } else {
          alert('Could not delete this suggestion. Check the server logs.');
        }
      });
    });
  } catch (err) {
    list.innerHTML = `<p class="empty">Couldn't load suggestions: ${err.message}</p>`;
  }
}

function loadAll() {
  loadOrders();
  loadSuggestions();
}

document.getElementById('refresh-btn').addEventListener('click', loadAll);
loadAll();