"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n";
import { departments } from "@/components/patient/patient-data";
import { Icon } from "@/components/ui";

export function DentistAccountForm() {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setPending(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/dentist/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error);
        return;
      }
      form.reset();
      setSuccess(String(fields.email).trim());
    } catch {
      setError("La création du compte est temporairement indisponible.");
    } finally { setPending(false); }
  }

  return <form method="post" onSubmit={submit} className="surface mt-6 max-w-xl space-y-4 p-5 sm:p-6">
    <fieldset disabled={pending} className="space-y-4">
      <label className="block text-sm font-semibold">{t("Nom complet")}
        <input name="full_name" autoComplete="off" className="form-control" required maxLength={120} />
      </label>
      <label className="block text-sm font-semibold">{t("Email")}
        <input name="email" type="email" autoComplete="off" dir="ltr" className="form-control" required maxLength={254} />
      </label>
      <label className="block text-sm font-semibold">{t("Département")}
        <select name="department" defaultValue="" className="form-control" required>
          <option value="">{t("Choisir un département")}</option>
          {departments.map(item => <option key={item} value={item}>{t(item)}</option>)}
        </select>
      </label>
      <label className="block text-sm font-semibold">{t("Mot de passe")}
        <input name="password" type="password" autoComplete="new-password" className="form-control" required minLength={12} maxLength={128} aria-describedby="account-password-help" />
      </label>
      <p id="account-password-help" className="text-xs text-slate-600">{t("Utilisez au moins 12 caractères.")}</p>
      <button type="submit" className="button button-primary"><Icon name="plus" />{t(pending ? "Création en cours…" : "Créer le compte")}</button>
    </fieldset>
    {error && <p role="alert" className="text-sm font-medium text-rose-800">{t(error)}</p>}
    {success && <p role="status" className="text-sm font-medium text-emerald-800">{t("Compte créé pour {0}.", [success])}</p>}
  </form>;
}
