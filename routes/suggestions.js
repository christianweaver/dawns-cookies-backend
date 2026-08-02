const express = require('express');
const router = express.Router();
const supabase = require('../supabaseClient');
const { sendNotification } = require('../emailer');
const dashboardAuth = require('../auth');

// ---------- POST /api/suggestions ----------
router.post('/', async (req, res) => {
  const { name, message } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'message is required' });
  }

  const { data, error } = await supabase
    .from('suggestions')
    .insert({ name: name || null, message })
    .select()
    .single();

  if (error) {
    console.error('Failed to insert suggestion:', error.message);
    return res.status(500).json({ error: 'Something went wrong submitting your suggestion.' });
  }

  sendNotification({
    subject: `New suggestion from ${name || 'Anonymous'}`,
    text: message
  });

  res.status(201).json({ success: true, id: data.id });
});

// ---------- GET /api/suggestions ----------
router.get('/', dashboardAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('suggestions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch suggestions:', error.message);
    return res.status(500).json({ error: 'Could not load suggestions.' });
  }

  res.json(data);
});

// ---------- DELETE /api/suggestions/:id ----------
// PROTECTED. Permanently removes a suggestion row from Supabase.
router.delete('/:id', dashboardAuth, async (req, res) => {
  const { error } = await supabase
    .from('suggestions')
    .delete()
    .eq('id', req.params.id);

  if (error) {
    console.error('Failed to delete suggestion:', error.message);
    return res.status(500).json({ error: 'Could not delete suggestion.' });
  }

  res.json({ success: true });
});

module.exports = router;