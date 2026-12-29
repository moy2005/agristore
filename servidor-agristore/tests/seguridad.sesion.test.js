// Sesión con cookies httpOnly: emisión, renovación rotativa, detección de reuso y revocación.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { startServer, createUserInDb, login, cookiesDe, cleanup, PASSWORD } from './helpers.js';
import { TOKEN_SECRET } from '../src/config/env.js';

let request, stop;
const sesiones = () => mongoose.connection.db.collection('sesiones');
const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const valorDe = (cookies, nombre) => cookies.split('; ').find((c) => c.startsWith(`${nombre}=`))?.slice(nombre.length + 1);
const soloRefresh = (cookies) => `refresh=${valorDe(cookies, 'refresh')}`;

// Renueva con la cookie refresh y devuelve las cookies nuevas (access y, si rota, refresh)
const renovar = async (cookies) => {
    const res = await request('POST', '/session/refresh', { token: soloRefresh(cookies) });
    return { ...res, cookies: cookiesDe(res.headers) };
};

before(async () => {
    ({ request, stop } = await startServer());
});

after(async () => {
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('inicio de sesión', () => {
    it('pone dos cookies httpOnly con SameSite=Lax y no devuelve el token en el cuerpo', async () => {
        const user = await createUserInDb();
        const res = await request('POST', '/login', { body: { email: user.email, password: PASSWORD } });
        assert.equal(res.status, 200);
        assert.equal(res.body.token, undefined);
        assert.equal(res.body.email, user.email);

        const setCookie = res.headers.getSetCookie();
        const access = setCookie.find((c) => c.startsWith('access='));
        const refresh = setCookie.find((c) => c.startsWith('refresh='));
        for (const cookie of [access, refresh]) {
            assert.match(cookie, /HttpOnly/i);
            assert.match(cookie, /SameSite=Lax/i);
        }
        assert.match(access, /Path=\/api(;|$)/);
        assert.match(access, /Max-Age=900/);
        // El refresh solo viaja a las rutas de sesión
        assert.match(refresh, /Path=\/api\/session/);
        assert.match(refresh, /Max-Age=604800/);
        // La única legible desde la página dura lo mismo y no dice de quién es la sesión
        const legibles = setCookie.filter((c) => !/HttpOnly/i.test(c));
        assert.equal(legibles.length, 1);
        assert.match(legibles[0], /^sesion=1; Max-Age=604800; Path=\/;/);
    });

    it('el mismo mensaje para correo inexistente y contraseña incorrecta', async () => {
        const user = await createUserInDb();
        const inexistente = await request('POST', '/login', { body: { email: 'nadie@agristore.test', password: PASSWORD } });
        const incorrecta = await request('POST', '/login', { body: { email: user.email, password: 'Otra@2026x' } });
        assert.equal(inexistente.status, 401);
        assert.equal(incorrecta.status, 401);
        assert.deepEqual(inexistente.body, incorrecta.body);
        assert.equal(incorrecta.body.code, 'INVALID_CREDENTIALS');
    });

    it('en la base solo se guarda el hash del refresh token', async () => {
        const user = await createUserInDb();
        const cookies = await login(request, user.email);
        const refresh = valorDe(cookies, 'refresh');
        const doc = await sesiones().findOne({ user: new mongoose.Types.ObjectId(user.id) });
        assert.equal(doc.tokenHash, sha256(refresh));
        assert.ok(!JSON.stringify(doc).includes(refresh));
    });
});

describe('acceso', () => {
    it('la cookie access abre las rutas protegidas', async () => {
        const user = await createUserInDb();
        const cookies = await login(request, user.email);
        const { status, body } = await request('GET', '/profile', { token: cookies });
        assert.equal(status, 200);
        assert.equal(body.email, user.email);
    });

    it('un JWT en la cabecera Authorization ya no se acepta', async () => {
        const user = await createUserInDb();
        const access = valorDe(await login(request, user.email), 'access');
        const { status, body } = await request('GET', '/profile', { headers: { Authorization: `Bearer ${access}` } });
        assert.equal(status, 401);
        assert.equal(body.code, 'NO_TOKEN');
    });

    it('un acceso vencido responde TOKEN_EXPIRED', async () => {
        const user = await createUserInDb();
        const vencido = jwt.sign({ id: user.id, role: 'cliente', exp: Math.floor(Date.now() / 1000) - 60 }, TOKEN_SECRET);
        const { status, body } = await request('GET', '/profile', { token: `access=${vencido}` });
        assert.equal(status, 401);
        assert.equal(body.code, 'TOKEN_EXPIRED');
    });

    it('un JWT firmado con otro algoritmo o sin firma se rechaza', async () => {
        const user = await createUserInDb({ role: 'admin' });
        const sinFirma = jwt.sign({ id: user.id, role: 'admin' }, null, { algorithm: 'none' });
        const { status } = await request('GET', '/users', { token: `access=${sinFirma}` });
        assert.equal(status, 401);
    });
});

describe('renovación', () => {
    it('sin cookie refresh responde 401 NO_SESSION', async () => {
        const { status, body } = await request('POST', '/session/refresh');
        assert.equal(status, 401);
        assert.equal(body.code, 'NO_SESSION');
    });

    it('rota el refresh token y emite un acceso nuevo', async () => {
        const user = await createUserInDb();
        const cookies = await login(request, user.email);
        const res = await renovar(cookies);
        assert.equal(res.status, 204);
        assert.ok(valorDe(res.cookies, 'access'));
        assert.notEqual(valorDe(res.cookies, 'refresh'), valorDe(cookies, 'refresh'));
        assert.equal((await request('GET', '/profile', { token: res.cookies })).status, 200);
    });

    it('dos renovaciones simultáneas con el mismo token no cierran la sesión', async () => {
        const user = await createUserInDb();
        const cookies = await login(request, user.email);
        const [a, b] = await Promise.all([renovar(cookies), renovar(cookies)]);
        assert.equal(a.status, 204);
        assert.equal(b.status, 204);
    });

    it('reutilizar un refresh ya usado revoca toda la sesión (posible robo)', async () => {
        const user = await createUserInDb();
        const original = await login(request, user.email);
        const renovada = await renovar(original);
        assert.equal(renovada.status, 204);

        // Simula que el token original se usó hace más de la ventana de gracia
        await sesiones().updateOne({ tokenHash: sha256(valorDe(original, 'refresh')) }, { $set: { usadoAt: new Date(Date.now() - 60_000) } });

        const robo = await renovar(original);
        assert.equal(robo.status, 401);
        assert.equal(robo.body.code, 'SESSION_EXPIRED');
        // El token legítimo de la misma familia también queda revocado
        assert.equal((await renovar(renovada.cookies)).status, 401);
    });

    it('un refresh inventado responde 401 y borra las cookies', async () => {
        const res = await request('POST', '/session/refresh', { token: 'refresh=inventado' });
        assert.equal(res.status, 401);
        assert.ok(res.headers.getSetCookie().some((c) => /^refresh=;/.test(c)));
        assert.ok(res.headers.getSetCookie().some((c) => /^sesion=;/.test(c)));
    });

    it('si la cuenta se elimina, la sesión ya no se renueva', async () => {
        const admin = await createUserInDb({ role: 'admin' });
        const user = await createUserInDb();
        const cookies = await login(request, user.email);
        const adminCookies = await login(request, admin.email);
        assert.equal((await request('DELETE', `/users/${user.id}`, { token: adminCookies })).status, 204);
        assert.equal((await renovar(cookies)).status, 401);
    });
});

describe('cierre y revocación', () => {
    it('logout revoca el refresh token y borra las cookies', async () => {
        const user = await createUserInDb();
        const cookies = await login(request, user.email);
        const res = await request('POST', '/session/logout', { token: soloRefresh(cookies) });
        assert.equal(res.status, 204);
        const borradas = res.headers.getSetCookie();
        assert.ok(borradas.some((c) => /^access=;/.test(c)));
        assert.ok(borradas.some((c) => /^refresh=;/.test(c)));
        assert.ok(borradas.some((c) => /^sesion=;/.test(c)));
        assert.equal((await renovar(cookies)).status, 401);
    });

    it('cambiar la contraseña cierra las demás sesiones pero no la propia', async () => {
        const user = await createUserInDb();
        const pc = await login(request, user.email);
        const celular = await login(request, user.email);

        const { status } = await request('PUT', `/users/${user.id}`, {
            // Como el navegador: la cookie refresh no se envía fuera de /api/session
            token: `access=${valorDe(pc, 'access')}`,
            body: { currentPassword: PASSWORD, newPassword: 'Nueva@2026x' },
        });
        assert.equal(status, 200);
        assert.equal((await renovar(celular)).status, 401, 'la otra sesión se cierra');
        assert.equal((await renovar(pc)).status, 204, 'la sesión que hizo el cambio sigue');
    });

    it('cambiar el rol de un usuario cierra sus sesiones', async () => {
        const admin = await createUserInDb({ role: 'admin' });
        const user = await createUserInDb();
        const cookies = await login(request, user.email);
        const adminCookies = await login(request, admin.email);
        await request('PUT', `/users/${user.id}`, { token: adminCookies, body: { role: 'admin' } });
        assert.equal((await renovar(cookies)).status, 401);
    });
});
