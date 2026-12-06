const test = require('node:test');
const assert = require('node:assert');
const { createServer, isRateLimited, rateLimitMap, RATE_LIMIT } = require('../server');

let server, base;

test.before(async () => {
  server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());
test.beforeEach(() => rateLimitMap.clear());

test('vitrine (index.html) carrega com status 200 e HTML', async () => {
  const res = await fetch(`${base}/`);
  assert.strictEqual(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(await res.text(), /msiphone/i);
});

test('envia cabeçalhos de segurança (CSP, nosniff, frame DENY)', async () => {
  const res = await fetch(`${base}/`);
  assert.ok(res.headers.get('content-security-policy').includes("frame-ancestors 'none'"));
  assert.strictEqual(res.headers.get('x-content-type-options'), 'nosniff');
  assert.strictEqual(res.headers.get('x-frame-options'), 'DENY');
});

test('bloqueia métodos diferentes de GET/HEAD com 405', async () => {
  const res = await fetch(`${base}/`, { method: 'POST' });
  assert.strictEqual(res.status, 405);
});

/* fetch normaliza "../", então a requisição crua é feita com http.get */
function rawGet(path) {
  return new Promise((resolve, reject) => {
    require('http').get({ host: '127.0.0.1', port: server.address().port, path }, (res) => { res.resume(); resolve(res.statusCode); }).on('error', reject);
  });
}

test('bloqueia path traversal', async () => {
  assert.strictEqual(await rawGet('/../../etc/passwd'), 400);
  assert.strictEqual(await rawGet('/%2e%2e/%2e%2e/etc/passwd'), 400);
});

test('bloqueia tentativa de XSS na URL', async () => {
  const res = await fetch(`${base}/?q=<script>alert(1)</script>`);
  assert.strictEqual(res.status, 400);
});

test('URL com codificação inválida retorna 400 sem derrubar o servidor', async () => {
  const res = await fetch(`${base}/%E0%A4%A`);
  assert.strictEqual(res.status, 400);
  const ok = await fetch(`${base}/`);
  assert.strictEqual(ok.status, 200);
});

test('bloqueia arquivos sensíveis (.env) e extensões perigosas', async () => {
  assert.strictEqual((await fetch(`${base}/.env`)).status, 403);
  assert.strictEqual((await fetch(`${base}/server.sql`)).status, 403);
});

test('bloqueia user-agent de scanner (sqlmap)', async () => {
  const res = await fetch(`${base}/`, { headers: { 'user-agent': 'sqlmap/1.7' } });
  assert.strictEqual(res.status, 403);
});

test('rota de honeypot (/wp-admin) não expõe nada real', async () => {
  const res = await fetch(`${base}/wp-admin`);
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /<form/);
});

test('arquivo inexistente retorna 404', async () => {
  assert.strictEqual((await fetch(`${base}/nao-existe.png`)).status, 404);
});

test('rate limit bloqueia acima do limite por IP', () => {
  for (let i = 0; i < RATE_LIMIT; i++) assert.strictEqual(isRateLimited('10.0.0.1'), false);
  assert.strictEqual(isRateLimited('10.0.0.1'), true);
  assert.strictEqual(isRateLimited('10.0.0.2'), false);
});
