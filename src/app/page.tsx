"use client";

import { useCallback, useEffect, useState } from "react";
import type { CartaPostal, CartaReciente } from "@/lib/santa";

const MAX_CARTA_LENGTH = 500;
const DEFAULT_NIVEL_ESPIRITU = 8;

interface RangoEspiritu {
  id: string;
  min: number;
  max: number;
  valorInicial: number;
  icono: string;
  etiqueta: string;
  rangoTexto: string;
  mensaje: string;
  clases: string;
  clasesGrupoActivo: string;
  clasesBotonActivo: string;
  barraGradiente: string;
  niveles: readonly number[];
}

const RANGOS_ESPIRITU: readonly RangoEspiritu[] = [
  {
    id: "bajo",
    min: 1,
    max: 3,
    valorInicial: 2,
    icono: "❄️",
    etiqueta: "Necesita chocolate",
    rangoTexto: "1–3",
    mensaje: "Los elfos ya preparan chocolate caliente para animarte.",
    clases: "border-[#6b7280]/40 bg-[#e5e7eb]/70 text-[#374151]",
    clasesGrupoActivo: "border-[#6b7280] bg-[#eef0f3] shadow-xs",
    clasesBotonActivo: "bg-[#4b5563] text-[#fffdf8]",
    barraGradiente: "from-[#9ca3af] to-[#6b7280]",
    niveles: [1, 2, 3],
  },
  {
    id: "medio",
    min: 4,
    max: 6,
    valorInicial: 5,
    icono: "☕",
    etiqueta: "En modo festivo",
    rangoTexto: "4–6",
    mensaje: "Tu corazón empieza a brillar con las luces del taller.",
    clases: "border-[#b48a4e]/50 bg-[#efe0be] text-[#523c2a]",
    clasesGrupoActivo: "border-[#b48a4e] bg-[#f5e7c9] shadow-xs",
    clasesBotonActivo: "bg-[#8c5a18] text-[#fffdf8]",
    barraGradiente: "from-[#d4a359] to-[#b48a4e]",
    niveles: [4, 5, 6],
  },
  {
    id: "alto",
    min: 7,
    max: 8,
    valorInicial: 8,
    icono: "🎄",
    etiqueta: "Muy navideño",
    rangoTexto: "7–8",
    mensaje: "¡Rodolfo ya detectó tu alegría desde el Polo Norte!",
    clases: "border-[#166534]/40 bg-[#166534]/12 text-[#166534]",
    clasesGrupoActivo: "border-[#166534] bg-[#166534]/10 shadow-xs",
    clasesBotonActivo: "bg-[#166534] text-[#fffdf8]",
    barraGradiente: "from-[#22c55e] to-[#166534]",
    niveles: [7, 8],
  },
  {
    id: "maximo",
    min: 9,
    max: 10,
    valorInicial: 10,
    icono: "✨",
    etiqueta: "Puro espíritu",
    rangoTexto: "9–10",
    mensaje: "¡Nivel legendario! El trineo brilla al máximo contigo.",
    clases: "border-[#d49b27] bg-[#d49b27]/20 text-[#7a5409]",
    clasesGrupoActivo: "border-[#c41e2e] bg-[#c41e2e]/8 shadow-xs",
    clasesBotonActivo: "bg-[#c41e2e] text-[#fffdf8]",
    barraGradiente: "from-[#d49b27] via-[#e0483e] to-[#c41e2e]",
    niveles: [9, 10],
  },
];

const SUGERENCIAS_RAPIDAS = [
  {
    etiqueta: "Deseo especial",
    texto:
      "Este año me esforcé mucho y mi mayor deseo para Navidad es compartir momentos inolvidables en familia y mucha salud para todos.",
  },
  {
    etiqueta: "Saludar a Rodolfo",
    texto:
      "¡Hola Santa! ¿Cómo está Rodolfo? Espero que su nariz brille muy fuerte para guiar el trineo en Nochebuena.",
  },
  {
    etiqueta: "Agradecer el año",
    texto:
      "Más que regalos, quiero darte las gracias por la magia de estas fechas y por todo lo bueno que aprendí este año.",
  },
  {
    etiqueta: "Regalo creativo",
    texto:
      "Me gustaría pedir un libro de aventuras o algo para crear y dibujar junto a mis seres queridos.",
  },
];

type TabActiva = "postal" | "recientes";

function formatearFecha(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-ES", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function obtenerRangoEspiritu(nivel: number): RangoEspiritu {
  return (
    RANGOS_ESPIRITU.find(
      (rango) => nivel >= rango.min && nivel <= rango.max
    ) ?? RANGOS_ESPIRITU[0]
  );
}

function describirEspirituNavideno(nivel: number): {
  icono: string;
  etiqueta: string;
  clases: string;
} {
  const rango = obtenerRangoEspiritu(nivel);
  return {
    icono: rango.icono,
    etiqueta: rango.etiqueta,
    clases: rango.clases,
  };
}

export default function HomePage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");
  const [nivelEspiritu, setNivelEspiritu] = useState<number>(
    DEFAULT_NIVEL_ESPIRITU
  );

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tabActiva, setTabActiva] = useState<TabActiva>("postal");
  const [postalActual, setPostalActual] = useState<CartaPostal | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaReciente[]>([]);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);
  const [errorRecientes, setErrorRecientes] = useState<string | null>(null);

  // Contador de cartas enviadas para el sello
  const [numCarta, setNumCarta] = useState(0);

  const cargarRecientes = useCallback(async (mostrarLoader = false) => {
    if (mostrarLoader) {
      setCargandoRecientes(true);
    }
    setErrorRecientes(null);

    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) {
        setErrorRecientes("No se pudieron cargar las cartas recientes.");
        return;
      }
      const data = (await res.json()) as {
        cartas?: CartaReciente[];
        totalCartas?: number;
      };
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
        setNumCarta(
          typeof data.totalCartas === "number"
            ? data.totalCartas
            : data.cartas.length
        );
      }
    } catch {
      setErrorRecientes("No se pudieron cargar las cartas recientes.");
    } finally {
      setCargandoRecientes(false);
    }
  }, []);

  useEffect(() => {
    void cargarRecientes(true);
  }, [cargarRecientes]);

  function aplicarSugerencia(texto: string) {
    setError(null);
    setCarta(texto.slice(0, MAX_CARTA_LENGTH));
  }

  async function manejarEnvio(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setError(
        "Por favor completa tu nombre, tu ciudad y tu carta antes de enviarla."
      );
      return;
    }

    if (cartaLimpia.length > MAX_CARTA_LENGTH) {
      setError(
        `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`
      );
      return;
    }

    setEnviando(true);
    setTabActiva("postal");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
          nivel_espiritu_navideno: nivelEspiritu,
        }),
      });

      const data = (await res.json()) as {
        respuesta?: string;
        nivel_espiritu_navideno?: number | null;
        carta?: CartaPostal;
        totalCartas?: number | null;
        persistida?: boolean;
        error?: string;
      };

      if (!res.ok || !data.respuesta) {
        setError(
          data.error ?? "No se pudo entregar tu carta. Inténtalo de nuevo."
        );
        return;
      }

      const numeroCarta =
        typeof data.totalCartas === "number"
          ? data.totalCartas
          : typeof data.carta?.numero === "number"
            ? data.carta.numero
            : numCarta + 1;

      const nivelEspirituRespuesta =
        typeof data.nivel_espiritu_navideno === "number"
          ? data.nivel_espiritu_navideno
          : typeof data.carta?.nivel_espiritu_navideno === "number"
            ? data.carta.nivel_espiritu_navideno
            : nivelEspiritu;

      const registro: CartaPostal = {
        id: data.carta?.id ?? crypto.randomUUID(),
        numero: data.carta?.numero ?? numeroCarta,
        nombre: data.carta?.nombre ?? nombreLimpio,
        ciudad: data.carta?.ciudad ?? ciudadLimpia,
        respuesta: data.respuesta,
        createdAt: data.carta?.createdAt ?? new Date().toISOString(),
        nivel_espiritu_navideno: nivelEspirituRespuesta,
      };

      setPostalActual(registro);
      setCartasRecientes((prev) =>
        [
          {
            id: registro.id,
            nombre: registro.nombre,
            ciudad: registro.ciudad,
            respuesta: registro.respuesta,
            createdAt: registro.createdAt,
            nivel_espiritu_navideno: registro.nivel_espiritu_navideno,
          },
          ...prev.filter((item) => item.id !== registro.id),
        ].slice(0, 20)
      );
      setNombre("");
      setCiudad("");
      setCarta("");
      setNivelEspiritu(DEFAULT_NIVEL_ESPIRITU);
      setNumCarta(numeroCarta);
    } catch {
      setError(
        "Ocurrió un problema de conexión con el Polo Norte. Inténtalo de nuevo."
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="fondo-papel-antiguo flex min-h-screen flex-col overflow-x-hidden text-[#241811]">
      {/* Capas de nieve y figuras navideñas en el fondo */}
      <div className="nieve-capa-1" aria-hidden="true" />
      <div className="nieve-capa-2" aria-hidden="true" />
      <div className="nieve-figuras" aria-hidden="true" />

      {/* Franja superior tipo bastón de dulce más grande y navideña */}
      <div className="relative z-10 h-5 w-full border-b-2 border-[#d49b27]/80 bg-[repeating-linear-gradient(45deg,#c41e2e_0px,#c41e2e_22px,#fffdf8_22px,#fffdf8_36px,#166534_36px,#166534_58px,#fffdf8_58px,#fffdf8_72px)] shadow-xs sm:h-6" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-8 pb-6 sm:px-6 lg:px-8 lg:pt-12 lg:pb-8">
        {/* Encabezado */}
        <header className="mb-8 text-center lg:mb-10">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#d49b27] bg-[#fbf4e4]/95 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#9c1421] uppercase shadow-xs">
            <span aria-hidden="true">✉️</span>
            Servicio Postal del Polo Norte
          </div>
          <h1
            className="text-3xl font-bold tracking-tight text-[#9c1421] sm:text-4xl lg:text-5xl"
            style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
          >
            La Correspondencia de Santa
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#3b291c] sm:text-base">
            Escribe tus deseos, cuéntale cómo fue tu año y recibe una postal
            navideña directa desde el taller de Santa Claus.
          </p>
        </header>

        {/* Diseño en dos paneles */}
        <main className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Panel izquierdo: Formulario */}
          <section
            aria-labelledby="titulo-formulario"
            className="hoja-papel-antiguo rounded-2xl border border-[#d49b27]/80 p-5 sm:p-7 lg:col-span-5"
          >
            <div className="mb-5 flex items-center justify-between border-b border-[#c8a96e]/70 pb-4">
              <div>
                <h2
                  id="titulo-formulario"
                  className="text-xl font-bold text-[#166534]"
                  style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
                >
                  Escribe tu carta
                </h2>
                <p className="mt-0.5 text-xs text-[#523c2a]">
                  Completa los datos para enviarla al Polo Norte
                </p>
              </div>
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d49b27]/60 bg-[#c41e2e]/10 text-xl"
                aria-hidden="true"
              >
                🎄
              </span>
            </div>

            <form onSubmit={manejarEnvio} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="nombre"
                  className="mb-1.5 block text-sm font-semibold text-[#241811]"
                >
                  Tu nombre
                </label>
                <input
                  id="nombre"
                  name="nombre"
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Sofía Martínez"
                  disabled={enviando}
                  className="w-full rounded-xl border border-[#c4a265] bg-[#fbf4e4] px-3.5 py-2.5 text-sm text-[#241811] placeholder-[#6b543e] transition focus:border-[#c41e2e] focus:ring-2 focus:ring-[#c41e2e]/25 focus:outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="ciudad"
                  className="mb-1.5 block text-sm font-semibold text-[#241811]"
                >
                  Tu ciudad
                </label>
                <input
                  id="ciudad"
                  name="ciudad"
                  type="text"
                  required
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder="Ej. Ciudad de México"
                  disabled={enviando}
                  className="w-full rounded-xl border border-[#c4a265] bg-[#fbf4e4] px-3.5 py-2.5 text-sm text-[#241811] placeholder-[#6b543e] transition focus:border-[#c41e2e] focus:ring-2 focus:ring-[#c41e2e]/25 focus:outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#241811]"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`text-xs font-medium ${carta.length >= MAX_CARTA_LENGTH
                      ? "text-[#c41e2e]"
                      : "text-[#523c2a]"
                      }`}
                  >
                    {carta.length}/{MAX_CARTA_LENGTH}
                  </span>
                </div>
                <textarea
                  id="carta"
                  name="carta"
                  rows={5}
                  required
                  maxLength={MAX_CARTA_LENGTH}
                  value={carta}
                  onChange={(e) => setCarta(e.target.value)}
                  placeholder="Querido Santa, este año..."
                  disabled={enviando}
                  className="w-full resize-y rounded-xl border border-[#c4a265] bg-[#fbf4e4] px-3.5 py-2.5 text-sm leading-relaxed text-[#241811] placeholder-[#6b543e] transition focus:border-[#c41e2e] focus:ring-2 focus:ring-[#c41e2e]/25 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Selector interactivo por rangos agrupados de espíritu navideño */}
              {(() => {
                const rangoActual = obtenerRangoEspiritu(nivelEspiritu);
                return (
                  <div className="rounded-xl border border-[#c4a265]/80 bg-[#fbf4e4]/85 p-3.5">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span
                        id="label-espiritu-navideno"
                        className="text-sm font-semibold text-[#241811]"
                      >
                        Nivel de espíritu navideño
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-all duration-200 ${rangoActual.clases}`}
                      >
                        <span aria-hidden="true">{rangoActual.icono}</span>
                        {nivelEspiritu}/10 · {rangoActual.etiqueta}
                      </span>
                    </div>

                    {/* Medidor visual navideño */}
                    <div
                      className="mb-3 h-2 w-full overflow-hidden rounded-full bg-[#e9d7b3]/80"
                      aria-hidden="true"
                    >
                      <div
                        className={`h-full rounded-full bg-gradient-to-r transition-all duration-300 ${rangoActual.barraGradiente}`}
                        style={{ width: `${nivelEspiritu * 10}%` }}
                      />
                    </div>

                    {/* Grupos de rangos con botones segmentados */}
                    <div
                      role="radiogroup"
                      aria-labelledby="label-espiritu-navideno"
                      className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                    >
                      {RANGOS_ESPIRITU.map((rango) => {
                        const grupoActivo = rangoActual.id === rango.id;
                        return (
                          <div
                            key={rango.id}
                            className={`rounded-xl border p-2 transition-all duration-150 ${grupoActivo
                              ? rango.clasesGrupoActivo
                              : "border-[#c4a265]/70 bg-[#f6ead0]/70 hover:border-[#d49b27]"
                              }`}
                          >
                            <button
                              type="button"
                              disabled={enviando}
                              onClick={() => setNivelEspiritu(rango.valorInicial)}
                              className="mb-1.5 flex w-full items-center justify-between gap-1 text-left focus:outline-none disabled:opacity-50"
                            >
                              <span className="flex items-center gap-1.5 text-xs font-bold text-[#241811]">
                                <span aria-hidden="true">{rango.icono}</span>
                                {rango.etiqueta}
                              </span>
                              <span className="rounded-md bg-[#fbf4e4]/90 px-1.5 py-0.5 text-[10px] font-bold text-[#523c2a]">
                                {rango.rangoTexto}
                              </span>
                            </button>

                            <div className="flex overflow-hidden rounded-lg border border-[#c4a265]/80 bg-[#fbf4e4]">
                              {rango.niveles.map((nivel, idx) => {
                                const activo = nivelEspiritu === nivel;
                                return (
                                  <button
                                    key={nivel}
                                    type="button"
                                    role="radio"
                                    aria-checked={activo}
                                    aria-label={`Espíritu navideño ${nivel} de 10 (${rango.etiqueta})`}
                                    disabled={enviando}
                                    onClick={() => setNivelEspiritu(nivel)}
                                    className={`flex-1 py-1 text-xs font-bold transition-all focus:z-10 focus:ring-2 focus:ring-[#c41e2e]/30 focus:outline-none disabled:opacity-50 ${idx > 0
                                      ? "border-l border-[#c4a265]/70"
                                      : ""
                                      } ${activo
                                        ? `${rango.clasesBotonActivo} shadow-inner`
                                        : "text-[#3b291c] hover:bg-[#e9d7b3]/70 hover:text-[#9c1421]"
                                      }`}
                                  >
                                    {nivel}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <p className="mt-2.5 text-xs font-medium text-[#523c2a]">
                      {rangoActual.mensaje}
                    </p>
                  </div>
                );
              })()}

              {/* Chips de sugerencias rápidas */}
              <div>
                <p className="mb-2 text-xs font-semibold text-[#523c2a]">
                  Sugerencias rápidas:
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((item) => (
                    <button
                      key={item.etiqueta}
                      type="button"
                      disabled={enviando}
                      onClick={() => aplicarSugerencia(item.texto)}
                      className="rounded-full border border-[#c4a265] bg-[#f4e6c8] px-3 py-1.5 text-xs font-medium text-[#3b291c] transition hover:border-[#d49b27] hover:bg-[#c41e2e]/10 hover:text-[#9c1421] focus:ring-2 focus:ring-[#c41e2e]/25 focus:outline-none disabled:opacity-50"
                    >
                      + {item.etiqueta}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#c41e2e]/40 bg-[#c41e2e]/10 px-4 py-3 text-sm font-medium text-[#9c1421]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#d49b27]/80 bg-[#c41e2e] px-5 py-3 text-sm font-bold text-[#fffdf8] shadow-sm transition hover:bg-[#9c1421] focus:ring-2 focus:ring-[#d49b27] focus:ring-offset-2 focus:ring-offset-[#f8efda] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#c41e2e]/70"
              >
                {enviando ? (
                  <>
                    <span
                      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#fffdf8] border-t-transparent"
                      aria-hidden="true"
                    />
                    Los elfos están entregando tu carta...
                  </>
                ) : (
                  <>
                    <span aria-hidden="true">🛷</span>
                    Enviar carta a Santa Clause
                  </>
                )}
              </button>
            </form>
          </section>

          {/* Panel derecho: Buzón postal navideño */}
          <section
            aria-label="Buzón postal navideño"
            className="hoja-papel-antiguo flex flex-col rounded-2xl border border-[#d49b27]/80 p-5 sm:p-7 lg:col-span-7"
          >
            {/* Pestañas */}
            <div
              role="tablist"
              aria-label="Opciones del buzón"
              className="mb-6 flex flex-wrap gap-2 border-b border-[#c8a96e]/70 pb-4"
            >
              <button
                role="tab"
                type="button"
                aria-selected={tabActiva === "postal"}
                onClick={() => setTabActiva("postal")}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${tabActiva === "postal"
                  ? "border-[#d49b27] bg-[#166534] text-[#fffdf8] shadow-xs"
                  : "border-[#c8a96e] bg-[#efe0be] text-[#3b291c] hover:bg-[#e5d0a3] hover:text-[#166534]"
                  }`}
              >
                ✉️ Postal de Santa
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={tabActiva === "recientes"}
                onClick={() => {
                  setTabActiva("recientes");
                  void cargarRecientes(cartasRecientes.length === 0);
                }}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${tabActiva === "recientes"
                  ? "border-[#d49b27] bg-[#166534] text-[#fffdf8] shadow-xs"
                  : "border-[#c8a96e] bg-[#efe0be] text-[#3b291c] hover:bg-[#e5d0a3] hover:text-[#166534]"
                  }`}
              >
                📬 Cartas recientes ({cartasRecientes.length})
              </button>
            </div>

            {/* Contenido de pestaña Postal de Santa */}
            {tabActiva === "postal" && (
              <div className="flex flex-1 flex-col justify-center">
                {enviando ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d49b27]/75 bg-[#f4e6c8]/75 px-6 py-16 text-center">
                    <div
                      className="mb-4 text-4xl motion-safe:animate-bounce"
                      aria-hidden="true"
                    >
                      🧝‍♂️✨
                    </div>
                    <p
                      className="text-lg font-bold text-[#9c1421]"
                      style={{
                        fontFamily: "var(--font-serif), Georgia, serif",
                      }}
                    >
                      Los elfos están entregando tu carta...
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-[#523c2a]">
                      Tu sobre está cruzando las nubes rumbo al taller del Polo
                      Norte.
                    </p>
                  </div>
                ) : postalActual ? (
                  <div className="postal-marco-sello">
                    <article className="postal-papel-antiguo relative overflow-hidden rounded-xl border border-[#d49b27] p-5 sm:p-8">
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#c8a96e]/80 pb-4">
                        <div>
                          <p className="text-xs font-bold tracking-widest text-[#c41e2e] uppercase">
                            Correo Aéreo · Polo Norte
                          </p>
                          <h3
                            className="mt-1 text-2xl font-bold text-[#166534]"
                            style={{
                              fontFamily: "var(--font-serif), Georgia, serif",
                            }}
                          >
                            Postal para {postalActual.nombre}
                          </h3>
                          <p className="text-xs font-medium text-[#523c2a]">
                            Destino: {postalActual.ciudad}
                          </p>

                        </div>

                        {/* Sello postal con matasellos */}
                        <div className="flex items-center gap-3 pt-1 pr-1">
                          <img
                            src="/sello2.jpg"
                            alt="Sello oficial del Polo Norte"
                            className="hidden h-28 w-28 shrink-0 -rotate-6 items-center justify-center rounded-full border border-[#d49b27]/60 object-cover text-center text-xs font-bold tracking-wider text-[#c41e2e] uppercase sm:flex"
                            aria-hidden="true"
                          />
                          <div className="flex flex-col items-end text-right">
                            <span className="mt-0.5 text-sm font-bold tracking-wider text-[#9c1421] uppercase">
                              Polo Norte
                            </span>
                            <span className="text-sm font-semibold text-[#7a5409]">
                              Carta No. {postalActual.numero ?? numCarta}
                            </span>
                          </div>


                          {/*
                          <img
                            src="/sello2.jpg"
                            alt="Sello oficial del Polo Norte"
                            className="hidden h-25 w-25 -rotate-6 items-center justify-center rounded-full border border-[#d49b27]/60 text-center text-xs font-bold tracking-wider text-[#c41e2e] uppercase sm:flex"
                            aria-hidden="true"
                          />
                          
                          <div className="sello-postal-perforado flex flex-col items-center rounded-sm px-3.5 py-2 text-center">
                            <span className="text-xl" aria-hidden="true">
                              🎅
                            </span>
                            <span className="mt-0.5 text-[10px] font-bold tracking-wider text-[#9c1421] uppercase">
                              Polo Norte
                            </span>
                            <span className="text-[9px] font-semibold text-[#7a5409]">
                              Carta {postalActual.numero ?? numCarta}ª
                            </span>
                          </div>
						             */}

                        </div>
                        {typeof postalActual.nivel_espiritu_navideno ===
                          "number" &&
                          (() => {
                            const espiritu = describirEspirituNavideno(
                              postalActual.nivel_espiritu_navideno
                            );
                            return (
                              <span
                                className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${espiritu.clases}`}
                              >
                                <span aria-hidden="true">
                                  {espiritu.icono}
                                </span>
                                Espíritu navideño:{" "}
                                {postalActual.nivel_espiritu_navideno}/10 ·{" "}
                                {espiritu.etiqueta}
                              </span>
                            );
                          })()}
                      </div>

                      {/* Mensaje manuscrito */}
                      <div
                        className="whitespace-pre-line text-xl leading-relaxed text-[#241811] sm:text-2xl"
                        style={{
                          fontFamily:
                            "var(--font-handwriting), 'Segoe Script', cursive",
                        }}
                      >
                        {postalActual.respuesta}
                      </div>

                      {/* Firma manuscrita de Santa */}
                      <div className="mt-6 flex justify-end">
                        <p
                          className="-rotate-1 text-2xl font-bold text-[#9c1421] sm:text-3xl"
                          style={{
                            fontFamily:
                              "var(--font-handwriting), 'Segoe Script', cursive",
                          }}
                        >
                          Santa Claus, Polo Norte
                        </p>
                      </div>

                      <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#c8a96e]/75 pt-4 text-xs text-[#523c2a]">
                        <span className="font-semibold text-[#7a5409]">
                          Sellado por el taller de Santa
                        </span>
                        <span>{formatearFecha(postalActual.createdAt)}</span>
                      </footer>
                    </article>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d49b27]/75 bg-[#f4e6c8]/65 px-6 py-16 text-center">
                    <div className="mb-3 text-4xl" aria-hidden="true">
                      📮
                    </div>
                    <h3
                      className="text-lg font-bold text-[#166534]"
                      style={{
                        fontFamily: "var(--font-serif), Georgia, serif",
                      }}
                    >
                      Tu buzón está esperando
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-[#523c2a]">
                      Completa el formulario de la izquierda y presiona{" "}
                      <strong className="text-[#9c1421]">
                        &ldquo;Enviar carta al Polo Norte&rdquo;
                      </strong>{" "}
                      para recibir aquí tu postal personalizada de Santa.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Contenido de pestaña Cartas recientes */}
            {tabActiva === "recientes" && (
              <div className="flex-1">
                {cargandoRecientes ? (
                  <p className="py-12 text-center text-sm text-[#523c2a]">
                    Revisando el buzón del Polo Norte...
                  </p>
                ) : errorRecientes && cartasRecientes.length === 0 ? (
                  <div
                    role="alert"
                    className="rounded-2xl border border-[#c41e2e]/40 bg-[#c41e2e]/10 px-6 py-10 text-center text-sm font-medium text-[#9c1421]"
                  >
                    {errorRecientes}
                  </div>
                ) : cartasRecientes.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#d49b27]/75 bg-[#f4e6c8]/65 px-6 py-14 text-center">
                    <p className="text-sm font-medium text-[#523c2a]">
                      Aún no hay cartas recientes en el buzón. ¡Sé la primera
                      persona en escribirle a Santa!
                    </p>
                  </div>
                ) : (
                  <>
                    {errorRecientes && (
                      <div
                        role="alert"
                        className="mb-4 rounded-xl border border-[#c41e2e]/40 bg-[#c41e2e]/10 px-4 py-2.5 text-xs font-medium text-[#9c1421]"
                      >
                        {errorRecientes}
                      </div>
                    )}
                    <ul className="space-y-4">
                      {cartasRecientes.map((item, index) => {
                        const numeroCarta =
                          numCarta > 0 ? Math.max(1, numCarta - index) : null;
                        const espiritu =
                          typeof item.nivel_espiritu_navideno === "number"
                            ? describirEspirituNavideno(
                              item.nivel_espiritu_navideno
                            )
                            : null;
                        return (
                          <li
                            key={item.id}
                            className="rounded-xl border border-[#caa96c] bg-[#fbf4e4]/90 p-4 transition hover:border-[#d49b27]"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold text-[#166534]">
                                  {item.nombre}{" "}
                                  <span className="font-normal text-[#523c2a]">
                                    desde {item.ciudad}
                                  </span>
                                </p>
                                <p className="text-xs text-[#7a5409]">
                                  {numeroCarta ? `Carta No. ${numeroCarta} · ` : ""}
                                  {formatearFecha(item.createdAt)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setPostalActual({
                                    ...item,
                                    numero: numeroCarta,
                                  });
                                  setTabActiva("postal");
                                }}
                                className="rounded-lg border border-[#d49b27] bg-[#c41e2e]/10 px-3 py-1 text-xs font-semibold text-[#9c1421] transition hover:bg-[#c41e2e] hover:text-[#fffdf8]"
                              >
                                Ver postal
                              </button>
                            </div>
                            {espiritu && (
                              <div className="mt-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${espiritu.clases}`}
                                >
                                  <span aria-hidden="true">
                                    {espiritu.icono}
                                  </span>
                                  Espíritu navideño:{" "}
                                  {item.nivel_espiritu_navideno}/10 ·{" "}
                                  {espiritu.etiqueta}
                                </span>
                              </div>
                            )}
                            <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#241811]">
                              {item.respuesta}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </div>
            )}
          </section>
        </main>

        <footer className="mt-auto pt-8 text-center text-[13px] text-[#523c2a]/75">
          Creado por{" "}
          <a
            href="https://www.linkedin.com/in/ing-denis-castillo/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#166534]/85 underline decoration-[#166534]/40 underline-offset-4 transition hover:text-[#166534] hover:decoration-[#166534]"
          >
            Denis Castillo
          </a>
        </footer>
      </div>
    </div>
  );
}
