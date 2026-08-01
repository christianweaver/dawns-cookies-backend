require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');

const ordersRouter = require('./routes/orders');
const suggestionsRouter = require('./routes/suggestions');
const dashboardAuth = require('./auth');

const app = express();

// ---------- Middleware ----------

// Parses incoming JSON bodies (so req.body works in our routes).
app.use(express.json());

// CORS: by default, browsers block a webpage on one domain from calling
// an API on another domain, UNLESS that API explicitly allows it. Since
// your frontend (dawnscookies.com, or localhost while developing) and
// this backend (onrender.com) are different origins, we need this.
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin: function (origin, callback) {
    // `origin` is undefined for tools like curl/Postman — allow those.
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  }
}));

// ---------- Routes ----------

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: "Dawn's Cookies backend" });
});

app.use('/api/orders', ordersRouter);
app.use('/api/suggestions', suggestionsRouter);

// The dashboard is a static HTML/CSS/JS page in /public, but we protect
// it with the same basic-auth middleware used for the data endpoints, so
// only you (with the username/password) can even load the page.
app.use('/dashboard', dashboardAuth, express.static(path.join(__dirname, 'public'), { index: 'dashboard.html' }));

// ---------- Start server ----------

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Dawn's Cookies backend running on port ${PORT}`);
});
