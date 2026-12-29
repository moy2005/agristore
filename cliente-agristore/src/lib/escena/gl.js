// Lienzo WebGL2 de un solo fragmento que cubre su contenedor. Lo usan la portada y las
// páginas con foto animada. Si el equipo no puede, devuelve null y queda la imagen fija.
//
// Nada de lo pesado detiene la página: el programa se compila en segundo plano y las imágenes se
// decodifican fuera del hilo principal. Por eso solo se puede dibujar después de `textura`.

const VERTICES = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;

const cargarImagen = async (src, premultiplicada) => {
  const respuesta = await fetch(src);
  if (!respuesta.ok) throw new Error(`No se pudo cargar ${src}`);
  return createImageBitmap(await respuesta.blob(), { premultiplyAlpha: premultiplicada ? 'premultiply' : 'none' });
};

// Preguntar si ya compiló sin esta extensión detiene la página hasta que termine
const alCompilar = async (gl, programa, paralelo) => {
  while (paralelo && !gl.isContextLost() && !gl.getProgramParameter(programa, paralelo.COMPLETION_STATUS_KHR)) {
    await new Promise((listo) => setTimeout(listo, 16));
  }
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error('El equipo no pudo preparar la escena');
};

export function crearLienzo(contenedor, fragmento) {
  const canvas = document.createElement('canvas');
  // Sin tarjeta gráfica la dibujaría el procesador, a costa de todo lo demás: mejor la imagen fija
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const paralelo = gl.getExtension('KHR_parallel_shader_compile'); // después de compilar, pedirla también espera

  const programa = gl.createProgram();
  for (const [tipo, fuente] of [
    [gl.VERTEX_SHADER, VERTICES],
    [gl.FRAGMENT_SHADER, fragmento],
  ]) {
    const sombreador = gl.createShader(tipo);
    gl.shaderSource(sombreador, fuente);
    gl.compileShader(sombreador);
    gl.attachShader(programa, sombreador);
  }
  gl.linkProgram(programa);
  const preparado = alCompilar(gl, programa, paralelo).then(() => {
    gl.useProgram(programa);
    // Un triángulo que tapa toda la pantalla
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const posicion = gl.getAttribLocation(programa, 'p');
    gl.enableVertexAttribArray(posicion);
    gl.vertexAttribPointer(posicion, 2, gl.FLOAT, false, 0, 0);
  });
  preparado.catch(() => {}); // el fallo lo recibe quien pide las texturas

  const lugares = {};
  const lugar = (nombre) => (lugares[nombre] ??= gl.getUniformLocation(programa, nombre));

  canvas.setAttribute('aria-hidden', 'true');
  contenedor.append(canvas);

  return {
    canvas,

    // Acepta números y pares: { t: 1, R: [800, 600] }
    uniformes(valores) {
      for (const [nombre, valor] of Object.entries(valores)) {
        if (Array.isArray(valor)) gl.uniform2f(lugar(nombre), ...valor);
        else gl.uniform1f(lugar(nombre), valor);
      }
    },

    // Devuelve la proporción ancho/alto de la imagen
    async textura(unidad, nombre, src, premultiplicada = false) {
      const [imagen] = await Promise.all([cargarImagen(src, premultiplicada), preparado]);
      if (gl.isContextLost()) throw new Error('Lienzo cerrado');
      gl.activeTexture(gl.TEXTURE0 + unidad);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(lugar(nombre), unidad);
      const proporcion = imagen.width / imagen.height;
      imagen.close();
      return proporcion;
    },

    // Cambiar de tamaño espera a la tarjeta gráfica: conviene llamarla antes de subir las texturas
    medida(ancho, alto, densidad) {
      const [w, h] = [Math.round(ancho * densidad), Math.round(alto * densidad)];
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, canvas.width, canvas.height);
    },

    pinta() {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },

    destruir() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
