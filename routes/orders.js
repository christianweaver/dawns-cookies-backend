const express = require('express');
const router = express.Router();
const supabase = require('../supabaseClient');
const { sendNotification } = require('../emailer');
const dashboardAuth = require('../auth');

// ---------- POST /api/orders ----------
// PUBLIC endpoint. This is what order.js on your website calls when a
// customer clicks "Review & send order". Anyone can hit this (it has to
// be public, since customers aren't logged in), so we validate the input
// carefully rather than trusting it.
router.post('/', async (req, res) => {
  const { name, contactMethod, contact, location, date, time, notes, items, total, orderText } = req.body;

  // Basic server-side validation. The frontend already checks these too,
  // but NEVER trust the frontend alone — someone could call this API
  // directly (curl, Postman, a bot) skipping your form entirely.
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

  // Fire-and-forget the email — we don't await-block the customer's
  // response on it finishing.
  sendNotification({
    subject: `New order from ${name}`,
    text: orderText || JSON.stringify(data, null, 2)
  });

  res.status(201).json({ success: true, id: data.id });
});

// ---------- GET /api/orders ----------
// PROTECTED endpoint — only the dashboard (with the right username/password)
// can list all orders. This is what keeps customer info from being public.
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
// PROTECTED. Lets the dashboard mark an order's status (e.g. "confirmed", "done").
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

module.exports = router;
