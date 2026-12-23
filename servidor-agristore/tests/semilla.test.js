// El catálogo inicial debe estar completo: sin nombres repetidos, con su categoría y con su imagen.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { categorias, productos, slugDe } from '../scripts/datos/catalogo.js';
import * as contenido from '../scripts/datos/contenido.js';
import { declaracionSchema, politicaSchema, preguntaSchema } from '../src/modules/empresa/empresa.schema.js';
import { COSTO_ENVIO, ENVIO_GRATIS_DESDE } from '../src/modules/pedidos/pedidos.controller.js';
import { REFRESH_DIAS } from '../src/libs/sesion.js';
import { LECTURA_RETENCION_DIAS } from '../src/modules/iot/lectura.model.js';

const publico = (ruta) => new URL(`../../cliente-agristore/public/img/${ruta}`, import.meta.url);

describe('catálogo inicial', () => {
    it('no repite productos ni categorías', () => {
        assert.equal(new Set(productos.map((p) => slugDe(p.name))).size, productos.length);
        assert.equal(new Set(categorias.map((c) => c.slug)).size, categorias.length);
    });

    it('cada producto pertenece a una categoría y ninguna categoría está vacía', () => {
        const slugs = new Set(categorias.map((c) => c.slug));
        assert.deepEqual(productos.filter((p) => !slugs.has(p.categoria)).map((p) => p.name), []);
        const usadas = new Set(productos.map((p) => p.categoria));
        assert.deepEqual([...slugs].filter((s) => !usadas.has(s)), []);
    });

    it('cada producto trae descripción, precio, existencias y ficha técnica', () => {
        for (const p of productos) {
            assert.ok(p.description.length >= 40 && p.price > 0 && Number.isInteger(p.stock) && p.ficha.length >= 3, p.name);
        }
    });

    it('cada oferta rebaja el precio y tiene fecha de término', () => {
        for (const { name, price, oferta } of productos.filter((p) => p.oferta)) {
            assert.ok(oferta.price > 0 && oferta.price < price && /^\d{4}-\d{2}-\d{2}$/.test(oferta.hasta), name);
        }
    });

    it('cada producto y categoría tiene su imagen en el sitio', () => {
        const faltan = [
            ...productos.map((p) => `productos/${slugDe(p.name)}.webp`),
            ...categorias.map((c) => `categorias/${c.slug}.webp`),
        ].filter((ruta) => !existsSync(publico(ruta)));
        assert.deepEqual(faltan, []);
    });
});

describe('textos iniciales', () => {
    const { mision, vision, preguntas, politicas } = contenido;

    it('cumplen las mismas reglas que el panel', () => {
        for (const description of [mision, vision]) declaracionSchema.parse({ title: 'Título', description });
        preguntas.forEach((p) => preguntaSchema.parse(p));
        politicas.forEach((p) => politicaSchema.parse(p));
    });

    it('dicen lo mismo que hace el sistema', () => {
        const pesos = (n) => `$${n.toLocaleString('es-MX')}`;
        const envio = [preguntas[0].respuesta, politicas.find((p) => p.title === 'Envíos').resumen];
        envio.forEach((t) => assert.ok(t.includes(`${pesos(COSTO_ENVIO)} `) && t.includes(`${pesos(ENVIO_GRATIS_DESDE)}.`), t));
        assert.ok(politicas.find((p) => p.title === 'Cookies').description.includes(`${REFRESH_DIAS} días`));
        assert.ok(politicas.find((p) => p.title === 'Privacidad').description.includes(`${LECTURA_RETENCION_DIAS} días`));
    });
});
