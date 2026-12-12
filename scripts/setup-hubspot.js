// Run once in the dedicated TEST account after placing the scoped token in .env.
require('dotenv').config({ quiet: true });
const axios = require('axios');
const fs = require('node:fs');
const token = process.env.HUBSPOT_PRIVATE_APP_TOKEN;
const accountId = process.env.HUBSPOT_TEST_ACCOUNT_ID;
if (!token || accountId !== '52450590') throw new Error('Use only the dedicated practicum test account 52450590.');
const api = axios.create({ baseURL: 'https://api.hubapi.com', timeout: 15000,
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
async function setup() {
  const { data } = await api.get('/crm/v3/schemas');
  let schema = data.results.find(s => s.name === 'automation_playbooks');
  if (!schema) {
    const result = await api.post('/crm/v3/schemas', {
      name: 'automation_playbooks', labels: { singular: 'Automation Playbook', plural: 'Automation Playbooks' },
      primaryDisplayProperty: 'name', requiredProperties: ['name', 'purpose', 'status'],
      searchableProperties: ['name'], secondaryDisplayProperties: ['status'], associatedObjects: ['CONTACT'],
      properties: [
        { name: 'name', label: 'Name', type: 'string', fieldType: 'text' },
        { name: 'purpose', label: 'Purpose', type: 'string', fieldType: 'textarea' },
        { name: 'status', label: 'Status', type: 'enumeration', fieldType: 'select', options: ['Draft', 'Ready', 'Retired'].map((value, displayOrder) => ({ label: value, value, displayOrder })) }
      ]
    });
    schema = result.data;
  }
  const objectType = schema.objectTypeId;
  const endpoint = `/crm/v3/objects/${objectType}`;
  const existing = await api.get(endpoint, { params: { limit: 100, properties: 'name' } });
  const names = new Set(existing.data.results.map(r => r.properties.name));
  const seeds = [
    { name: 'Lead enrichment', purpose: 'Normalize synthetic lead data before qualification.', status: 'Ready' },
    { name: 'Contract renewal reminder', purpose: 'Remind a fictional account team before contract expiry.', status: 'Draft' },
    { name: 'Pipeline health review', purpose: 'Identify stale opportunities in a synthetic pipeline.', status: 'Ready' }
  ];
  for (const properties of seeds) if (!names.has(properties.name)) await api.post(endpoint, { properties });
  const url = `https://app.hubspot.com/contacts/${accountId}/objects/${objectType}/views/all/list`;
  fs.writeFileSync('test-account.json', JSON.stringify({ accountId, objectType, listUrl: url }, null, 2) + '\n');
  let env = fs.readFileSync('.env', 'utf8');
  env = env.replace(/^HUBSPOT_OBJECT_TYPE=.*$/m, `HUBSPOT_OBJECT_TYPE=${objectType}`);
  fs.writeFileSync('.env', env);
  console.log('Test schema and three synthetic records ready:', objectType);
  console.log('Test account list:', url);
}
setup().catch(error => {
  // Never print Axios error objects: they may contain Authorization headers.
  console.error('Setup failed:', error.response?.status || error.code || 'unknown', error.response?.data?.message || 'Check configuration.');
  process.exitCode = 1;
});
