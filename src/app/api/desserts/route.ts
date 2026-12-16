import { NextResponse } from "next/server";
import {
  fetchDesserts,
  updateDessert,
  verifyAdminPin,
} from "@/lib/data-service";

export async function GET() {
  try {
    const result = await fetchDesserts();
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const pin = request.headers.get("x-admin-pin");
  if (!verifyAdminPin(pin)) {
    return NextResponse.json({ error: "PIN inválido" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      name?: string;
      author?: string;
      active?: boolean;
      dayLabel?: string;
    };

    if (!body.id) {
      return NextResponse.json(
        { error: "Falta el id del postre" },
        { status: 400 }
      );
    }

    const updated = await updateDessert(body.id, {
      name: body.name?.trim(),
      author: body.author?.trim(),
      active: body.active,
      dayLabel: body.dayLabel?.trim(),
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Postre no encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json({ dessert: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
