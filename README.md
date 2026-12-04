# EPL · Encuestas para clientes

Página con dos encuestas, **Actualización de datos** y **Encuesta de satisfacción**, y un panel interno con inicio de sesión.

- **Página pública**: publicada en GitHub Pages (archivos `index.html`, `css/`, `js/`, `img/`).
- **Servidor**: Google Apps Script (carpeta `servidor/`). Guarda las respuestas en Google Sheets, los PDF en Google Drive y hace una copia de seguridad diaria de la hoja.
- **Panel** (`#/equipo`): un tablero para cada encuesta, la lista de respuestas con su revisión, el editor de preguntas (con obligatorio sí o no y activar o desactivar cada encuesta), el editor de la página pública y la gestión del equipo.

## 1. Servidor en Apps Script

1. Entrar a https://script.google.com con el correo corporativo y crear un **Proyecto nuevo**.
2. Crear tres archivos y pegar el contenido de la carpeta `servidor/`:
   - `Codigo.gs`: reemplaza el archivo que viene por defecto.
   - `Predeterminados.gs`: botón **+**, opción **Secuencia de comandos**.
   - `appsscript.json`: en **Configuración del proyecto** (engranaje), activar "Mostrar el archivo de manifiesto". Luego reemplazar su contenido.
3. Guardar, elegir la función `instalar` y pulsar **Ejecutar**. Autorizar los permisos.
4. En el **Registro de ejecución** quedan:
   - la hoja `EPL - Base de datos de encuestas`,
   - la carpeta `EPL - Encuestas de clientes`,
   - el usuario administrador y su **contraseña temporal**.
5. **Implementar > Nueva implementación > Aplicación web**, con **Ejecutar como: Yo** y **Quién tiene acceso: Cualquier usuario**.
6. Copiar la URL que termina en `/exec`.

## 2. Página en GitHub Pages

1. Crear un repositorio en GitHub, por ejemplo `encuestas-epl`, y subir todo el contenido de esta carpeta.
2. Abrir `js/config.js` y pegar la URL `/exec` entre las comillas:
   ```js
   var API_URL = 'https://script.google.com/macros/s/XXXX/exec';
   ```
3. En el repositorio: **Settings > Pages > Source: Deploy from a branch**, elegir la rama `main` y la carpeta `/ (root)`. Guardar.
4. A los uno o dos minutos la página queda en `https://USUARIO.github.io/encuestas-epl/`.

Con una cuenta gratuita de GitHub, el repositorio debe ser **público** para usar Pages. En el código no hay contraseñas ni claves: los datos quedan en la hoja de Google, no en GitHub.

## Enlaces

| Para qué | Dirección |
|---|---|
| Inicio | `https://USUARIO.github.io/encuestas-epl/` |
| Actualización de datos | `…/#/encuesta/actualizacion` |
| Satisfacción | `…/#/encuesta/satisfaccion` |
| Panel del equipo | `…/#/equipo` |

## Qué se edita desde el panel (sin tocar código)

- **Encuestas**: activar o desactivar cada encuesta; agregar, editar, mover y eliminar secciones y preguntas; marcar si cada pregunta es obligatoria; mostrar una pregunta o sección solo cuando otra respuesta cumple una condición; vista previa; restaurar la versión anterior o la original.
- **Página pública**: colores, aviso superior, portada, mosaico, textos de las secciones, lista de requisitos y pie de página. Cada sección se puede mostrar u ocultar. La vista previa se actualiza mientras se escribe.
- **Equipo**: usuarios (administrador o analista), cambio de contraseña, copia de seguridad manual y enlaces para compartir.

## Dónde queda cada cosa

- **Hoja de cálculo**, con estas pestañas:
  - `Respuestas actualización` y `Respuestas satisfacción`: una fila por respuesta.
  - `Configuracion`: preguntas y textos de la página, en formato interno. No se edita a mano.
  - `Usuarios`: las contraseñas se guardan cifradas.
  - `Bitacora`: registro de ingresos y cambios.
- **Drive**: `EPL - Encuestas de clientes / <encuesta> / <cliente> / <radicado> / archivos PDF`.
- **Copias de seguridad**: `EPL - Encuestas de clientes / Copias de seguridad`. Se hace una copia diaria a las 2 a. m. y se conservan las últimas 30.

## Cambiar el código después

- **Servidor**: editar en Apps Script y luego **Implementar > Gestionar implementaciones > lápiz > Nueva versión > Implementar**. La URL `/exec` no cambia.
- **Página**: editar los archivos en GitHub. Pages se actualiza solo en uno o dos minutos.

## Problemas frecuentes

- **"Falta configurar la dirección del servidor"**: la URL no está pegada en `js/config.js`.
- **"No hay conexión con el servidor"**: la implementación no quedó con acceso **Cualquier usuario**, o la URL no es la que termina en `/exec`.
- **"El servidor aún no está configurado"**: falta ejecutar `instalar`.
- **Olvidó la contraseña del administrador**: borrar su fila en la pestaña `Usuarios` y ejecutar `instalar` de nuevo.
- ....
