// Crea (o actualiza) un administrador del panel: usuario de Supabase Auth + fila en staff_members.
// Uso (PowerShell):
//   $env:ADMIN_PASSWORD="una-clave-larga"; npm run admin:create -- correo@ejemplo.com "Nombre"
// Si no se define ADMIN_PASSWORD se genera una clave aleatoria y se muestra una sola vez.
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [email, name = "Administrador"] = process.argv.slice(2);
if (!email || !email.includes("@")) {
  console.error('Uso: npm run admin:create -- correo@ejemplo.com "Nombre"');
  process.exit(1);
}
const password = process.env.ADMIN_PASSWORD || randomBytes(12).toString("base64url");
if (password.length < 10) {
  console.error("La contraseña debe tener al menos 10 caracteres.");
  process.exit(1);
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let userId;
const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (created.error) {
  // Ya existe: se busca y se le actualiza la contraseña.
  const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
  const existing = data?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (!existing) {
    console.error(`No se pudo crear el usuario: ${created.error.message}`);
    process.exit(1);
  }
  userId = existing.id;
  await db.auth.admin.updateUserById(userId, { password });
} else {
  userId = created.data.user.id;
}

const { data: staff } = await db.from("staff_members").select("id").eq("auth_user_id", userId).maybeSingle();
const row = { name, role: "admin", auth_user_id: userId, active: true };
const { error } = staff
  ? await db.from("staff_members").update(row).eq("id", staff.id)
  : await db.from("staff_members").insert(row);
if (error) {
  console.error(`No se pudo registrar al administrador: ${error.message}`);
  process.exit(1);
}

console.log(`✓ Administrador listo: ${email}`);
if (!process.env.ADMIN_PASSWORD) console.log(`  Contraseña (guárdala, no se vuelve a mostrar): ${password}`);
console.log("  Entra en /panel/ingresar");
