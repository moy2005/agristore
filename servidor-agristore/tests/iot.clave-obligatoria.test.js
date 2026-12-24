// Con IOT_REQUIRE_DEVICE_KEY=true, el alta de un dispositivo entrega su clave de una vez.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

process.env.IOT_REQUIRE_DEVICE_KEY = 'true';
const { startServer, createUserInDb, login, cleanup, testMac } = await import('./helpers.js');

let request, stop, token;

before(async () => {
    ({ request, stop } = await startServer());
    const cliente = await createUserInDb();
    token = await login(request, cliente.email);
});

after(async () => {
    await cleanup();
    await stop();
    await mongoose.disconnect();
});

describe('clave obligatoria', () => {
    it('el equipo recién agregado ya puede reportar con la clave que se entregó', async () => {
        const macAddress = testMac();
        const alta = await request('POST', '/dispositivos', { token, body: { macAddress, name: 'Invernadero sur' } });
        assert.equal(alta.status, 201);
        assert.match(alta.body.clave, /^agk_[\w-]{32}$/);
        assert.equal(alta.body.hasKey, true);
        assert.equal(alta.body.keyHash, undefined);

        const lectura = { macAddress, temperatura: 24, humedad: 60, humedadSuelo: 40, ventanaAbierta: false, ventiladorActivo: false, ventiladorVelocidad: 0, riegoActivo: false };
        assert.equal((await request('POST', '/estado-dispositivo', { body: lectura })).status, 401);
        assert.equal((await request('POST', '/estado-dispositivo', { headers: { 'X-Device-Key': alta.body.clave }, body: lectura })).status, 201);
    });
});
