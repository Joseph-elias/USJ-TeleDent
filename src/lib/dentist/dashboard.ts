import "server-only";

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { canAccessDepartment, dentistForSession, type Dentist } from "./auth";
import { dashboardFilters } from "./filters";
import { departments } from "@/components/patient/patient-data";
import type { SavedRequest } from "@/lib/requests/types";

export type DentistRequest = Pick<SavedRequest,
  "id" | "request_reference" | "patient_name" | "reason" | "department" | "created_at" | "status" | "priority"
>;

async function readDepartmentRequests(dentist: Dentist) {
  const directory = path.join(process.cwd(), ".local-data", "requests");
  let names: string[];
  try { names = await readdir(directory); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") names = []; else throw error; }
  const requests: DentistRequest[] = [];
  for (const name of names) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.json$/.test(name)) continue;
    const record: SavedRequest = JSON.parse(await readFile(path.join(directory, name), "utf8"));
    if (!canAccessDepartment(dentist, record.department)) continue;
    // Explicit projection: no clinical details, contact data, photos, or tracking secrets.
    requests.push({
      id: record.id, request_reference: record.request_reference, patient_name: record.patient_name,
      reason: record.reason, department: record.department, created_at: record.created_at,
      status: record.status, priority: record.priority,
    });
  }
  return requests;
}

export async function loadRequestAlerts(token: string | undefined) {
  const dentist = await dentistForSession(token);
  if (!dentist) return null;
  const requests = await readDepartmentRequests(dentist);
  return requests.filter(request => request.status === "nouveau")
    .map(({ id, department }) => `${id}:${department}`);
}

export async function loadDashboard(token: string | undefined, status?: unknown, priority?: unknown, requestedDepartment?: unknown) {
  const dentist = await dentistForSession(token);
  if (!dentist) return null;
  const department = dentist.role === "super_admin" ?
    departments.find(item => item === requestedDepartment) : dentist.department;
  const visible = await readDepartmentRequests(dentist);
  const requests = department ? visible.filter(item => item.department === department) : visible;
  const counts = {
    total: requests.length,
    nouveaux: requests.filter((item) => item.status === "nouveau").length,
    en_cours: requests.filter((item) => item.status === "en_cours" || item.status === "rendez_vous_propose").length,
    traites: requests.filter((item) => item.status === "repondu" || item.status === "cloture").length,
  };
  const filters = dashboardFilters(status, priority);
  return {
    dentist, counts, filters, department,
    requests: requests.filter((item) => (filters.status === "all" || item.status === filters.status) &&
      (filters.priority === "all" || item.priority === filters.priority))
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
  };
}
