import { NextResponse, type NextRequest } from "next/server";
import { resolveTableToken } from "@/domains/tables/tables.repo";
import { TABLE_COOKIE, TABLE_COOKIE_MAX_AGE } from "@/features/checkout/table-cookie";

/** Entrada por el QR de la mesa: valida el token y deja la mesa asignada para pedir. */
export async function GET(request: NextRequest, { params }: RouteContext<"/mesa/[token]">) {
  const { token } = await params;
  const table = await resolveTableToken(token);
  if (!table) return NextResponse.redirect(new URL("/?mesa=invalida", request.url));

  const response = NextResponse.redirect(new URL("/menu", request.url));
  response.cookies.set(TABLE_COOKIE, JSON.stringify({ token, number: table.number }), {
    maxAge: TABLE_COOKIE_MAX_AGE,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    path: "/",
  });
  return response;
}
