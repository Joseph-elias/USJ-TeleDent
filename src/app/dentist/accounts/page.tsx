import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DentistAccountForm } from "@/components/dentist/account-form";
import { DentistShell } from "@/components/dentist/shell";
import { dentistForSession } from "@/lib/dentist/auth";
import { currentDentistToken } from "@/lib/dentist/session";
import { getI18n } from "@/lib/i18n/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Comptes dentistes"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function DentistAccountsPage() {
  const dentist = await dentistForSession(await currentDentistToken());
  if (!dentist) redirect("/dentist/login");
  if (dentist.role !== "super_admin") redirect("/dentist");

  const { t } = await getI18n();
  return <DentistShell dentist={dentist} dashboardActive={false} accountsActive>
    <h1 className="text-3xl font-semibold tracking-tight">{t("Comptes dentistes")}</h1>
    <DentistAccountForm />
  </DentistShell>;
}
