import { loadDashboard, loadRequestAlerts } from "@/lib/dentist/dashboard";
import { currentDentistToken } from "@/lib/dentist/session";
import { privateJson } from "@/lib/requests/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const search = new URL(request.url).searchParams;
    const token = await currentDentistToken();
    if (search.get("alerts") === "1") {
      const requests = await loadRequestAlerts(token);
      return requests ? privateJson({ requests }) : privateJson({ error: "Connexion requise." }, 401);
    }
    const result = await loadDashboard(token, search.get("status"), search.get("priority"), search.get("department"));
    return result ? privateJson(result) : privateJson({ error: "Connexion requise." }, 401);
  } catch { return privateJson({ error: "Les demandes sont temporairement indisponibles." }, 500); }
}
