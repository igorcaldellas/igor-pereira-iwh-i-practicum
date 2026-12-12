require('dotenv').config({ quiet: true });
const express = require('express');
const axios = require('axios');
const path = require('node:path');
const crypto = require('node:crypto');
const STATUSES = ['Draft', 'Ready', 'Retired'];
const PROPERTIES = ['name', 'purpose', 'status'];

function createApp({ client, objectType = process.env.HUBSPOT_OBJECT_TYPE } = {}) {
  if (!objectType || !/^[a-zA-Z0-9_-]+$/.test(objectType)) throw new Error('Set HUBSPOT_OBJECT_TYPE to the test object ID.');
  const api = client || axios.create({ baseURL: 'https://api.hubapi.com', timeout: 15000,
    headers: { Authorization: `Bearer ${process.env.HUBSPOT_PRIVATE_APP_TOKEN}`, 'Content-Type': 'application/json' } });
  const app = express();
  const csrf = crypto.randomBytes(32).toString('hex');
  app.disable('x-powered-by');
  app.set('view engine', 'pug');
  app.set('views', path.join(__dirname, 'views'));
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Security-Policy', "default-src 'self'; style-src 'self'; form-action 'self'; frame-ancestors 'none'");
    next();
  });
  app.use(express.static(path.join(__dirname, 'public')));
  app.use(express.urlencoded({ extended: false, limit: '12kb' }));
  const endpoint = `/crm/v3/objects/${objectType}`;
  const form = (res, status, values = {}, error = '') => res.status(status).render('updates', {
    title: 'Update Custom Object Form | Integrating With HubSpot I Practicum', statuses: STATUSES, csrf, values, error });
  // Route 1: read the CRM records, including all required properties and pages.
  app.get('/', async (req, res, next) => {
    try {
      const records = [], seen = new Set();
      let after;
      do {
        const response = await api.get(endpoint, { params: { limit: 100, properties: PROPERTIES.join(','), ...(after ? { after } : {}) } });
        records.push(...response.data.results);
        after = response.data.paging?.next?.after;
        if (after !== undefined && after !== null) {
          if (seen.has(String(after))) throw new Error('Repeated pagination cursor.');
          seen.add(String(after));
        }
      } while (after !== undefined && after !== null);
      res.render('homepage', { title: 'Automation Playbooks | HubSpot Foundations', records });
    } catch (error) { next(error); }
  });
  // Route 2: display the form without changing CRM data.
  app.get('/update-cobj', (req, res) => form(res, 200));
  // Route 3: create a real record and redirect to the refreshed list.
  app.post('/update-cobj', async (req, res, next) => {
    if (req.body._csrf !== csrf) return res.status(403).send('Invalid form token. Reload the form.');
    const values = Object.fromEntries(PROPERTIES.map(key => [key, typeof req.body[key] === 'string' ? req.body[key].trim() : '']));
    if (!values.name || values.name.length > 120 || !values.purpose || values.purpose.length > 1000 || !STATUSES.includes(values.status))
      return form(res, 400, values, 'Enter a name (1–120 characters), a purpose (1–1000 characters), and a valid status.');
    try {
      await api.post(endpoint, { properties: values });
      res.redirect(303, '/');
    } catch (error) { next(error); }
  });
  app.use((error, req, res, next) => {
    // Do not log Axios config, credentials or authorization headers.
    const status = error.response?.status;
    const message = status === 401 ? 'HubSpot rejected the token. Check local credentials.'
      : status === 403 ? 'HubSpot denied this operation. Check app scopes.'
      : status === 429 ? 'HubSpot rate limit reached. Wait before retrying.'
      : 'Unable to complete the HubSpot request. Please try again later.';
    console.error('HubSpot operation failed', { status: status || 'network', method: req.method });
    res.status(502).render('error', { title: 'HubSpot request failed', message });
  });
  return app;
}
if (require.main === module) {
  if (!process.env.HUBSPOT_PRIVATE_APP_TOKEN) throw new Error('Set HUBSPOT_PRIVATE_APP_TOKEN in your ignored .env.');
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, '127.0.0.1', () => console.log(`Practicum running at http://localhost:${port}`));
}
module.exports = { createApp };
