// This file's only job is to create ONE Supabase client and export it,
// so every route file can `require('./supabaseClient')` and share the
// same connection instead of each making its own.

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  // Fail loudly and immediately if the server is misconfigured, rather
  // than limping along and throwing confusing errors later on every request.
  throw new Error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_KEY. Check your .env file (local) ' +
    'or your Render environment variables (production).'
  );
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

module.exports = supabase;
