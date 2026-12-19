export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaRecord extends CartaInput {
  id: string;
  numero?: number;
  respuesta: string;
  creadaEn: string;
}

export interface CartaReciente {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
  nivel_espiritu_navideno?: number | null;
}

export interface CartaPostal extends CartaReciente {
  numero?: number | null;
}

type PlantillaSanta = (datos: CartaInput) => string;

const PLANTILLAS_SANTA: PlantillaSanta[] = [
  ({ nombre, ciudad }) =>
    `¡Jo, jo, jo! Querido/a ${nombre} en ${ciudad}:

Muchas gracias por tu hermosa carta; llegó directo a mi escritorio en el Polo Norte con un brillo muy especial. Mis elfos la leyeron con una gran sonrisa mientras envolvían regalos junto a la chimenea, y hasta Rodolfo se asomó por la ventana moviendo su nariz roja de emoción.

Estamos preparando el trineo para recorrer los cielos rumbo a ${ciudad} en Nochebuena. Sigue compartiendo alegría y cariño con quienes te rodean.

Con todo el afecto del Polo Norte,
Santa Claus`,

  ({ nombre, ciudad, carta }) => {
    const extracto =
      carta.length > 60 ? `${carta.slice(0, 57).trimEnd()}...` : carta;

    return `¡Feliz Navidad desde el Polo Norte, ${nombre}!

Agradezco de corazón que me hayas escrito desde ${ciudad}. Leí con mucha atención tus palabras ("${extracto}") y enseguida llamé a los elfos del taller para anotar tu carta en nuestro Gran Libro Dorado.

Rodolfo ya está practicando sus vuelos nocturnos y el trineo reluce listo para emprender el viaje hasta ${ciudad}. Nunca dejes de creer en la magia de estas fechas.

Un abrazo navideño,
Santa Claus`;
  },

  ({ nombre, ciudad }) =>
    `Estimado/a ${nombre}:

¡Qué alegría recibir noticias tuyas desde ${ciudad}! Muchas gracias por tomarte el tiempo de enviarme esta carta tan especial. En el taller, los elfos hicieron una pausa con chocolate caliente para celebrar tu mensaje.

Mientras pulimos los últimos detalles del trineo y Rodolfo guía nuestra ruta en el mapa estelar, ten por seguro que ${ciudad} tiene un lugar muy especial en nuestro recorrido.

¡Que la magia y la paz iluminen tu hogar!
Santa Claus`,

  ({ nombre, ciudad }) =>
    `¡Jo, jo, jo! Hola, ${nombre} desde la bella ciudad de ${ciudad}:

Gracias por tu carta tan cálida y sincera. Apenas aterrizó en nuestro buzón del Polo Norte, mis elfos la sellaron con polvo de estrellas y me la trajeron corriendo.

Rodolfo y los demás renos ya están listos para tirar del trineo en la noche más mágica del año, y pasaremos sobre ${ciudad} dejando buenos deseos. Sigue cultivando ese espíritu tan noble.

Con cariño festivo,
Santa Claus`,
];

/**
 * Genera una respuesta navideña personalizada a partir de la carta recibida.
 *
 * Esta función está pensada para poder reemplazarse fácilmente en el futuro
 * por una llamada a un modelo de IA generativa manteniendo la misma firma.
 */
export async function generarRespuesta({
  nombre,
  ciudad,
  carta,
}: CartaInput): Promise<string> {
  const indice = Math.floor(Math.random() * PLANTILLAS_SANTA.length);
  const plantilla = PLANTILLAS_SANTA[indice];
  return plantilla({ nombre, ciudad, carta });
}
