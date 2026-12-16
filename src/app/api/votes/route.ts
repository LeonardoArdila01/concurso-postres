import { NextResponse } from "next/server";
import { MAX_COMMENT_LENGTH } from "@/lib/constants";
import {
  fetchDesserts,
  fetchVotes,
  submitVote,
  verifyAdminPin,
} from "@/lib/data-service";
import type { VoteInput } from "@/lib/types";

function isValidScore(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
  );
}

export async function GET(request: Request) {
  const pin = request.headers.get("x-admin-pin");
  if (!verifyAdminPin(pin)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const result = await fetchVotes();
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<VoteInput>;

    const voterRaw = typeof body.voterRaw === "string" ? body.voterRaw.trim() : "";
    if (!EMAIL_REGEX.test(voterRaw)) {
      return NextResponse.json(
        { error: "Por favor ingresa un correo electrónico válido." },
        { status: 400 }
      );
    }

    if (typeof body.dessertId !== "string" || !body.dessertId.trim()) {
      return NextResponse.json(
        { error: "Selecciona el día / postre a evaluar." },
        { status: 400 }
      );
    }

    if (
      !isValidScore(body.sabor) ||
      !isValidScore(body.textura) ||
      !isValidScore(body.presentacion) ||
      !isValidScore(body.originalidad) ||
      !isValidScore(body.repetir)
    ) {
      return NextResponse.json(
        { error: "Debes calificar los 5 criterios con un puntaje del 1 al 5." },
        { status: 400 }
      );
    }

    const comment = typeof body.comment === "string" ? body.comment.trim() : "";
    if (comment.length > MAX_COMMENT_LENGTH) {
      return NextResponse.json(
        {
          error: `El comentario no puede superar los ${MAX_COMMENT_LENGTH} caracteres.`,
        },
        { status: 400 }
      );
    }

    const { desserts } = await fetchDesserts();
    const validDessert = desserts.find(
      (d) => d.id === body.dessertId && d.active
    );
    if (!validDessert) {
      return NextResponse.json(
        { error: "El postre seleccionado no está disponible para votación." },
        { status: 400 }
      );
    }

    const result = await submitVote({
      dessertId: body.dessertId,
      voterRaw,
      sabor: body.sabor,
      textura: body.textura,
      presentacion: body.presentacion,
      originalidad: body.originalidad,
      repetir: body.repetir,
      comment,
    });

    if (result.duplicate) {
      return NextResponse.json(
        {
          error:
            "Ya registraste tu voto para este postre. ¡Solo se permite una evaluación por persona para cada postre!",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { vote: result.vote, mode: result.mode },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
