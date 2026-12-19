import { FieldValue, Firestore, Timestamp } from "@google-cloud/firestore";
import type { CartaInput, CartaReciente } from "./santa";

const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-qevpge";
const CARTAS_COLLECTION = "cartas";
const DEFAULT_LIMIT = 20;

const globalFirestore = globalThis as typeof globalThis & {
  __santaFirestore?: Firestore;
};

function getFirestore(): Firestore {
  if (!globalFirestore.__santaFirestore) {
    globalFirestore.__santaFirestore = new Firestore({
      projectId: PROJECT_ID,
    });
  }
  return globalFirestore.__santaFirestore;
}

function normalizarFecha(valor: unknown): string {
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (valor instanceof Date) {
    return valor.toISOString();
  }
  if (typeof valor === "string") {
    return valor;
  }
  return new Date(0).toISOString();
}

function normalizarNivelEspiritu(valor: unknown): number | null {
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    return null;
  }
  return Math.min(10, Math.max(1, Math.round(valor)));
}

export interface GuardarCartaInput extends CartaInput {
  respuesta: string;
  nivel_espiritu_navideno: number | null;
}

export interface GuardarCartaResult {
  id: string;
  totalCartas: number | null;
}

export interface CartasRecientesResult {
  cartas: CartaReciente[];
  totalCartas: number;
}

/**
 * Guarda una carta en la colección `cartas` usando ADC y timestamp del servidor,
 * y consulta el conteo total de cartas persistidas.
 */
export async function guardarCartaEnFirestore({
  nombre,
  ciudad,
  carta,
  respuesta,
  nivel_espiritu_navideno,
}: GuardarCartaInput): Promise<GuardarCartaResult> {
  const collection = getFirestore().collection(CARTAS_COLLECTION);

  const docData: Record<string, unknown> = {
    nombre,
    ciudad,
    carta,
    respuesta,
    createdAt: FieldValue.serverTimestamp(),
  };

  if (typeof nivel_espiritu_navideno === "number") {
    docData.nivel_espiritu_navideno = normalizarNivelEspiritu(
      nivel_espiritu_navideno
    );
  }

  const docRef = await collection.add(docData);

  let totalCartas: number | null = null;
  try {
    const countSnapshot = await collection.count().get();
    totalCartas = countSnapshot.data().count;
  } catch (error) {
    console.error("Error al contar las cartas en Firestore:", error);
  }

  return {
    id: docRef.id,
    totalCartas,
  };
}

/**
 * Obtiene las cartas más recientes ordenadas por `createdAt` descendente
 * devolviendo id, nombre, ciudad, respuesta, createdAt y nivel_espiritu_navideno,
 * junto con el total de documentos en la colección.
 */
export async function obtenerCartasRecientesYTotal(
  limite = DEFAULT_LIMIT
): Promise<CartasRecientesResult> {
  const collection = getFirestore().collection(CARTAS_COLLECTION);

  const [snapshot, countSnapshot] = await Promise.all([
    collection
      .orderBy("createdAt", "desc")
      .limit(limite)
      .select(
        "nombre",
        "ciudad",
        "respuesta",
        "createdAt",
        "nivel_espiritu_navideno"
      )
      .get(),
    collection.count().get(),
  ]);

  const cartas: CartaReciente[] = snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "",
      ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
      respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
      createdAt: normalizarFecha(data.createdAt),
      nivel_espiritu_navideno: normalizarNivelEspiritu(
        data.nivel_espiritu_navideno
      ),
    };
  });

  return {
    cartas,
    totalCartas: countSnapshot.data().count,
  };
}
