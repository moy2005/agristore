// Invernadero ilustrado que responde a los controles: la ventana de techo se abre, el riego cae
// sobre las camas y los ventiladores giran. Todo se dibuja en un lienzo 2D, de lejos a cerca.
//
// dibujar(ctx, { W, H, VX, HO, FO }, { t, sol, crece, casa, ventana, giro, vel, agua, humedo, senal })
//   W, H medida del lienzo · VX punto de fuga · HO horizonte · FO distancia focal
//   sol, crece, casa: avance de la aparición (0 a 1) · ventana, vel, agua, humedo: estado (0 a 1)

import { limitar as cl, mezclar as mix, mezclarColor as mc, tramo } from '../escena/curvas';

const TAU = Math.PI * 2;
const suave = (x) => tramo(x, 0, 1);
const rnd = (a, b) => {
  const j = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return j - Math.floor(j);
};

const CH = 0.8,
  A = 0.98,
  Z0 = 1.95,
  Z1 = 7.2,
  PARED = 0.6,
  CIMA = 1.44,
  ARCOS = [Z0, 2.45, 3.05, 3.8, 4.75, 5.9, Z1];
// perfil del arco: s de -1 (piso izq.) a 1 (piso der.)
const perfil = (s) => {
  const q = Math.abs(s),
    l = Math.sign(s) || 1;
  if (q > 0.62) return [l * A, PARED * (1 - (q - 0.62) / 0.38)];
  const a = ((q / 0.62) * Math.PI) / 2;
  return [l * A * Math.pow(Math.sin(a), 0.92), PARED + (CIMA - PARED) * Math.pow(Math.cos(a), 0.86)];
};

export function dibujar(c, V, S) {
  const { W, H, VX, HO, FO } = V,
    { t } = S,
    P = (X, Y, z) => [VX + (X * FO) / z, HO + ((CH - Y) * FO) / z],
    ruta = (...p) => {
      c.beginPath();
      p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q)));
    };
  const u1 = FO / 640;
  // cielo fresco
  let g = c.createLinearGradient(0, 0, 0, HO);
  g.addColorStop(0, '#17573f');
  g.addColorStop(0.45, '#4f9f83');
  g.addColorStop(0.8, '#a9d8c2');
  g.addColorStop(1, '#dff1e6');
  c.fillStyle = g;
  c.fillRect(0, 0, W, HO + 2);
  const sx = VX + 210 * u1,
    sy = HO - 250 * u1;
  g = c.createRadialGradient(sx, sy, 0, sx, sy, 620 * u1);
  g.addColorStop(0, `rgba(250,255,246,${0.75 * S.sol})`);
  g.addColorStop(0.25, `rgba(232,250,238,${0.32 * S.sol})`);
  g.addColorStop(1, 'rgba(232,250,238,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const loma = (y, a, b, f, c1, c2) => {
    f /= u1;
    const g = c.createLinearGradient(0, y - b * 1.4, 0, HO + 20);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8)
      c.lineTo(x, y - Math.sin(x * f + a) * b - Math.sin(x * f * 2.3 + a * 2) * b * 0.35);
    c.lineTo(W, H);
    c.fill();
  };
  const L = (1 - S.crece) * 70 * u1;
  loma(HO - 44 * u1 + L, 1.0, 40 * u1, 0.005, '#8ec6ad', '#c6e5d5');
  loma(HO - 16 * u1 + L * 0.7, 3.4, 26 * u1, 0.0068, '#5fa888', '#a3d2b9');
  loma(HO + 2 * u1 + L * 0.4, 5.2, 11 * u1, 0.011, '#3f8c67', '#79b796');
  // suelo y surcos
  g = c.createLinearGradient(0, HO, 0, H);
  g.addColorStop(0, '#6fae88');
  g.addColorStop(0.16, '#3f8a5d');
  g.addColorStop(0.55, '#1f6340');
  g.addColorStop(1, '#0f3d2a');
  c.fillStyle = g;
  c.fillRect(0, HO + 3, W, H);
  for (let i = -18; i <= 18; i++) {
    const X = i * 0.56;
    if (Math.abs(X) < A + 0.22) continue;
    ruta(P(X - 0.15, 0, 1), P(X + 0.15, 0, 1), P(X, 0, 30));
    c.fillStyle = 'rgba(9,44,28,.34)';
    c.fill();
  }
  // plantas de afuera y de adentro, de lejos a cerca
  const hoja = (x, y, l, a, c1, c2) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = c1;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(l * 0.18, -l * 0.42, l * 0.62, -l * 0.5, l, -l * 0.12);
    c.quadraticCurveTo(l * 0.5, -l * 0.1, 0, 0);
    c.fill();
    c.fillStyle = c2;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(l * 0.5, -l * 0.1, l, -l * 0.12);
    c.bezierCurveTo(l * 0.7, l * 0.22, l * 0.25, l * 0.2, 0, 0);
    c.fill();
    c.restore();
  };
  const planta = (X, z, alto, gw, viento) => {
    if (gw <= 0) return;
    const q = rnd(X, z),
      k = FO / z,
      [x, y] = P(X, 0, z),
      u = k * (alto + q * 0.06) * gw;
    if (x < -80 || x > W + 80 || y > H + u) return;
    const far = cl((z - 1.4) / 13),
      vi = (Math.sin(t * 1.5 + X * 0.9 - z * 0.6) * 0.055 + Math.sin(t * 3.1 + q * 9) * 0.018) * viento;
    const c1 = mc('#8fd06a', '#8cc7a2', far),
      c2 = mc('#37944c', '#6fb08c', far),
      c3 = mc('#bfe88c', '#a9d8b8', far);
    c.fillStyle = 'rgba(6,34,21,.30)';
    c.beginPath();
    c.ellipse(x, y, u * 0.5, u * 0.09, 0, 0, 7);
    c.fill();
    c.strokeStyle = c2;
    c.lineCap = 'round';
    c.lineWidth = Math.max(0.8, u * 0.055);
    const tx = x + vi * u * 1.6,
      ty = y - u;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x, y - u * 0.5, tx, ty);
    c.stroke();
    const n = z < 9 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const h = 0.3 + i * (n > 3 ? 0.225 : 0.32),
        xx = mix(x, tx, h * h),
        yy = y - u * h,
        g2 = 0.72 + 0.28 * Math.sin(q * 30 + i * 2.1),
        g3 = 0.72 + 0.28 * Math.cos(q * 23 + i * 1.7),
        l = u * (0.86 - i * 0.13) * cl(gw * 1.6 - i * 0.22);
      if (l <= 0) continue;
      const an = -0.16 - i * 0.24;
      hoja(xx, yy, l * g2, an - q * 0.18 + vi, i > 1 ? c3 : c1, c2);
      c.save();
      c.translate(xx, yy);
      c.scale(-1, 1);
      c.translate(-xx, -yy);
      hoja(xx, yy, l * g3, an - 0.05 + q * 0.12 - vi, i > 1 ? c1 : c2, mc('#25743c', '#5da07c', far));
      c.restore();
    }
  };
  const brota = (X, z) => suave((S.crece * 2.1 - Math.hypot(X * 0.16, Math.log(z / 2) * 0.45)) / 0.8);
  for (let z = 22; z > 1.12; z /= 1.17)
    for (let i = -26; i <= 26; i++) {
      const X = i * 0.56 + (rnd(i, z) - 0.5) * 0.08;
      if (Math.abs(i * 0.56) < A + 0.22) continue;
      if (z < 1.7 && Math.abs(X) < 1.5) continue;
      planta(X, z, 0.25, brota(X, z), 1);
    }
  // neblina del horizonte
  g = c.createLinearGradient(0, HO - 34 * u1, 0, HO + 60 * u1);
  g.addColorStop(0, 'rgba(229,244,235,0)');
  g.addColorStop(0.42, 'rgba(229,244,235,.62)');
  g.addColorStop(1, 'rgba(229,244,235,0)');
  c.fillStyle = g;
  c.fillRect(0, HO - 40 * u1, W, 110 * u1);
  // ---- invernadero
  const sube = (i) => suave(S.casa * 1.9 - i * 0.15),
    AR = ARCOS.length;
  const anillo = (z, k, s0 = -1, s1 = 1, n = 60) => {
    const r = [];
    for (let i = 0; i <= n; i++) {
      const [X, Y] = perfil(mix(s0, s1, i / n));
      r.push(P(X, Y * k, z));
    }
    return r;
  };
  if (S.casa > 0) {
    const k0 = sube(0);
    // piso, camas de cultivo
    c.globalAlpha = k0;
    ruta(P(-A, 0, Z0), P(A, 0, Z0), P(A, 0, Z1), P(-A, 0, Z1));
    g = c.createLinearGradient(0, P(0, 0, Z1)[1], 0, P(0, 0, Z0)[1]);
    g.addColorStop(0, '#d5eadb');
    g.addColorStop(1, '#a9cdb5');
    c.fillStyle = g;
    c.fill();
    const h2 = S.humedo;
    for (const l of [-1, 1]) {
      const a = l * 0.22,
        b = l * 0.84,
        y = 0.06;
      ruta(P(a, y, Z0 + 0.04), P(b, y, Z0 + 0.04), P(b, y, Z1), P(a, y, Z1));
      g = c.createLinearGradient(0, P(0, 0, Z1)[1], 0, P(0, 0, Z0)[1]);
      g.addColorStop(0, mc('#7d6a55', '#5d4d3e', h2));
      g.addColorStop(1, mc('#6a5341', '#3a2b21', h2));
      c.fillStyle = g;
      c.fill();
      ruta(P(a, y, Z0 + 0.04), P(b, y, Z0 + 0.04), P(b, 0, Z0 + 0.02), P(a, 0, Z0 + 0.02));
      c.fillStyle = '#c79f70';
      c.fill();
      ruta(P(a, y, Z0 + 0.04), P(a, y, Z1), P(a, 0, Z1), P(a, 0, Z0 + 0.04));
      c.fillStyle = '#a98456';
      c.fill();
    }
    // fondo
    const bk = anillo(Z1, sube(AR - 1));
    ruta(...bk);
    c.closePath();
    g = c.createLinearGradient(0, bk[30][1], 0, bk[0][1]);
    g.addColorStop(0, 'rgba(250,255,251,.92)');
    g.addColorStop(1, 'rgba(214,238,223,.92)');
    c.fillStyle = g;
    c.fill();
    c.globalAlpha = 1;
    const cinta = (i) => {
      const za = ARCOS[i],
        zb = ARCOS[i + 1],
        ka = sube(i),
        kb = sube(i + 1);
      if (kb <= 0) return;
      const n = 30;
      for (let j = 0; j < n; j++) {
        const s0 = -1 + (2 * j) / n,
          s1 = -1 + (2 * (j + 1)) / n,
          sm = (s0 + s1) / 2;
        if (S.ventana > 0.02 && i < 2 && sm > 0.12 && sm < 0.47) continue;
        const [xa, ya] = perfil(s0),
          [xb, yb] = perfil(s1);
        ruta(P(xa, ya * ka, za), P(xb, yb * ka, za), P(xb, yb * kb, zb), P(xa, ya * kb, zb));
        const br =
          0.13 +
          0.24 * Math.pow(cl(1 - Math.abs(sm - 0.34) / 0.3), 2) +
          0.1 * Math.pow(cl(1 - Math.abs(sm + 0.5) / 0.18), 2);
        c.fillStyle = `rgba(244,253,248,${br * Math.min(ka, kb)})`;
        c.fill();
      }
    };
    const tubo = (pts, w) => {
      ruta(...pts);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(70,118,96,.75)';
      c.lineWidth = w;
      c.stroke();
      c.strokeStyle = '#f2faf5';
      c.lineWidth = w * 0.62;
      c.stroke();
    };
    const zs = [];
    for (let z = Z1 - 0.3; z > Z0 + 0.06; z /= 1.16) zs.push(z);
    for (let i = AR - 1; i >= 0; i--) {
      const zf = ARCOS[i];
      if (i < AR - 1) {
        for (const z of zs)
          if (z >= zf && z < ARCOS[i + 1]) {
            for (const X of [-0.68, -0.38, 0.38, 0.68]) {
              c.save();
              c.translate(0, (-0.06 * FO) / z);
              planta(X, z, 0.25, suave(S.casa * 2.2 - 1 - i * 0.06), 0.35 + S.vel * 1.5);
              c.restore();
            }
          }
        for (const X of [-0.53, 0.53]) {
          const zb = ARCOS[i + 1],
            ks = sube(i),
            zm = zf + 0.1,
            k = FO / zm,
            [x, y] = P(X, 0.66 * ks, zm);
          if (S.agua > 0)
            for (let n = 0; n < 34; n++) {
              const q = (t * 1.15 + rnd(n, i + X)) % 1,
                an = (rnd(n * 3, i) - 0.5) * 2,
                dx = an * 0.34 * Math.pow(q, 0.7),
                dy = 0.6 * q * q + 0.02,
                r = k * 0.0065 * (0.7 + 0.6 * rnd(n, 7));
              c.strokeStyle = `rgba(232,250,255,${S.agua * (1 - q * 0.55) * 0.95})`;
              c.lineWidth = Math.max(0.7, r * 1.5);
              c.lineCap = 'round';
              c.beginPath();
              c.moveTo(x + dx * k, y + dy * k);
              c.lineTo(x + (dx + an * 0.01) * k, y + (dy + 0.022 + 0.035 * q) * k);
              c.stroke();
            }
          ruta(P(X, 0.66 * ks, zf), P(X, 0.66 * sube(i + 1), zb));
          c.strokeStyle = '#17352a';
          c.lineWidth = Math.max(1, (FO / zf) * 0.016);
          c.stroke();
          c.fillStyle = '#17352a';
          c.beginPath();
          c.roundRect(x - k * 0.014, y, k * 0.028, k * 0.045, k * 0.008);
          c.fill();
          c.fillStyle = '#5fb52e';
          c.fillRect(x - k * 0.014, y + k * 0.03, k * 0.028, k * 0.012);
        }
        cinta(i);
        for (const s of [-0.62, -0.31, 0, 0.31, 0.62]) {
          const [X, Y] = perfil(s),
            w = s === 0 ? 0.016 : 0.011;
          tubo([P(X, Y * sube(i), zf), P(X, Y * sube(i + 1), ARCOS[i + 1])], Math.max(1, (FO / zf) * w));
        }
      }
      const kk = sube(i);
      if (kk > 0) tubo(anillo(zf, kk), Math.max(1.4, (FO / zf) * (i ? 0.02 : 0.032)));
    }
    // ventana de techo: gira sobre la cumbrera y deja entrar luz
    const zA = Z0,
      zB = ARCOS[2],
      vis = cl(S.casa * 3 - 2);
    if (vis > 0) {
      const [hx, hy] = perfil(0.12),
        ang = S.ventana * 0.78,
        giraP = (s) => {
          const [X, Y] = perfil(s),
            dx = X - hx,
            dy = Y - hy;
          return [hx + dx * Math.cos(ang) - dy * Math.sin(ang), hy + dx * Math.sin(ang) + dy * Math.cos(ang)];
        };
      const N = 14,
        fr = [],
        at = [];
      for (let j = 0; j <= N; j++) {
        const q = giraP(mix(0.12, 0.47, j / N));
        fr.push(P(...q, zA));
        at.push(P(...q, zB));
      }
      c.globalAlpha = vis;
      if (S.ventana > 0.02) {
        const [x1, y1] = P(...perfil(0.14), zA),
          [x2, y2] = P(...perfil(0.46), zA),
          [x3, y3] = P(0.2, 0.1, 2.6),
          [x4, y4] = P(-0.62, 0.1, 2.6);
        g = c.createLinearGradient(x2, y1, x4, y4);
        g.addColorStop(0, `rgba(255,255,246,${0.55 * S.ventana})`);
        g.addColorStop(1, 'rgba(255,255,246,0)');
        c.fillStyle = g;
        ruta([x1, y1], [x2, y2], [x3, y3], [x4, y4]);
        c.fill();
      }
      ruta(...fr, ...at.slice().reverse());
      c.closePath();
      g = c.createLinearGradient(fr[0][0], fr[0][1], fr[N][0], fr[N][1]);
      g.addColorStop(0, 'rgba(240,252,245,.60)');
      g.addColorStop(1, 'rgba(255,255,255,.88)');
      c.fillStyle = S.ventana > 0.02 ? g : 'rgba(244,253,248,.12)';
      c.fill();
      const w = (FO / zA) * 0.018;
      tubo([fr[0], at[0]], w);
      tubo(at, w * 0.7);
      tubo([fr[N], at[N]], w);
      tubo(fr, w * 1.5);
      if (S.ventana > 0.05) {
        const [px, py] = perfil(0.47);
        tubo([P(px, py, zA), P(...giraP(0.4), zA)], w * 0.7);
      }
      c.globalAlpha = 1;
    }
    // ventiladores
    const fv = suave(S.casa * 3 - 1.9);
    for (const l of [-1, 1])
      if (fv > 0) {
        const z = Z0 + 0.03,
          k = FO / z,
          [x, y] = P(l * 0.6, 0.9, z),
          r = k * 0.155 * fv;
        c.strokeStyle = '#eef7f1';
        c.lineWidth = k * 0.014;
        ruta([x, y - r], P(l * 0.6, 1.28, z));
        c.stroke();
        c.fillStyle = '#17352a';
        c.beginPath();
        c.roundRect(x - r, y - r, 2 * r, 2 * r, r * 0.26);
        c.fill();
        c.fillStyle = '#0c2219';
        c.beginPath();
        c.arc(x, y, r * 0.87, 0, 7);
        c.fill();
        const des = cl(S.vel * 1.25 - 0.15);
        for (let e = 0; e < 4; e++) {
          c.globalAlpha = e ? (des * 0.3) / e : 1 - des * 0.35;
          for (let n = 0; n < 7; n++) {
            c.save();
            c.translate(x, y);
            c.rotate(S.giro * l - e * 0.16 * l + (n * TAU) / 7);
            c.fillStyle = '#a9c9b8';
            c.beginPath();
            c.moveTo(r * 0.16, -r * 0.08);
            c.quadraticCurveTo(r * 0.58, -r * 0.4, r * 0.8, -r * 0.16);
            c.quadraticCurveTo(r * 0.62, r * 0.06, r * 0.16, r * 0.12);
            c.fill();
            c.restore();
          }
        }
        c.globalAlpha = 1;
        c.fillStyle = '#eef7f1';
        c.beginPath();
        c.arc(x, y, r * 0.2, 0, 7);
        c.fill();
        c.strokeStyle = 'rgba(238,247,241,.55)';
        c.lineWidth = Math.max(0.7, r * 0.025);
        for (const q of [0.45, 0.68, 0.87]) {
          c.beginPath();
          c.arc(x, y, r * q, 0, 7);
          c.stroke();
        }
      }
    // sensor de aire al centro y sensor de suelo
    const sv = suave(S.casa * 3 - 2.1);
    if (sv > 0) {
      const z = Z0 + 0.05,
        k = FO / z,
        [x, yt] = P(0, CIMA * sube(0), z),
        y = mix(yt, P(0, 1.02, z)[1], sv),
        w = k * 0.085,
        onda = (x, y, r) => {
          for (let n = 0; n < 3; n++) {
            const q = (t * 0.42 + n / 3) % 1;
            c.strokeStyle = `rgba(255,255,255,${(1 - q) * 0.95 * S.senal})`;
            c.lineWidth = k * 0.01;
            for (const l of [0, Math.PI]) {
              c.beginPath();
              c.arc(x, y, r * (0.55 + q * 1.5), l - 0.62, l + 0.62);
              c.stroke();
            }
          }
        };
      ruta([x, yt], [x, y]);
      c.strokeStyle = '#17352a';
      c.lineWidth = k * 0.009;
      c.stroke();
      onda(x, y + w * 0.7, k * 0.17);
      c.fillStyle = 'rgba(9,44,28,.25)';
      c.beginPath();
      c.roundRect(x - w + k * 0.008, y + k * 0.014, 2 * w, w * 1.7, k * 0.025);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.roundRect(x - w, y, 2 * w, w * 1.7, k * 0.025);
      c.fill();
      c.fillStyle = '#1c7c3f';
      c.beginPath();
      c.arc(x + w * 0.62, y + w * 0.38, k * 0.011, 0, 7);
      c.fill();
      c.fillStyle = '#17352a';
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 4; b++) {
          c.beginPath();
          c.roundRect(x - w * 0.7 + b * w * 0.3, y + w * 0.55 + a * w * 0.32, w * 0.19, w * 0.17, 1);
          c.fill();
        }
      const [bx, by] = P(-0.53, 0.06, Z0 + 0.1);
      c.fillStyle = '#17352a';
      c.fillRect(bx - k * 0.016, by - k * 0.3 * sv, k * 0.032, k * 0.3 * sv);
      c.fillStyle = '#fff';
      c.beginPath();
      c.roundRect(bx - k * 0.042, by - k * 0.38 * sv, k * 0.084, k * 0.11, k * 0.02);
      c.fill();
      c.fillStyle = '#1c7c3f';
      c.beginPath();
      c.arc(bx, by - k * 0.325 * sv, k * 0.012, 0, 7);
      c.fill();
    }
  }
}
