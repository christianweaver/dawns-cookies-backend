const express = require('express');
const router = express.Router();
const supabase = require('../supabaseClient');
const { sendNotification } = require('../emailer');
const dashboardAuth = require('../auth');

// ---------- POST /api/orders ----------
router.post('/', async (req, res) => {
  const { name, contactMethod, contact, location, date, time, notes, items, total, orderText } = req.body;

  const missing = [];
  if (!name) missing.push('name');
  if (!contactMethod) missing.push('contactMethod');
  if (!contact) missing.push('contact');
  if (!location) missing.push('location');
  if (!Array.isArray(items) || items.length === 0) missing.push('items');
  if (typeof total !== 'number') missing.push('total');

  if (missing.length > 0) {
    return res.status(400).json({ error: `Missing or invalid fields: ${missing.join(', ')}` });
  }

  const { data, error } = await supabase
    .from('orders')
    .insert({
      name,
      contact_method: contactMethod,
      contact,
      location,
      preferred_date: date || null,
      preferred_time: time || null,
      notes: notes || null,
      items,
      total,
      order_text: orderText || ''
    })
    .select()
    .single();

  if (error) {
    console.error('Failed to insert order:', error.message);
    return res.status(500).json({ error: 'Something went wrong saving your order. Please try again or email us directly.' });
  }

  sendNotification({
    subject: `New order from ${name}`,
    text: orderText || JSON.stringify(data, null, 2)
  });

  res.status(201).json({ success: true, id: data.id });
});

// ---------- GET /api/orders ----------
router.get('/', dashboardAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch orders:', error.message);
    return res.status(500).json({ error: 'Could not load orders.' });
  }

  res.json(data);
});

// ---------- PATCH /api/orders/:id ----------
router.patch('/:id', dashboardAuth, async (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'status is required' });

  const { error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', req.params.id);

  if (error) return res.status(500).json({ error: 'Could not update order.' });
  res.json({ success: true });
});

// ---------- DELETE /api/orders/:id ----------
// PROTECTED. Permanently removes an order row from Supabase.
// Only the dashboard (with the right username/password) can call this.
router.delete('/:id', dashboardAuth, async (req, res) => {
  const { error } = await supabase
    .from('orders')
    .delete()
    .eq('id', req.params.id);

  if (error) {
    console.error('Failed to delete order:', error.message);
    return res.status(500).json({ error: 'Could not delete order.' });
  }

  res.json({ success: true });
});

module.exports = router;