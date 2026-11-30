import { useEffect, useState, type FormEvent } from "react";
import { api, apiUrl, ApiError } from "../api/client";
import { PrimaryButton, StepHeading, TextField } from "../onboarding/components";
import { AuthShell } from "../auth/AuthShell";
import { useLanguage, type Lang } from "../i18n/context";
import { enablePush, pushState, type PushState } from "../schedules/push";

function day(d: string) {
  return new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

/** What deleting does -- shown before confirming, and on the public /delete-account page. */
export function WhatDeletionDoes() {
  return (
    <div className="flex flex-col gap-2 text-[0.95rem] leading-relaxed text-[var(--pv-ink-soft)]">
      <p>
        <strong className="text-[var(--pv-ink)]">You have 30 days to change your mind.</strong> Your account stays as it is until then. Sign in and tap "Keep my account" to cancel.
      </p>
      <p>After 30 days we delete:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>your account: email, name, phone, address and password</li>
        <li>for a child you added yourself: everything about them (goals, entries, messages and schedule)</li>
        <li>your conversations with Pravnya and the schedule you kept, for every child</li>
      </ul>
      <p>
        If your child's centre added them to Pravnya, the centre keeps its own therapy records (goals, session entries, updates and plans it wrote). Ask the centre if you want those deleted too.
      </p>
      <p>You can download a copy of your data first.</p>
    </div>
  );
}

/** Shown on Home while the account is waiting to be deleted. */
export function DeletionBanner({ token, scheduledPurgeAt, onChanged }: { token: string; scheduledPurgeAt: string; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function keep() {
    setBusy(true);
    setError("");
    try {
      await api.cancelAccountDeletion(token);
      onChanged();
    } catch {
      setError("Couldn't cancel. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4">
      <p className="text-[0.98rem] text-[var(--pv-ink)]">Your account will be deleted on {day(scheduledPurgeAt)}.</p>
      {error ? <p className="mt-1 text-sm text-red-600">{error}</p> : null}
      <button type="button" onClick={keep} disabled={busy} className="mt-2 text-[0.95rem] font-semibold text-[var(--pv-green-700)]">
        {busy ? "Keeping..." : "Keep my account"}
      </button>
    </div>
  );
}

function EditNameRow({ token, name, onChanged }: { token: string; name: string | null; onChanged: () => void }) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || trimmed === name) {
      setEditing(false);
      return;
    }
    setError("");
    setBusy(true);
    try {
      await api.updateMyProfile(token, { name: trimmed });
      onChanged();
      setEditing(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }
  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-sm text-[var(--pv-ink)]">{t("account.signedInAs", { name: name ?? "" })}</p>
        <button type="button" onClick={() => { setValue(name ?? ""); setEditing(true); }} className="flex-shrink-0 text-[0.9rem] font-semibold text-[var(--pv-green-700)]">
          {t("account.changeName")}
        </button>
      </div>
    );
  }
  return (
    <form onSubmit={save} className="flex flex-col gap-2">
      <TextField id="profileName" label={t("auth.yourName")} autoComplete="name" value={value} onChange={(e) => setValue(e.target.value)} />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex gap-2">
        <button type="submit" disabled={busy || !value.trim()} className="flex-1 rounded-2xl bg-[var(--pv-green-700)] px-4 py-2.5 text-[0.95rem] font-semibold text-white disabled:opacity-50">
          {busy ? t("common.saving") : t("common.save")}
        </button>
        <button type="button" onClick={() => { setEditing(false); setError(""); }} className="rounded-2xl border border-[var(--pv-border)] px-4 py-2.5 text-[0.95rem] font-semibold text-[var(--pv-ink-soft)]">
          {t("common.cancel")}
        </button>
      </div>
    </form>
  );
}

function ChangePasswordBlock({ token }: { token: string }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.changeMyPassword(token, { currentPassword: current, newPassword: next });
      // The current token stays valid until its JWT exp (same as reset-password); no sign-out here.
      setDone(true);
      setCurrent("");
      setNext("");
      setTimeout(() => {
        setDone(false);
        setOpen(false);
      }, 1200);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't change password. Try again.");
    } finally {
      setBusy(false);
    }
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-left text-[0.98rem] font-semibold text-[var(--pv-green-700)]">
        {t("account.changePassword")}
      </button>
    );
  }
  return (
    <form onSubmit={save} className="flex flex-col gap-2 border-t border-[var(--pv-border)] pt-3">
      <p className="font-semibold text-[var(--pv-ink)]">{t("account.changePassword")}</p>
      <TextField id="currentPassword" label={t("account.currentPassword")} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <TextField id="newPassword" label={t("account.newPassword")} type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {done ? <p className="text-sm font-semibold text-[var(--pv-green-700)]">{t("account.passwordChanged")}</p> : null}
      <div className="flex gap-2">
        <button type="submit" disabled={busy || !current || next.length < 8} className="flex-1 rounded-2xl bg-[var(--pv-green-700)] px-4 py-2.5 text-[0.95rem] font-semibold text-white disabled:opacity-50">
          {busy ? t("common.saving") : t("account.changePassword")}
        </button>
        <button type="button" onClick={() => { setOpen(false); setError(""); setCurrent(""); setNext(""); }} className="rounded-2xl border border-[var(--pv-border)] px-4 py-2.5 text-[0.95rem] font-semibold text-[var(--pv-ink-soft)]">
          {t("common.cancel")}
        </button>
      </div>
    </form>
  );
}

function LanguagePickerRow({ token }: { token: string }) {
  const { t, lang, setLang } = useLanguage();
  const [busy, setBusy] = useState(false);
  async function pick(next: Lang) {
    if (next === lang) return;
    setLang(next); // optimistic; the UI switches language immediately
    setBusy(true);
    try {
      await api.updateMyProfile(token, { languagePref: next });
    } catch {
      // Revert so the UI reflects the server's truth; the user can retry.
      setLang(lang);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-semibold text-[var(--pv-ink)]">{t("account.language")}</p>
      <div className="flex gap-2">
        {(["en", "hi"] as const).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => pick(code)}
            disabled={busy}
            className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${lang === code ? "border-[var(--pv-green-700)] bg-[var(--pv-green-100)]" : "border-[var(--pv-border)] bg-[var(--pv-surface)]"} disabled:opacity-50`}
          >
            {t(code === "en" ? "auth.language.en" : "auth.language.hi")}
          </button>
        ))}
      </div>
      <p className="text-xs text-[var(--pv-ink-faint)]">{t("account.languageHint")}</p>
    </div>
  );
}

export function NotificationsCard({ token }: { token: string }) {
  const { t } = useLanguage();
  const [state, setState] = useState<PushState | null>(null);
  const [prefs, setPrefs] = useState<{ notifyTherapySlots: boolean; notifyLogNudge: boolean; notifyWeeklyDigest: boolean; notifyNewFromTherapist: boolean; notifyVisualSchedules: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void pushState().then(setState).catch(() => setState("unsupported"));
    void api.getNotificationPrefs(token).then(setPrefs).catch(() => undefined);
  }, [token]);

  async function turnOn() {
    setBusy(true);
    try {
      setState(await enablePush(token));
    } finally {
      setBusy(false);
    }
  }

  async function toggle(key: "notifyTherapySlots" | "notifyLogNudge" | "notifyWeeklyDigest" | "notifyNewFromTherapist" | "notifyVisualSchedules") {
    if (!prefs) return;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      const saved = await api.updateNotificationPrefs(token, { [key]: next[key] });
      setPrefs(saved);
    } catch {
      // Revert on failure so the UI stays honest.
      setPrefs(prefs);
    }
  }

  return (
    <section>
      <h2 className="mb-2 text-[0.78rem] font-bold uppercase tracking-wide text-[var(--pv-ink-faint)]">{t("notifications.title")}</h2>
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-4">
        {state === "on" ? (
          <p className="text-sm text-[var(--pv-ink-soft)]">{t("notifications.on")}</p>
        ) : state === "blocked" ? (
          <p className="text-sm text-red-700">{t("notifications.blocked")}</p>
        ) : state === "needs-home-screen" ? (
          <p className="text-sm text-[var(--pv-ink-soft)]">{t("notifications.needsHomeScreen")}</p>
        ) : state === "unsupported" ? (
          <p className="text-sm text-[var(--pv-ink-soft)]">{t("notifications.unsupported")}</p>
        ) : (
          <button type="button" onClick={turnOn} disabled={busy} className="self-start rounded-2xl bg-[var(--pv-green-700)] px-4 py-2.5 text-[0.95rem] font-semibold text-white disabled:opacity-50">
            {busy ? t("notifications.turningOn") : t("notifications.turnOn")}
          </button>
        )}

        {prefs ? (
          <div className="flex flex-col gap-2">
            <PrefRow label={t("notifications.newFromTherapist")} checked={prefs.notifyNewFromTherapist} onChange={() => toggle("notifyNewFromTherapist")} />
            <PrefRow label={t("notifications.visualSchedules")} checked={prefs.notifyVisualSchedules} onChange={() => toggle("notifyVisualSchedules")} />
            <PrefRow label={t("notifications.beforeTherapy")} checked={prefs.notifyTherapySlots} onChange={() => toggle("notifyTherapySlots")} />
            <PrefRow label={t("notifications.logNudge")} checked={prefs.notifyLogNudge} onChange={() => toggle("notifyLogNudge")} />
            <PrefRow label={t("notifications.weeklyDigest")} checked={prefs.notifyWeeklyDigest} onChange={() => toggle("notifyWeeklyDigest")} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function PrefRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm text-[var(--pv-ink)]">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={onChange} className="h-5 w-5 accent-[var(--pv-green-700)]" />
    </label>
  );
}

/** "Your account" on the Profile tab: download my data, delete my account. */
export function AccountSection({ token, name, email, scheduledPurgeAt, onChanged }: { token: string; name: string | null; email: string; scheduledPurgeAt: string | null; onChanged: () => void }) {
  const { t } = useLanguage();
  const [downloading, setDownloading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setError("");
    setDownloading(true);
    try {
      const { path } = await api.dataExportLink(token);
      // A plain navigation: the server answers with a file download, so the page stays put. In the
      // Android app, a link to the API's own address opens in the phone's browser, which saves it.
      window.location.assign(apiUrl(path));
    } catch {
      setError("Couldn't prepare your data. Try again.");
    } finally {
      setDownloading(false);
    }
  }

  async function confirmDelete(e: FormEvent) {
    e.preventDefault();
    setError("");
    setDeleting(true);
    try {
      await api.requestAccountDeletion(token, password);
      setConfirming(false);
      setPassword("");
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't delete your account. Try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section id="account">
      <h2 className="mb-2 text-[0.78rem] font-bold uppercase tracking-wide text-[var(--pv-ink-faint)]">{t("account.yourAccount")}</h2>
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-4">
        <EditNameRow token={token} name={name} onChanged={onChanged} />
        <p className="text-xs text-[var(--pv-ink-faint)]">{email}</p>
        <LanguagePickerRow token={token} />
        <ChangePasswordBlock token={token} />
        <button type="button" onClick={download} disabled={downloading} className="text-left text-[0.98rem] font-semibold text-[var(--pv-green-700)]">
          {downloading ? "…" : t("account.downloadMyData")}
        </button>
        {error && !confirming ? <p className="text-sm text-red-600">{error}</p> : null}

        {scheduledPurgeAt ? (
          <DeletionBanner token={token} scheduledPurgeAt={scheduledPurgeAt} onChanged={onChanged} />
        ) : confirming ? (
          <form onSubmit={confirmDelete} className="flex flex-col gap-3 border-t border-[var(--pv-border)] pt-3">
            <p className="font-semibold text-[var(--pv-ink)]">Delete your account?</p>
            <WhatDeletionDoes />
            <TextField id="deletePassword" label="Enter your password to confirm" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <button
              type="submit"
              disabled={deleting || !password}
              className="w-full rounded-2xl bg-red-600 px-5 py-3.5 text-[1.05rem] font-semibold text-white transition disabled:cursor-not-allowed disabled:bg-[var(--pv-border)] disabled:text-[var(--pv-ink-faint)]"
            >
              {deleting ? "Deleting..." : "Delete my account"}
            </button>
            <button type="button" onClick={() => { setConfirming(false); setError(""); }} className="text-[0.9rem] font-medium text-[var(--pv-ink-faint)]">
              Cancel
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="text-left text-[0.98rem] font-semibold text-red-600">
            {t("account.deleteMyAccount")}
          </button>
        )}
      </div>
    </section>
  );
}

/** The public page at /delete-account (the link Google Play shows): explains, then asks to sign in. */
export function DeleteAccountInfo({ onSignIn, onBack }: { onSignIn: () => void; onBack: () => void }) {
  return (
    <AuthShell onBack={onBack}>
      <div className="flex flex-col gap-5">
        <StepHeading title="Delete your Pravnya account" />
        <p className="text-[0.98rem] text-[var(--pv-ink-soft)]">Sign in, then go to Profile → Your account → Delete my account. We'll take you straight there.</p>
        <WhatDeletionDoes />
        <PrimaryButton type="button" onClick={onSignIn}>
          Sign in to delete
        </PrimaryButton>
      </div>
    </AuthShell>
  );
}
