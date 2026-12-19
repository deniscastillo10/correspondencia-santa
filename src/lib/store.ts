import type { CartaRecord } from "./santa";

const MAX_CARTAS_RECIENTES = 30;

const globalStore = globalThis as typeof globalThis & {
  __santaCartasStore?: CartaRecord[];
  __santaCartasTotal?: number;
};

function getStore(): CartaRecord[] {
  if (!globalStore.__santaCartasStore) {
    globalStore.__santaCartasStore = [];
  }
  return globalStore.__santaCartasStore;
}

/**
 * Devuelve el número total de cartas recibidas en la instancia actual.
 */
export function obtenerTotalCartas(): number {
  if (typeof globalStore.__santaCartasTotal !== "number") {
    globalStore.__santaCartasTotal = getStore().length;
  }
  return globalStore.__santaCartasTotal;
}

/**
 * Guarda una nueva carta al inicio de la lista en memoria del servidor
 * y le asigna su número consecutivo.
 */
export function guardarCarta(
  registro: Omit<CartaRecord, "numero">
): CartaRecord {
  const store = getStore();
  const numero = obtenerTotalCartas() + 1;
  globalStore.__santaCartasTotal = numero;

  const cartaConNumero: CartaRecord = {
    ...registro,
    numero,
  };

  store.unshift(cartaConNumero);
  if (store.length > MAX_CARTAS_RECIENTES) {
    store.length = MAX_CARTAS_RECIENTES;
  }
  return cartaConNumero;
}

/**
 * Devuelve las cartas recientes ordenadas de la más nueva a la más antigua.
 */
export function obtenerCartasRecientes(): CartaRecord[] {
  return [...getStore()];
}
