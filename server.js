const express = require('express');
const cors = require('cors');
const app = express();

// Allow any domain
app.use(cors({ origin: '*' }));
app.use(express.json());

const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET_KEY;
const CF_ACCOUNT_ID = process.env.CF_ACCOUNT_ID;
const CF_KV_NAMESPACE_ID = process.env.CF_KV_NAMESPACE_ID;
const CF_API_TOKEN = process.env.CF_API_TOKEN;

app.post('/verify-turnstile', async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ success: false, error: 'missing-token' });

  try {
    // 1. Verify Turnstile Token
    const turnstileRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: TURNSTILE_SECRET,
        response: token
      })
    });
    const turnstileData = await turnstileRes.json();

    if (!turnstileData.success) {
      return res.status(403).json({ success: false, error: 'turnstile-failed' });
    }

    // 2. If Turnstile is valid, fetch the link from Cloudflare KV
    const kvUrl = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/storage/kv/namespaces/${CF_KV_NAMESPACE_ID}/values/destination-link`;
    
    const kvRes = await fetch(kvUrl, {
      headers: { 'Authorization': `Bearer ${CF_API_TOKEN}` }
    });

    if (!kvRes.ok) {
      throw new Error('Failed to fetch from KV');
    }

    const destinationLink = await kvRes.text();

    // 3. Send the link back to the frontend
    return res.json({ success: true, redirectUrl: destinationLink });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: 'server-error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Backend running on port ' + PORT));
