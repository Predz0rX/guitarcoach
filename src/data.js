// Datos de la App de guitarra de Carlos: lecciones, acordes y biblioteca inicial.
// La biblioteca inicial son las 57 canciones de su playlist Guitarra Carlos en Spotify.
window.GUITAR_DATA = (() => {
  const lessons = [
    { id: 1, title: 'Conoce tu Strat', goal: 'Saber qué hace cada parte y cada control de tu Squier Stratocaster.', minutes: 10, steps: ['Ubica las 6 cuerdas: de la más gruesa a la más fina se llaman E, A, D, G, B, e.', 'El selector de pastillas cambia el tono: hacia el puente suena más brillante, hacia el mástil más cálido.', 'Volumen al máximo y tonos abiertos al máximo para practicar con la app: así el cable escucha limpio.', 'La palanca de trémolo déjala quieta por ahora: desafina si la usas sin técnica.'] },
    { id: 2, title: 'Postura y púa', goal: 'Agarrar la guitarra y la púa sin tensión.', minutes: 10, steps: ['Siéntate con la espalda recta y la guitarra apoyada en la pierna derecha, mástil un poco hacia arriba.', 'La púa va entre pulgar e índice, solo asoma la puntita. Agárrala firme pero sin apretar de más.', 'La mano derecha flota sobre las pastillas, sin apoyarse fuerte en el puente.', 'Rasguea las cuerdas al aire hacia abajo, despacio, 20 veces. Debe sonar parejo.'] },
    { id: 3, title: 'Afina tu guitarra', goal: 'Dejar las 6 cuerdas en E A D G B e con el afinador de la app.', minutes: 10, steps: ['Conecta el cable de Ubisoft a la guitarra y a la PC. La app lo detecta sola.', 'Entra a la pestaña Afinador y toca la sexta cuerda al aire, solo esa.', 'Si la aguja marca bajo, aprieta la clavija de a poco. Si marca alto, aflójala y vuelve a subir.', 'Repite con cada cuerda: E, A, D, G, B, e. Afina siempre subiendo hacia la nota.'] },
    { id: 4, title: 'Cuerdas al aire y ritmo', goal: 'Tocar cada cuerda limpia siguiendo el metrónomo.', minutes: 12, steps: ['Pon el metrónomo en 60 BPM en la pestaña Ritmo.', 'Toca una cuerda por golpe, de la sexta a la primera y de vuelta.', 'Sube a 80 BPM cuando salga parejo tres rondas seguidas.', 'Practica con escucha en el Afinador: la app te confirma cada nota.'] },
    { id: 5, title: 'Primer acorde: Em', goal: 'Tu primer acorde completo, con dos dedos.', minutes: 12, steps: ['Dedo medio en la quinta cuerda, traste 2. Dedo anular en la cuarta cuerda, traste 2.', 'Rasguea las 6 cuerdas: todas deben sonar. Si una suena apagada, levanta la muñeca.', 'Levanta los dedos y vuelve a ponerlos, 20 veces, cada vez más rápido.', 'Toca Em al ritmo del metrónomo en 70 BPM, un rasgueo por compás.'] },
    { id: 6, title: 'Segundo acorde: Am', goal: 'Sumar Am y cambiar entre Em y Am sin parar.', minutes: 12, steps: ['Índice en la segunda cuerda traste 1, medio en la cuarta traste 2, anular en la tercera traste 2.', 'Rasguea desde la quinta cuerda: la sexta no suena en Am.', 'Alterna Em y Am, un compás cada uno, con metrónomo en 60 BPM.', 'Usa el entrenador de cambios en Ritmo y anota tu primer récord.'] },
    { id: 7, title: 'Acordes E y A', goal: 'Dos acordes más y cambios en tres direcciones.', minutes: 15, steps: ['E es como Em pero sumas el índice en la tercera cuerda, traste 1.', 'A: tres dedos en el traste 2 de las cuerdas cuarta, tercera y segunda. Rasguea desde la quinta.', 'Rueda Em, Am, E, A, un compás cada uno, sin detener la mano derecha.', 'Si un cambio sale sucio, sigue: la mano derecha nunca para, la izquierda alcanza.'] },
    { id: 8, title: 'Acordes D y G', goal: 'Completar los acordes de tus primeras canciones.', minutes: 15, steps: ['D: índice tercera cuerda traste 2, medio primera traste 2, anular segunda traste 3. Rasguea desde la cuarta.', 'G: medio sexta traste 3, índice quinta traste 2, anular primera traste 3.', 'Alterna G y D, luego G y Em. Son los cambios de Knockin On Heaven Door.', 'Entrenador de cambios: G a D por un minuto y guarda tu récord.'] },
    { id: 9, title: 'Acorde C y tu primera canción', goal: 'Tocar What Up completa con A, Bm7, D y A.', minutes: 20, steps: ['C: anular quinta traste 3, medio cuarta traste 2, índice segunda traste 1.', 'Bm7 sin cejilla: revisa el diagrama en Acordes, es tu puente antes del Bm completo.', 'Abre What Up en Canciones y toca en modo tocar al 50 por ciento de velocidad.', 'Sube a 75 y luego a 100 por ciento cuando el loop salga limpio dos veces.'] },
    { id: 10, title: 'Rasgueos que suenan a canción', goal: 'Dominar el patrón abajo, abajo, arriba, arriba, abajo, arriba.', minutes: 15, steps: ['Sin acorde, con las cuerdas tapadas, practica el patrón con metrónomo en 70 BPM.', 'La mano derecha se mueve como péndulo: baja en los tiempos, sube entre tiempos.', 'Aplícalo a Wonderwall con capo en el traste 2 si tienes capo, o sin capo igual suena la forma.', 'Aplícalo a Mr. Jones: Am, F simplificado, Dm, G en loop.'] },
    { id: 11, title: 'Power chords', goal: 'La forma que manda en el rock de tu playlist.', minutes: 15, steps: ['Índice en la sexta cuerda, anular dos trastes más arriba en la quinta. Solo suenan esas dos o tres cuerdas.', 'Mueve la misma forma: traste 1 es F5, traste 3 es G5, traste 5 es A5.', 'Toca All The Small Things: C5, G5, A5, F5 con golpes cortos hacia abajo.', 'Toca Smells Like Teen Spirit suave en el verso y fuerte en el coro.'] },
    { id: 12, title: 'Palm mute y dinámica', goal: 'Controlar el volumen con la mano derecha.', minutes: 12, steps: ['Apoya el borde de la mano derecha sobre las cuerdas junto al puente, sin apretar.', 'Toca power chords con palm mute: suena corto y percusivo.', 'Alterna 4 golpes con mute y 4 abiertos, al metrónomo.', 'Eso es el verso de Smells Like Teen Spirit y el motor de Self Esteem.'] },
    { id: 13, title: 'Pentatónica menor', goal: 'Tu primer mapa para improvisar sobre rock.', minutes: 15, steps: ['En el Mástil visual activa Pentatónica menor en E y mira la caja del traste 12 o la del traste 0.', 'Toca la caja subiendo y bajando, una nota por golpe de metrónomo.', 'Pon un loop de Em en Canciones o con el metrónomo y toca notas de la caja al azar.', 'Deja espacios: en guitarra, el silencio también toca.'] },
    { id: 14, title: 'Tu primera semana completa', goal: 'Armar tu rutina de práctica de 20 minutos.', minutes: 20, steps: ['2 minutos: afina con el cable conectado.', '5 minutos: entrenador de cambios con tu par más débil.', '5 minutos: rasgueo con metrónomo subiendo 5 BPM si sale limpio.', '8 minutos: una canción de nivel 1 en modo tocar. Registra la sesión en Progreso.'] }
  ];

  // Diagrama de acorde: frets y fingers por cuerda de la sexta a la primera.
  // fret: -1 no suena, 0 al aire, numero es traste. finger: 1 indice, 2 medio, 3 anular, 4 menique.
  const chords = {
    'Em': { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0] },
    'Am': { frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0] },
    'E': { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0] },
    'A': { frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0] },
    'D': { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
    'G': { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3] },
    'C': { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] },
    'Dm': { frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1] },
    'F': { frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1], note: 'F simplificado, sin cejilla completa.' },
    'Bm7': { frets: [-1, 2, 0, 2, 0, 2], fingers: [0, 1, 0, 2, 0, 3], note: 'Bm7 sin cejilla: tu puente antes del Bm completo.' },
    'Em7': { frets: [0, 2, 2, 0, 3, 3], fingers: [0, 1, 2, 0, 3, 4] },
    'Dsus4': { frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 3, 4] },
    'A7sus4': { frets: [-1, 0, 2, 0, 3, 3], fingers: [0, 0, 1, 0, 3, 4] },
    'C5': { frets: [-1, 3, 5, 5, -1, -1], fingers: [0, 1, 3, 4, 0, 0] },
    'G5': { frets: [3, 5, 5, -1, -1, -1], fingers: [1, 3, 4, 0, 0, 0] },
    'A5': { frets: [5, 7, 7, -1, -1, -1], fingers: [1, 3, 4, 0, 0, 0] },
    'F5': { frets: [1, 3, 3, -1, -1, -1], fingers: [1, 3, 4, 0, 0, 0] },
    'Bb5': { frets: [-1, 1, 3, 3, -1, -1], fingers: [0, 1, 3, 4, 0, 0] },
    'Ab5': { frets: [4, 6, 6, -1, -1, -1], fingers: [1, 3, 4, 0, 0, 0] },
    'Db5': { frets: [-1, 4, 6, 6, -1, -1], fingers: [0, 1, 3, 4, 0, 0] }
  };

  // [titulo, artista, idSpotify, nivelRuta, dificultad]
  const seed = [
    ["What's Up?", '4 Non Blondes', '0jWgAnTrNZmOGmqgvHhZEm', 1, 1],
    ["Knockin' On Heaven's Door", "Guns N' Roses", '4JiEyzf0Md7KEFFGWDDdCr', 1, 1],
    ['Wonderwall', 'Oasis', '7ygpwy2qP3NbrxVkHvUhXY', 1, 2],
    ['Mr. Jones', 'Counting Crows', '5DiXcVovI0FcY2s0icWWUu', 1, 2],
    ["Friday I'm in Love", 'The Cure', '263aNAQCeFSWipk896byo6', 1, 2],
    ['Losing My Religion', 'R.E.M.', '31AOj9sFz2gM0O3hMARRBx', 1, 2],
    ['All The Small Things', 'blink-182', '2m1hi0nfMR9vdGC8UcrnwU', 1, 1],
    ['Smells Like Teen Spirit', 'Nirvana', '5ghIJDpPoe3CfHMGu71E6T', 1, 2],
    ['Good Riddance (Time of Your Life)', 'Green Day', '6ORqU0bHbVCRjXm9AjyHyZ', 1, 2],
    ['What I Got', 'Sublime', '3B4q6KbHbGV51HO3GznBFF', 1, 1],
    ['All Star', 'Smash Mouth', '3cfOd4CMv2snFaKAnMdnvK', 1, 2],
    ['Semi-Charmed Life', 'Third Eye Blind', '42et6fnHCw1HIPSrdPprMl', 1, 2],
    ['Alright', 'Supergrass', '05ajrG3EAcIe3j7NuqRV9B', 1, 2],
    ['Song 2', 'Blur', '1FTSo4v6BOZH9QxKc3MbVM', 1, 1],
    ['When I Come Around', 'Green Day', '1Dr1fXbc2IxaK1Mu8P8Khz', 1, 1],
    ['Self Esteem', 'The Offspring', '1FkoVC85Ds3mFoK0fVqEqP', 1, 2],
    ['Lump', 'The Presidents Of The United States Of America', '6OwNLglbAczjRiSPDAYBDy', 1, 1],
    ['Come Out and Play', 'The Offspring', '5JJDu0Z5DKe7mR31MGksSg', 1, 2],
    ['Creep', 'Radiohead', '70LcF31zb1H0PyJoS1Sx1r', 2, 3],
    ['Basket Case', 'Green Day', '6L89mwZXSOwYl76YXfX13s', 2, 3],
    ["The Kids Aren't Alright", 'The Offspring', '4EchqUKQ3qAQuRNKmeIpnf', 2, 3],
    ['Two Princes', 'Spin Doctors', '4ePP9So5xRzspjLFVVbj90', 2, 3],
    ['Scar Tissue', 'Red Hot Chili Peppers', '1G391cbiT3v3Cywg8T7DM1', 2, 3],
    ['Drive', 'Incubus', '7nnWIPM5hwE3DaUBkvOIpy', 2, 3],
    ['No Rain', 'Blind Melon', '6txWz9UapYHVxEd7dDIHXT', 2, 3],
    ['High and Dry', 'Radiohead', '2a1iMaoWQ5MnvLFBDv4qkf', 2, 3],
    ['Learn to Fly', 'Foo Fighters', '5OQsiBsky2k2kDKy2bX2eT', 2, 3],
    ["Say It Ain't So", 'Weezer', '0J9PAXxCZqFplANb0MPjT9', 2, 3],
    ['Santeria', 'Sublime', '2hnMS47jN0etwvFPzYk11f', 2, 3],
    ['One', 'U2', '3G69vJMWsX6ZohTykad2AU', 2, 3],
    ['Wind Of Change', 'Scorpions', '3ovjw5HZZv43SxTwApooCM', 2, 3],
    ['Sweet Dreams (Are Made Of This)', 'Marilyn Manson', '2302lUwfZ4S4dVyPOCDFnQ', 2, 3],
    ['My Own Worst Enemy', 'Lit', '39sICagGOiysHxoIBRyLLi', 2, 3],
    ['Every You Every Me', 'Placebo', '2Srd8Jgif3kc6ou6Z4pSYJ', 2, 3],
    ['Shine', 'Collective Soul', '77YKoNCjP5hWqiXMRG2839', 2, 3],
    ["What's My Age Again?", 'blink-182', '4LJhJ6DQS7NwE7UKtvcM52', 2, 3],
    ['Alive', 'Pearl Jam', '1L94M3KIu7QluZe63g64rv', 3, 4],
    ['All Mixed Up', '311', '18ZOH3KKu5Elt5ysocFyX4', 3, 4],
    ['Are You Gonna Go My Way', 'Lenny Kravitz', '45Ia1U4KtIjAPPU7Wv1Sea', 3, 4],
    ["Cryin'", 'Aerosmith', '4t1fWWJQs5V9YErfsrDslC', 3, 5],
    ["Don't Speak", 'No Doubt', '6urCAbunOQI4bLhmGpX7iS', 3, 4],
    ['Even Flow', 'Pearl Jam', '6QewNVIDKdSl8Y3ycuHIei', 3, 5],
    ['Everlong', 'Foo Fighters', '5UWwZ5lm5PKu6eKsHAGxOk', 3, 4],
    ['Give It Away', 'Red Hot Chili Peppers', '0uppYCG86ajpV2hSR3dJJ0', 3, 4],
    ['Interstate Love Song', 'Stone Temple Pilots', '6qLEOZvf5gI7kWE63JE7p3', 3, 4],
    ['Lightning Crashes', 'Live', '48iWbsOaBUAGzMdoSmqyg1', 3, 4],
    ['Live And Let Die', "Guns N' Roses", '0rFWuqFgHAfuzE8uSB9TWR', 3, 5],
    ['Man in the Box', 'Alice In Chains', '6gZVQvQZOFpzIy3HblJ20F', 3, 4],
    ['Nothing Else Matters', 'Metallica', '2CtemffYhT0DJWcT1XW047', 3, 5],
    ['November Rain', "Guns N' Roses", '3YRCqOhFifThpSRFJ1VWFM', 3, 5],
    ['Pardon Me', 'Incubus', '1Y13csEpu3TK5gQdzGLrd8', 3, 4],
    ['Plush', 'Stone Temple Pilots', '2TAQ9YGehOKWDqDak5DuXc', 3, 4],
    ['Shimmer', 'Fuel', '74KI6d8jEM2zwOAo3luayU', 3, 4],
    ['The Distance', 'CAKE', '0fsz7tJ7UKXT9hliLfO7aE', 3, 4],
    ['The Impression That I Get', 'The Mighty Mighty Bosstones', '3a3EDrWejkryzeGFkPypOR', 3, 4],
    ['Stupid Girl', 'Garbage', '0h4fRpHrxBeR3XWHmcolaU', 3, 4],
    ['Under the Bridge', 'Red Hot Chili Peppers', '3d9DChrdc6BOeFsbrZ3Is0', 3, 5]
  ];

  const fullSheets = {
    "What's Up?": { bpm: 90, capo: 0, musicalKey: 'A', chords: ['A', 'Bm7', 'D'], strumming: 'Suave: abajo, abajo, arriba, arriba, abajo, arriba', jarvisNotes: 'El Bm7 sin cejilla es tu puente antes del Bm completo. Cuatro acordes en loop y ya suena la canción.', sections: [{ name: 'Verso', chords: ['A', 'Bm7', 'D', 'A'], barsPerChord: 1 }, { name: 'Coro', chords: ['A', 'Bm7', 'D', 'A'], barsPerChord: 1 }] },
    "Knockin' On Heaven's Door": { bpm: 72, capo: 0, musicalKey: 'G', chords: ['G', 'D', 'Am', 'C'], strumming: 'Tranquilo: abajo en cada tiempo, luego abajo arriba suave', jarvisNotes: 'Tempo tranquilo y acordes que ya conoces. Perfecta para practicar cambios sin prisa.', sections: [{ name: 'Verso', chords: ['G', 'D', 'Am', 'Am'], barsPerChord: 1 }, { name: 'Coro', chords: ['G', 'D', 'C', 'C'], barsPerChord: 1 }] },
    'Wonderwall': { bpm: 80, capo: 2, musicalKey: 'Em', chords: ['Em7', 'G', 'Dsus4', 'A7sus4'], strumming: 'Constante: abajo, abajo, arriba, arriba, abajo, arriba', jarvisNotes: 'Capo en el traste 2. Los dedos ancla en las cuerdas finas no se mueven nunca: solo cambia la parte de arriba.', sections: [{ name: 'Verso', chords: ['Em7', 'G', 'Dsus4', 'A7sus4'], barsPerChord: 1 }, { name: 'Coro', chords: ['Em7', 'G', 'Dsus4', 'A7sus4'], barsPerChord: 1 }] },
    'Mr. Jones': { bpm: 100, capo: 0, musicalKey: 'Am', chords: ['Am', 'F', 'Dm', 'G'], strumming: 'Abajo, abajo, arriba, arriba, abajo, arriba, sin parar', jarvisNotes: 'Loop de 4 acordes. Usa el F simplificado al principio y el completo cuando la mano se acostumbre.', sections: [{ name: 'Verso', chords: ['Am', 'F', 'Dm', 'G'], barsPerChord: 1 }, { name: 'Coro', chords: ['Am', 'F', 'Dm', 'G'], barsPerChord: 1 }] },
    "Friday I'm in Love": { bpm: 110, capo: 0, musicalKey: 'D', chords: ['D', 'G', 'Em', 'A'], strumming: 'Alegre y constante: abajo, abajo, arriba, arriba, abajo, arriba', jarvisNotes: 'Versión simplificada en D, G, Em, A: todos acordes que ya tienes en la ruta.', sections: [{ name: 'Verso', chords: ['D', 'G', 'Em', 'A'], barsPerChord: 1 }, { name: 'Coro', chords: ['D', 'G', 'Em', 'A'], barsPerChord: 1 }] },
    'Losing My Religion': { bpm: 100, capo: 0, musicalKey: 'Am', chords: ['Am', 'Em', 'F'], strumming: 'Rasgueo constante, sin detener la mano derecha', jarvisNotes: 'La mandolina original se convierte en rasgueo constante. El secreto es que la mano derecha nunca pare.', sections: [{ name: 'Verso', chords: ['Am', 'Em', 'Am', 'Em'], barsPerChord: 1 }, { name: 'Coro', chords: ['Am', 'F', 'Am', 'Em'], barsPerChord: 1 }] },
    'All The Small Things': { bpm: 120, capo: 0, musicalKey: 'C', chords: ['C5', 'G5', 'A5', 'F5'], strumming: 'Power chords hacia abajo, golpes cortos y parejos', jarvisNotes: 'Power chords C, G, Am y F en versión 5. Misma forma de dedos moviéndose por el mástil.', sections: [{ name: 'Verso', chords: ['C5', 'G5', 'A5', 'F5'], barsPerChord: 1 }, { name: 'Coro', chords: ['C5', 'G5', 'A5', 'F5'], barsPerChord: 1 }] },
    'Smells Like Teen Spirit': { bpm: 100, capo: 0, musicalKey: 'F', chords: ['F5', 'Bb5', 'Ab5', 'Db5'], strumming: 'Verso suave con palm mute, coro fuerte y abierto', jarvisNotes: 'Power chords F, Bb, Ab, Db. La canción vive de la dinámica: suave en el verso, explosivo en el coro.', sections: [{ name: 'Verso suave', chords: ['F5', 'Bb5', 'Ab5', 'Db5'], barsPerChord: 1 }, { name: 'Coro fuerte', chords: ['F5', 'Bb5', 'Ab5', 'Db5'], barsPerChord: 1 }] }
  };

  const songs = seed.map((row, i) => {
    const [title, artist, spotifyId, routeLevel, difficulty] = row;
    const sheet = fullSheets[title] || {};
    return {
      id: i + 1,
      title, artist,
      spotifyUrl: 'https://open.spotify.com/track/' + spotifyId,
      routeLevel, difficulty,
      status: 'en-cola',
      version: 'simplificada',
      tuning: 'E A D G B e',
      bpm: sheet.bpm || 80,
      capo: sheet.capo || 0,
      musicalKey: sheet.musicalKey || '',
      chords: sheet.chords || [],
      sections: sheet.sections || [],
      strumming: sheet.strumming || '',
      jarvisNotes: sheet.jarvisNotes || ('Nivel ' + routeLevel + ' de tu ruta. Jarvis te completa la ficha con acordes simplificados cuando llegues a esta canción.'),
      notes: sheet.jarvisNotes ? '' : 'En cola desde tu playlist Guitarra Carlos.',
      progress: 0
    };
  });

  return { lessons, chords, songs };
})();
