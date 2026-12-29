# App de guitarra de Carlos, versión de escritorio Windows

App personal y seria para aprender guitarra desde cero con tu Fender Squier
Stratocaster y el cable USB del juego de Ubisoft. No depende del navegador ni
del marco de Muse: pide el micrófono directamente a Windows, por eso el cable
sí se puede escuchar aquí.

## Lo más importante: conectar y tocar

Las fuentes de audio se detectan y actualizan solas:

- Al abrir la app busca tus entradas y elige el cable Rocksmith o Ubisoft si está conectado.
- Si conectas el cable con la app abierta, cambia sola a esa entrada y muestra «Cable detectado y listo».
- Si lo desconectas, pasa con gracia a la entrada predeterminada o a un estado «Conecta el cable», sin errores feos.
- Al reconectarlo vuelve sola. Recuerda tu última entrada, pero el cable de guitarra tiene prioridad.
- Hay un botón «Probar entrada» por si quieres verificar nivel y nota, pero el flujo normal no lo necesita.

## Instalar en una sola sesión en tu PC

1. Descomprime el paquete `AppGuitarraCarlos-Paquete.zip` donde quieras, por ejemplo en Descargas.
2. Doble clic en `Instalar.bat`.
3. El instalador copia la app a `G:\AppGuitarraCarlos`, crea la carpeta `datos`, deja el acceso directo «App de guitarra de Carlos» en el escritorio y abre la app. Nada pesado va en C y no pide administrador.
4. Si Windows muestra SmartScreen la primera vez: toca «Más información» y luego «Ejecutar de todas formas». Es porque la app es personal y no está firmada por una empresa.
5. Conecta el cable de Ubisoft a la guitarra y a la PC, volumen y tonos de la guitarra al máximo. La app debe decir «Cable detectado y listo». Toca la sexta cuerda en el Afinador: debe marcar E.

Si el afinador dice que el micrófono está bloqueado, ve a Configuración de
Windows, Privacidad y seguridad, Micrófono: activa el acceso al micrófono y el
de aplicaciones de escritorio. Al volver a la app, detecta el cable sola.

## Qué trae

- Curso de 14 lecciones paso a paso desde cero, con estrellas, racha y estadísticas.
- Mástil visual con notas por letra, pentatónica menor en E y práctica con escucha.
- Acordes dedo por dedo con sonido, arpegio, rasgueo y revisión cuerda por cuerda con el cable.
- Afinador real con detección de pitch por autocorrelación y selector de entrada automático.
- Metrónomo, patrones de rasgueo, entrenador de cambios de acorde y entrenador de tempo.
- Biblioteca con tus 57 canciones de la playlist Guitarra Carlos, ordenadas por nivel de ruta y dificultad, con enlace de Spotify y las primeras 8 con ficha completa.
- Modo tocar con acordes grandes, cuenta regresiva, loop por sección y velocidades 50, 75 y 100 por ciento.

## Actualizar la biblioteca después

- En la app: pestaña Canciones, «Agregar canción» para meter una nueva con sus acordes y secciones, o edita, duplica y borra cualquiera.
- Por Spotify: sigue metiendo canciones a tu playlist Guitarra Carlos y dile a Jarvis «ya metí canciones». Jarvis te las convierte en fichas y te entrega un JSON para importar con el botón «Importar JSON» en Canciones.
- Respaldo: botón «Exportar biblioteca JSON» en Canciones. Tu progreso y biblioteca viven en `G:\AppGuitarraCarlos\datos`: respaldar esa carpeta respalda todo.
- Actualizar la app: descomprime el paquete nuevo y corre `Instalar.bat` otra vez. El instalador conserva tu carpeta `datos`, así que no pierdes progreso ni canciones.

## Para Jarvis: construir y verificar

- Fuente en `src/`, datos en `src/data.js`, motor de audio automático en `src/audio.js`.
- `npm test` verifica biblioteca de 57 canciones, lógica de prioridad del cable, pitch y cero em dashes.
- `npm run pack:win` genera `dist/AppGuitarraCarlos-win32-x64` desde Linux sin Wine.
- El paquete final se arma en `dist/AppGuitarraCarlos-Paquete.zip` con la carpeta `app`, el instalador y este README.


## Actualizaciones sin zip, desde GitHub

El codigo vive en github.com/Predz0rX/guitarcoach. Jarvis sube los
cambios ahi y Carlos actualiza con un toque: abre la app y, si hay version
nueva, el boton Actualizar se enciende arriba a la derecha. Al tocarlo bajan
solo los archivos cambiados, unos pocos KB, la app se reinicia sola y la
carpeta datos con progreso y biblioteca queda intacta. Nada de comprimir ni
reinstalar el paquete completo otra vez.

El repo es publico a proposito: asi la app baja los archivos sin pedir
contrasenas ni tokens en la PC de Carlos. En el repo solo va codigo, ningun
dato personal. Su progreso y su biblioteca viven solo en
G:\AppGuitarraCarlos\datos, en su PC.

Para publicar una version nueva: subir los archivos cambiados de src al repo
y subir el numero en src/version.json. La app instalada compara ese numero
al abrir y ofrece la actualizacion.
