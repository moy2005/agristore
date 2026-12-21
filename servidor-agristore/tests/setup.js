// Se carga antes que cualquier módulo de la app (node --import): activa el modo de pruebas.
process.env.NODE_ENV = 'test';
// Las pruebas de rutas no llaman a Cloudflare; el middleware se prueba aparte con un verificador simulado.
process.env.TURNSTILE_SECRET_KEY = '';
