# GuitarCoach, la app de guitarra de Carlos para Windows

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

## Qué trae la versión 2.1

- Icono propio de GuitarCoach, púa con mástil: la ventana y la barra de
  tareas lo usan al abrir. Para el acceso directo del escritorio, corre
  una sola vez `installer/Poner-icono-GuitarCoach.bat`: baja el icono
  desde el repo a `G:\AppGuitarraCarlos`, actualiza el acceso directo
  «App de guitarra de Carlos» y no toca la carpeta `datos`. El icono
  dentro del archivo .exe solo cambia al reempaquetar la app completa,
  cosa que no hace falta para lo que ves cada día.
- Cada paso de las 14 lecciones trae un dibujo grande y útil: las
  lecciones 1 a 4 ya no son solo texto, traen cuerdas con nombre,
  controles de la Strat, postura, cómo agarrar la púa, el cable, el
  afinador cuerda por cuerda y el metrónomo dibujado.
- Vista del mástil «De frente / En perspectiva» en Acordes y en el modo
  tocar: la perspectiva es suave, como mirar el mástil desde tu posición
  al tocar, con trastes y dedos todavía bien legibles. Tu elección se
  recuerda.

## Qué trae la versión 2.0

Rediseño completo de la presentación, pensado para empezar desde cero de
verdad. Cada pantalla cabe completa en la ventana, sin scroll de página:
solo las listas largas tienen su propio panel interno.

- Inicio con tu guitarra dibujada en grande y cada parte señalada en
  español simple: clavijero, cejuela, mástil, trastes, cuerdas, cuerpo,
  pastillas y puente. Tocas un nombre y la app te lo explica.
- Acordes sobre el mástil acostado como lo ves al tocar: madera, trastes
  numerados, cuerdas de gruesa a fina y dedos grandes numerados con su
  nombre, más los pasos en texto simple junto al dibujo. El diagrama de
  caja de los libros queda tras el botón «Ver diagrama de libro».
- Curso de 14 lecciones, un paso por vez con botón Siguiente, dibujo
  grande cuando la lección es de un acorde, estrellas y racha.
- El mástil completo nota por nota, con mapa para improvisar rock y
  práctica con escucha por el cable.
- Afinador grande y simple, cuerda por cuerda, con la aguja y la
  instrucción de qué hacer con la clavija.
- Biblioteca con tus 57 canciones en cuadrícula, filtros por nivel y
  buscador, ficha a pantalla completa y modo tocar con la progresión
  siempre visible, el acorde actual enorme y el siguiente listo para
  prepararte, a 50, 75 y 100 por ciento de velocidad.
- Monitor «Escuchar mi guitarra» en la barra lateral: tu guitarra en
  tiempo real por tus speakers, tono limpio o rock, con volumen propio.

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
nueva, el boton Actualizar se enciende en la barra lateral. Al tocarlo bajan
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
