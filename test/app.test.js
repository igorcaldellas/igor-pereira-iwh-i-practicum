const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../index');
async function run(client, fn) {
  const server = createApp({ client, objectType: '2-123' }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try { await fn(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise(resolve => server.close(resolve)); }
}
test('list follows pages, renders all properties and escapes HTML', async () => {
  let calls = 0;
  await run({ get: async (url, config) => {
    assert.equal(url, '/crm/v3/objects/2-123');
    assert.equal(config.params.properties, 'name,purpose,status');
    calls++;
    if (calls === 1) return { data: { results: [{ properties: { name: '<script>x</script>', purpose: 'Test purpose', status: 'Ready' } }], paging: { next: { after: '12' } } } };
    assert.equal(config.params.after, '12');
    return { data: { results: [{ properties: { name: 'Second', purpose: 'Page two', status: 'Draft' } }] } };
  } }, async base => {
    const response = await fetch(base);
    const text = await response.text();
    assert.equal(response.status, 200);
    assert.match(text, /&lt;script&gt;/);
    assert.match(text, /Second/);
    assert.match(text, /Test purpose/);
    assert.equal(calls, 2);
  });
});
test('form validates input, rejects forged requests, creates record and redirects', async () => {
  const posts = [];
  await run({ post: async (...args) => { posts.push(args); return { data: { id: '123' } }; } }, async base => {
    const html = await (await fetch(`${base}/update-cobj`)).text();
    assert.match(html, /Update Custom Object Form/);
    const token = html.match(/name="_csrf" value="([^"]+)"/)[1];
    const send = data => fetch(`${base}/update-cobj`, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data) });
    assert.equal((await send({ name: 'test' })).status, 403);
    assert.equal((await send({ _csrf: token, name: '', purpose: 'test', status: 'Ready' })).status, 400);
    assert.equal(posts.length, 0);
    const response = await send({ _csrf: token, name: ' New playbook ', purpose: 'Test create', status: 'Ready', unauthorized_field: 'ignored' });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), '/');
    assert.deepEqual(posts[0], ['/crm/v3/objects/2-123', { properties: { name: 'New playbook', purpose: 'Test create', status: 'Ready' } }]);
  });
});
test('upstream errors are handled without revealing credentials', async () => {
  await run({ get: async () => { throw { response: { status: 403 }, config: { token: 'DO_NOT_EXPOSE' } }; } }, async base => {
    const response = await fetch(base);
    const body = await response.text();
    assert.equal(response.status, 502);
    assert.match(body, /Check app scopes/);
    assert.doesNotMatch(body, /DO_NOT_EXPOSE/);
  });
});
