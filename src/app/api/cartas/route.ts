import { NextResponse } from "next/server";
import { obtenerCartasRecientesYTotal } from "@/lib/firestore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LIMITE_CARTAS_RECIENTES = 20;

export async function GET() {
  try {
    const { cartas, totalCartas } = await obtenerCartasRecientesYTotal(
      LIMITE_CARTAS_RECIENTES
    );
    return NextResponse.json({ cartas, totalCartas });
  } catch (error) {
    console.error("Error al obtener las cartas recientes:", error);
    return NextResponse.json(
      {
        error: "No se pudieron cargar las cartas recientes en este momento.",
      },
      { status: 500 }
    );
  }
}
