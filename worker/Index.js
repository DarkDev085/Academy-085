const SESSION_TTL_DAYS = 7;
const PASSWORD_ITERATIONS = 310000;
const MAX_STATE_BYTES = 500000;
const COURSE_CATALOG = {
  'bitcoin-zero': { title: 'Bitcoin do Zero', lessons: 11, exam: 20 },
  'mercado-analise': { title: 'Leitura de Mercado e Análise', lessons: 6, exam: 15 },
  'estrategia-seguranca': { title: 'Estratégia, Risco e Segurança', lessons: 6, exam: 15 },
  'blockchain-web3': { title: 'Blockchain além do Bitcoin', lessons: 6, exam: 15 },
  'financas-pessoais': { title: 'Educação Financeira Essencial', lessons: 6, exam: 15 },
  'programacao-fundamentos': { title: 'Programação e Lógica', lessons: 4, exam: 11 },
  'seguranca-digital': { title: 'Segurança Digital e Privacidade', lessons: 4, exam: 11 },
  'empreendedorismo-digital': { title: 'Empreendedorismo e Projetos Digitais', lessons: 4, exam: 11 },
  'roblox-studio-luau': { title: 'Criação de Jogos com Roblox Studio e Luau', lessons: 4, exam: 11 },
  'inteligencia-artificial': { title: 'Inteligência Artificial e Pensamento Crítico', lessons: 4, exam: 11 }
};
const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }
  });
}
function nowIso() { return new Date().toISOString(); }
function randomBytes(length) { const bytes = new Uint8Array(length); crypto.getRandomValues(bytes); return bytes; }
function toBase64Url(bytes) {
  let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function fromBase64Url(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized + '='.repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
async function digest(value) {
  const result = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return toBase64Url(new Uint8Array(result));
}
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: fromBase64Url(salt), iterations: PASSWORD_ITERATIONS, hash: 'SHA-256' }, key, 256);
  return toBase64Url(new Uint8Array(bits));
}
function constantTimeEqual(a, b) {
  const x = encoder.encode(String(a)); const y = encoder.encode(String(b));
  let diff = x.length ^ y.length;
  const max = Math.max(x.length, y.length);
  for (let i = 0; i < max; i++) diff |= (x[i % (x.length || 1)] || 0) ^ (y[i % (y.length || 1)] || 0);
  return diff === 0;
}
function cleanText(value, max) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function normalizeUsername(value) { return cleanText(value, 24).toLowerCase(); }
function validUsername(value) { return /^[a-z0-9._-]{3,24}$/.test(value); }
function validPassword(value) { return typeof value === 'string' && value.length >= 10 && value.length <= 128; }
function getAllowedOrigins(env) { return String(env.ALLOWED_ORIGIN || '').split(',').map(x => x.trim()).filter(Boolean); }
function corsHeaders(request, env) {
  const origin = request.headers.get('Origin');
  const allowed = getAllowedOrigins(env);
  const headers = { 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,Authorization', 'Access-Control-Max-Age': '86400' };
  if (origin && allowed.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}
function originAllowed(request, env) {
  const origin = request.headers.get('Origin');
  return !origin || getAllowedOrigins(env).includes(origin);
}
async function bodyJson(request) {
  const length = Number(request.headers.get('Content-Length') || 0);
  if (length > MAX_STATE_BYTES + 20000) throw new Error('Requisição muito grande.');
  try { return await request.json(); } catch { throw new Error('JSON inválido.'); }
}
async function rateLimit(request, env, key, limit, windowSeconds) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const bucket = await digest(`${ip}:${key}`);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(`INSERT INTO rate_limits(bucket_key,window_start,attempts) VALUES(?,?,1)
    ON CONFLICT(bucket_key) DO UPDATE SET
      attempts=CASE WHEN window_start < ? THEN 1 ELSE attempts+1 END,
      window_start=CASE WHEN window_start < ? THEN ? ELSE window_start END
    RETURNING attempts`).bind(bucket, now, now - windowSeconds, now - windowSeconds, now).first();
  return Number(row?.attempts || 0) <= limit;
}
async function createSession(env, userId) {
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(nowIso()).run();
  await env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(Math.floor(Date.now()/1000)-86400).run();
  const token = toBase64Url(randomBytes(32));
  const tokenHash = await digest(token);
  const createdAt = nowIso();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400000).toISOString();
  await env.DB.prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)').bind(tokenHash, userId, createdAt, expiresAt).run();
  return { token, expiresAt };
}
async function getUser(request, env) {
  const authorization = request.headers.get('Authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token || token.length > 256) return null;
  const tokenHash = await digest(token);
  const row = await env.DB.prepare(`SELECT users.id,users.username,users.display_name,sessions.token_hash
    FROM sessions JOIN users ON users.id=sessions.user_id
    WHERE sessions.token_hash=? AND sessions.expires_at>?`).bind(tokenHash, nowIso()).first();
  return row || null;
}
function randomRecoveryCode() { return toBase64Url(randomBytes(9)).toUpperCase(); }
function publicCertificate(row) {
  return { valid: !row.revoked_at, code: row.public_code, studentName: row.student_name, courseTitle: row.course_title, score: row.score, scoreTotal: row.score_total, issuedAt: row.issued_at, revoked: Boolean(row.revoked_at) };
}

async function handle(request, env) {
  if (!env.DB) return json({ error: 'Binding D1 DB não configurado no Worker.' }, 503);
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();
  if (method === 'GET' && path === '/') return json({ service: 'Academy 085 API', version: '1.0 V7.00', status: 'online' });

  if (method === 'POST' && path === '/v1/register') {
    if (!await rateLimit(request, env, 'register', 5, 3600)) return json({ error: 'Muitas tentativas de cadastro. Aguarde e tente novamente.' }, 429);
    const body = await bodyJson(request);
    const username = normalizeUsername(body.username);
    const password = body.password;
    if (!validUsername(username)) return json({ error: 'Use de 3 a 24 caracteres: letras, números, ponto, hífen ou sublinhado.' }, 400);
    if (!validPassword(password)) return json({ error: 'A senha deve ter entre 10 e 128 caracteres.' }, 400);
    const id = toBase64Url(randomBytes(18));
    const salt = toBase64Url(randomBytes(16));
    const hash = await passwordHash(password, salt);
    const displayName = cleanText(body.displayName, 48);
    const recoveryCodes = Array.from({ length: 8 }, randomRecoveryCode);
    const createdAt = nowIso();
    const statements = [env.DB.prepare('INSERT INTO users(id,username,display_name,password_salt,password_hash,created_at) VALUES(?,?,?,?,?,?)').bind(id, username, displayName, salt, hash, createdAt)];
    for (const code of recoveryCodes) statements.push(env.DB.prepare('INSERT INTO recovery_codes(code_hash,user_id,created_at) VALUES(?,?,?)').bind(await digest(code), id, createdAt));
    try { await env.DB.batch(statements); }
    catch (error) {
      if (String(error).toLowerCase().includes('unique')) return json({ error: 'Esse nome de usuário já está em uso.' }, 409);
      throw error;
    }
    const session = await createSession(env, id);
    return json({ token: session.token, expiresAt: session.expiresAt, username, recoveryCodes }, 201);
  }

  if (method === 'POST' && path === '/v1/login') {
    if (!await rateLimit(request, env, 'login', 10, 900)) return json({ error: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' }, 429);
    const body = await bodyJson(request);
    const username = normalizeUsername(body.username);
    const password = body.password;
    if (!validUsername(username) || typeof password !== 'string' || password.length > 128) return json({ error: 'Usuário ou senha inválidos.' }, 401);
    const user = await env.DB.prepare('SELECT id,username,password_salt,password_hash FROM users WHERE username=?').bind(username).first();
    const candidate = user ? await passwordHash(password, user.password_salt) : await passwordHash(password, toBase64Url(new Uint8Array(16)));
    if (!user || !constantTimeEqual(candidate, user.password_hash)) return json({ error: 'Usuário ou senha inválidos.' }, 401);
    const session = await createSession(env, user.id);
    return json({ token: session.token, expiresAt: session.expiresAt, username: user.username });
  }

  if (method === 'POST' && path === '/v1/recover') {
    if (!await rateLimit(request, env, 'recover', 6, 3600)) return json({ error: 'Muitas tentativas de recuperação. Aguarde e tente novamente.' }, 429);
    const body = await bodyJson(request);
    const username = normalizeUsername(body.username);
    const code = cleanText(body.recoveryCode, 64).toUpperCase();
    if (!validUsername(username) || !validPassword(body.newPassword) || !code) return json({ error: 'Informe usuário, código válido e uma nova senha de pelo menos 10 caracteres.' }, 400);
    const user = await env.DB.prepare('SELECT id FROM users WHERE username=?').bind(username).first();
    if (!user) return json({ error: 'Usuário ou código de recuperação inválido.' }, 400);
    const codeHash = await digest(code);
    const recovery = await env.DB.prepare('SELECT code_hash FROM recovery_codes WHERE code_hash=? AND user_id=? AND used_at IS NULL').bind(codeHash, user.id).first();
    if (!recovery) return json({ error: 'Usuário ou código de recuperação inválido.' }, 400);
    const salt = toBase64Url(randomBytes(16));
    const hash = await passwordHash(body.newPassword, salt);
    const consumed = await env.DB.prepare('UPDATE recovery_codes SET used_at=? WHERE code_hash=? AND user_id=? AND used_at IS NULL').bind(nowIso(), codeHash, user.id).run();
    if (!consumed.meta || consumed.meta.changes !== 1) return json({ error: 'Usuário ou código de recuperação inválido.' }, 400);
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET password_salt=?,password_hash=? WHERE id=?').bind(salt, hash, user.id),
      env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(user.id)
    ]);
    return json({ message: 'Senha redefinida. Entre novamente com a nova senha.' });
  }

  if (method === 'GET' && path.startsWith('/v1/certificates/')) {
    const code = cleanText(decodeURIComponent(path.slice('/v1/certificates/'.length)), 100);
    if (!code) return json({ error: 'Código não informado.' }, 400);
    const row = await env.DB.prepare('SELECT public_code,student_name,course_title,score,score_total,issued_at,revoked_at FROM certificates WHERE public_code=?').bind(code).first();
    if (!row) return json({ error: 'Certificado não encontrado.' }, 404);
    return json(publicCertificate(row));
  }

  const user = await getUser(request, env);
  if (!user) return json({ error: 'Sessão inválida ou expirada. Entre novamente.' }, 401);

  if (method === 'GET' && path === '/v1/me') return json({ id: user.id, username: user.username, displayName: user.display_name });
  if (method === 'POST' && path === '/v1/logout') {
    const token = (request.headers.get('Authorization') || '').slice(7).trim();
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await digest(token)).run();
    return json({ ok: true });
  }
  if (path === '/v1/sync' && method === 'GET') {
    const row = await env.DB.prepare('SELECT state_json,updated_at FROM user_state WHERE user_id=?').bind(user.id).first();
    let state = {};
    if (row) { try { state = JSON.parse(row.state_json); } catch { state = {}; } }
    return json({ state, updatedAt: row?.updated_at || null });
  }
  if (path === '/v1/sync' && method === 'PUT') {
    const body = await bodyJson(request);
    if (!body.state || typeof body.state !== 'object' || Array.isArray(body.state)) return json({ error: 'Estado inválido.' }, 400);
    const serialized = JSON.stringify(body.state);
    if (encoder.encode(serialized).length > MAX_STATE_BYTES) return json({ error: 'O progresso enviado excede o limite permitido.' }, 413);
    const updatedAt = nowIso();
    const expected = body.expectedUpdatedAt || null;
    let result;
    if (expected === null) {
      result = await env.DB.prepare(`INSERT INTO user_state(user_id,state_json,updated_at) VALUES(?,?,?)
        ON CONFLICT(user_id) DO NOTHING`).bind(user.id, serialized, updatedAt).run();
    } else {
      result = await env.DB.prepare('UPDATE user_state SET state_json=?,updated_at=? WHERE user_id=? AND updated_at=?')
        .bind(serialized, updatedAt, user.id, expected).run();
    }
    if (!result.meta || result.meta.changes !== 1) return json({ error: 'O progresso mudou em outro dispositivo. Sincronize novamente.' }, 409);
    return json({ ok: true, updatedAt });
  }
  if (method === 'POST' && path === '/v1/certificates') {
    const body = await bodyJson(request);
    const courseId = cleanText(body.courseId, 80);
    const course = COURSE_CATALOG[courseId];
    const courseTitle = cleanText(body.courseTitle, 120);
    const studentName = cleanText(body.studentName, 48) || user.display_name || user.username;
    const score = Number(body.score), scoreTotal = Number(body.scoreTotal);
    const completedLessons = Number(body.completedLessons), totalLessons = Number(body.totalLessons);
    if (!course || courseTitle !== course.title || totalLessons !== course.lessons || completedLessons !== course.lessons || scoreTotal !== course.exam || !Number.isInteger(score) || score < Math.ceil(course.exam * 0.8) || body.passed !== true) {
      return json({ error: 'Os requisitos informados para emissão do certificado não foram atendidos.' }, 400);
    }
    const existing = await env.DB.prepare('SELECT public_code,issued_at FROM certificates WHERE user_id=? AND course_id=?').bind(user.id,courseId).first();
    if (existing) return json({ code: existing.public_code, issuedAt: existing.issued_at, verifyPath: `/v1/certificates/${existing.public_code}`, alreadyIssued: true });
    const code = `A085-${toBase64Url(randomBytes(18)).toUpperCase()}`;
    const issuedAt = nowIso();
    try {
      await env.DB.prepare(`INSERT INTO certificates(public_code,user_id,course_id,course_title,student_name,score,score_total,issued_at)
        VALUES(?,?,?,?,?,?,?,?)`).bind(code,user.id,courseId,courseTitle,studentName,score,scoreTotal,issuedAt).run();
    } catch (error) {
      if (String(error).toLowerCase().includes('unique')) {
        const raced = await env.DB.prepare('SELECT public_code,issued_at FROM certificates WHERE user_id=? AND course_id=?').bind(user.id,courseId).first();
        if (raced) return json({ code: raced.public_code, issuedAt: raced.issued_at, verifyPath: `/v1/certificates/${raced.public_code}`, alreadyIssued: true });
      }
      throw error;
    }
    return json({ code, issuedAt, verifyPath: `/v1/certificates/${code}` }, 201);
  }
  if (method === 'GET' && path === '/v1/certificates') {
    const result = await env.DB.prepare('SELECT public_code,course_title,student_name,score,score_total,issued_at,revoked_at FROM certificates WHERE user_id=? ORDER BY issued_at DESC LIMIT 100').bind(user.id).all();
    return json({ certificates: (result.results || []).map(publicCertificate) });
  }
  return json({ error: 'Rota não encontrada.' }, 404);
}

export default {
  async fetch(request, env) {
    const headers = corsHeaders(request, env);
    if (!originAllowed(request, env)) return json({ error: 'Origem não autorizada.' }, 403, headers);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    try { return await handle(request, env).then(response => {
      const merged = new Headers(response.headers);
      for (const [key, value] of Object.entries(headers)) merged.set(key, value);
      return new Response(response.body, { status: response.status, headers: merged });
    }); }
    catch (error) {
      return json({ error: 'Erro interno da API. Tente novamente.' }, 500, headers);
    }
  }
};
