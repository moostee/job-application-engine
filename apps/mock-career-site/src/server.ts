import express from 'express';
import multer from 'multer';

const upload = multer({ storage: multer.memoryStorage() });

const app = express();
app.use(express.urlencoded({ extended: true }));

app.get('/', (_req, res) => {
  res.redirect('/apply');
});

app.get('/apply', (_req, res) => {
  res.type('html').send(`
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mock Career Site - Apply</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto; margin: 40px; }
      .card { max-width: 720px; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; }
      label { display: block; margin-top: 12px; font-weight: 600; }
      input, textarea { width: 100%; padding: 10px; margin-top: 6px; border: 1px solid #cbd5e1; border-radius: 10px; }
      button { margin-top: 16px; padding: 10px 14px; border: 0; border-radius: 10px; background: #0f172a; color: white; font-weight: 700; }
      .hint { color: #475569; font-size: 14px; margin-top: 6px; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Apply (Mock)</h1>
      <p class="hint">This is a local fixture for compliant assisted flows. No real platform automation.</p>
      <form method="post" action="/submit" enctype="multipart/form-data">
        <label for="fullName">Full name</label>
        <input id="fullName" name="fullName" type="text" required />

        <label for="email">Email</label>
        <input id="email" name="email" type="email" required />

        <label for="phone">Phone</label>
        <input id="phone" name="phone" type="tel" />

        <label for="resume">Resume (PDF)</label>
        <input id="resume" name="resume" type="file" accept="application/pdf" required />

        <label for="coverLetter">Cover letter</label>
        <textarea id="coverLetter" name="coverLetter" rows="6"></textarea>

        <button id="submitBtn" type="submit">Submit application</button>
      </form>
    </div>
  </body>
</html>
  `);
});

app.post('/submit', upload.single('resume'), (req, res) => {
  const { fullName, email, phone, coverLetter } = req.body as Record<string, string>;
  const resume = req.file;

  res.type('html').send(`
<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>Submitted</title></head>
  <body style="font-family: ui-sans-serif, system-ui; margin: 40px;">
    <h1>Submitted (Mock)</h1>
    <p>Thanks, ${escapeHtml(fullName ?? '')}.</p>
    <ul>
      <li>Email: ${escapeHtml(email ?? '')}</li>
      <li>Phone: ${escapeHtml(phone ?? '')}</li>
      <li>Resume bytes: ${resume?.buffer?.length ?? 0}</li>
      <li>Cover letter length: ${(coverLetter ?? '').length}</li>
    </ul>
    <p><a href="/apply">Back</a></p>
  </body>
</html>
  `);
});

const port = Number(process.env.MOCK_SITE_PORT ?? '4000');
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`mock career site listening on http://localhost:${port}`);
});

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));
}

