const express = require('express');
const cors = require('cors'); 
const app = express();

// ALLOW ANY DOMAIN
app.use(cors({
  origin: '*' 
}));

app.use(express.json());

const SECRET = process.env.TURNSTILE_SECRET_KEY;

app.post('/verify-turnstile', async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ success: false });

  try {
    const response = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: SECRET,
          response: token
        })
      }
    );
    const data = await response.json();
    return res.json({ success: data.success === true });
  } catch (err) {
    console.error(err);
    return res.status(503).json({ success: false });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Backend running on port ' + PORT));
