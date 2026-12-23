// Lienzo WebGL2 de un solo fragmento que cubre su contenedor. Lo usan la portada y las
// páginas con foto animada. Si el equipo no puede, devuelve null y queda la imagen fija.

const VERTICES = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;

const cargarImagen = async (src) => {
  const imagen = new Image();
  imagen.src = src;
  await imagen.decode();
  return imagen;
};

export function crearLienzo(contenedor, fragmento) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;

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
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
  gl.useProgram(programa);

  // Un triángulo que tapa toda la pantalla
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const posicion = gl.getAttribLocation(programa, 'p');
  gl.enableVertexAttribArray(posicion);
  gl.vertexAttribPointer(posicion, 2, gl.FLOAT, false, 0, 0);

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
      const imagen = await cargarImagen(src);
      if (gl.isContextLost()) throw new Error('Lienzo cerrado');
      gl.activeTexture(gl.TEXTURE0 + unidad);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiplicada);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(lugar(nombre), unidad);
      return imagen.naturalWidth / imagen.naturalHeight;
    },

    medida(ancho, alto, densidad) {
      canvas.width = Math.round(ancho * densidad);
      canvas.height = Math.round(alto * densidad);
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
