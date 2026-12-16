import { NextResponse } from "next/server";
import { verifyAdminPin } from "@/lib/data-service";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { pin?: string };
    if (!verifyAdminPin(body.pin)) {
      return NextResponse.json(
        { ok: false, error: "PIN incorrecto. Intenta de nuevo." },
        { status: 401 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Solicitud inválida" },
      { status: 400 }
    );
  }
}
