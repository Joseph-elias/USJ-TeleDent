import { departments } from "@/components/patient/patient-data";
import { createAccount } from "@/lib/dentist/accounts.mjs";
import { dentistForSession } from "@/lib/dentist/auth";
import { isLocalOrigin, readDentistJson } from "@/lib/dentist/http";
import { currentDentistToken } from "@/lib/dentist/session";
import { privateJson } from "@/lib/requests/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isLocalOrigin(request)) return privateJson({ error: "Origine non autorisée." }, 403);
  try {
    const dentist = await dentistForSession(await currentDentistToken());
    if (!dentist) return privateJson({ error: "Connexion requise." }, 401);
    if (dentist.role !== "super_admin") return privateJson({ error: "Accès réservé au super administrateur." }, 403);

    const data = await readDentistJson(request);
    const full_name = typeof data?.full_name === "string" ? data.full_name.trim() : "";
    const email = typeof data?.email === "string" ? data.email.trim() : "";
    const password = data?.password;
    const department = departments.find(item => item === data?.department);
    if (!full_name || full_name.length > 120 || email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !department ||
      typeof password !== "string" || password.length < 12 || password.length > 128 || !password.trim() ||
      data?.role !== undefined) {
      return privateJson({ error: "Vérifiez le nom, l’adresse email, le département et le mot de passe." }, 400);
    }
    const created = await createAccount({ full_name, email, password, department, role: "dentist" });
    if (!created) return privateJson({ error: "Un compte utilise déjà cette adresse email." }, 409);
    return privateJson({ success: true }, 201);
  } catch {
    return privateJson({ error: "La création du compte est temporairement indisponible." }, 500);
  }
}
