// Protects the dashboard (and the API routes it calls) with a username +
// password prompt — this is "HTTP Basic Auth", the browser's built-in
// login popup. It's simple and fine for a single-admin tool like this.
// It is NOT meant for a multi-user login system — if you ever want
// customer accounts, that's a different (bigger) topic.

const basicAuth = require('express-basic-auth');

const dashboardAuth = basicAuth({
  users: { [process.env.DASHBOARD_USER]: process.env.DASHBOARD_PASS },
  challenge: true, // makes the browser pop up a login box instead of a blank 401 page
  realm: 'Dawns Cookies Dashboard'
});

module.exports = dashboardAuth;
