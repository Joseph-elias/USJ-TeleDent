"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n";
import { Icon } from "@/components/ui";

export function DentistRequestAlerts() {
  const { t } = useI18n();
  const router = useRouter();
  const [hasAlerts, setHasAlerts] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let previous: Set<string> | undefined;
    let timer: number;

    async function check() {
      try {
        const response = await fetch("/api/dentist/requests?alerts=1", {
          cache: "no-store", signal: controller.signal,
        });
        if (response.status === 401) {
          setHasAlerts(false);
          controller.abort();
          return;
        }
        if (!response.ok) return;
        const { requests }: { requests: string[] } = await response.json();
        if (controller.signal.aborted) return;
        if (previous && requests.some(request => !previous?.has(request))) setHasAlerts(true);
        previous = new Set(requests);
      } catch {
        // A temporary network failure does not replace the last known set.
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(check, 15_000);
      }
    }

    void check();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);

  return <div role="status">
    {hasAlerts && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-light-blue p-4 text-sm text-navy">
      <p className="flex items-center gap-2 font-semibold"><Icon name="message" className="size-5 shrink-0" />{t("De nouvelles demandes sont disponibles.")}</p>
      <Link href="/dentist?status=nouveau" prefetch={false} className="text-link" onClick={() => { setHasAlerts(false); router.refresh(); }}>
        {t("Voir les nouvelles demandes")}
      </Link>
    </div>}
  </div>;
}
