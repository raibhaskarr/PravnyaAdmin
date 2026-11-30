import { useEffect, useRef, useState } from "react";
import {
  api,
  ApiError,
  SCHEDULE_DAYS,
  SCHEDULE_LABELS,
  type LinkedTherapist,
  type ScheduleSlot,
  type TherapistInvitationSummary
} from "../api/client";
import mark from "../brand/mark.svg";
import { ChoiceChip, PrimaryButton, TextField } from "../onboarding/components";
import { QuestionsCard } from "./QuestionsCard";

// Care Team and Schedule, the two real sections of what's planned to become a fuller per-kid
// Profile tab. Schedule is recurring weekly slots ("Speech Therapy, every Tuesday 4pm"), not
// dated calendar appointments -- a slot optionally links to one of the therapists already on
// Care Team, since that's the one list of "real" therapists this kid actually has.

const STATUS_LABEL: Record<TherapistInvitationSummary["status"], string> = {
  PENDING: "Invite sent",
  ACCEPTED: "Joined",
  EXPIRED: "Expired",
  REVOKED: "Revoked"
};

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function TherapistCard({ therapist, onUnlink, busy }: { therapist: LinkedTherapist; onUnlink: () => void; busy: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-[0.98rem] font-semibold text-[var(--pv-ink)]">{therapist.name}</p>
        <p className="truncate text-[0.82rem] text-[var(--pv-ink-faint)]">{therapist.tenant.name}</p>
      </div>
      <button
        type="button"
        onClick={onUnlink}
        disabled={busy}
        className="flex-shrink-0 whitespace-nowrap text-[0.8rem] font-medium text-[var(--pv-ink-faint)] transition hover:text-red-600 disabled:opacity-50"
      >
        {busy ? "Removing..." : "Remove"}
      </button>
    </div>
  );
}

function InvitationCard({
  invitation,
  onRevoke,
  onResend,
  busy
}: {
  invitation: TherapistInvitationSummary;
  onRevoke: () => void;
  onResend: () => void;
  busy: boolean;
}) {
  const pending = invitation.status === "PENDING";
  const expired = invitation.status === "EXPIRED";
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-[0.95rem] font-medium text-[var(--pv-ink)]">{invitation.email}</p>
        <span
          className={`flex-shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
            pending ? "bg-[var(--pv-orange-100)] text-[#8a5a1f]" : "bg-[var(--pv-border)] text-[var(--pv-ink-soft)]"
          }`}
        >
          {STATUS_LABEL[invitation.status]}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.78rem] text-[var(--pv-ink-faint)]">Sent {formatDate(invitation.createdAt)}</p>
        <div className="flex flex-shrink-0 items-center gap-3">
          {pending || expired ? (
            <button type="button" onClick={onResend} disabled={busy} className="whitespace-nowrap text-[0.8rem] font-medium text-[var(--pv-green-700)] transition hover:underline disabled:opacity-50">
              {expired ? "Retry" : "Resend"}
            </button>
          ) : null}
          {pending ? (
            <button type="button" onClick={onRevoke} disabled={busy} className="whitespace-nowrap text-[0.8rem] font-medium text-[var(--pv-ink-faint)] transition hover:text-red-600 disabled:opacity-50">
              Cancel
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

function ScheduleRow({
  slot,
  editing,
  onEdit,
  onDelete
}: {
  slot: ScheduleSlot;
  editing: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 ${
        editing ? "border-[var(--pv-green-500)] bg-[var(--pv-green-100)]" : "border-[var(--pv-border)] bg-[var(--pv-surface)]"
      }`}
    >
      <div className="min-w-0">
        <p className="text-[0.95rem] font-semibold text-[var(--pv-ink)]">
          {slot.dayOfWeek} · {formatTime(slot.startTime)}
        </p>
        <p className="text-[0.82rem] text-[var(--pv-ink-faint)]">
          {slot.label}
          {slot.therapist ? ` — ${slot.therapist.name}` : ""}
        </p>
      </div>
      <div className="flex flex-shrink-0 items-center gap-3">
        <button type="button" onClick={onEdit} className="whitespace-nowrap text-[0.8rem] font-medium text-[var(--pv-green-700)] transition hover:underline">
          {editing ? "Editing..." : "Edit"}
        </button>
        <button type="button" onClick={onDelete} aria-label="Remove slot" className="px-1 text-[1.1rem] text-[var(--pv-ink-faint)] transition hover:text-red-600">
          ×
        </button>
      </div>
    </div>
  );
}

export function Profile({
  token,
  kidId,
  kidName,
  account = null,
  focusAccount = false
}: {
  token: string;
  kidId: string;
  kidName: string;
  account?: React.ReactNode;
  /** Scroll to "Your account" once loaded -- for parents arriving from the /delete-account link. */
  focusAccount?: boolean;
}) {
  const accountRef = useRef<HTMLDivElement>(null);
  const [therapists, setTherapists] = useState<LinkedTherapist[] | null>(null);
  const [invitations, setInvitations] = useState<TherapistInvitationSummary[] | null>(null);
  const [schedule, setSchedule] = useState<ScheduleSlot[] | null>(null);
  const [error, setError] = useState("");

  const [email, setEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteResult, setInviteResult] = useState("");

  const [actioningId, setActioningId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const [newLabel, setNewLabel] = useState<string>(SCHEDULE_LABELS[0]);
  const [newDay, setNewDay] = useState<string>(SCHEDULE_DAYS[0]);
  const [newTime, setNewTime] = useState("16:00");
  const [newTherapistId, setNewTherapistId] = useState("");
  const [addingSlot, setAddingSlot] = useState(false);
  const [slotError, setSlotError] = useState("");
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);

  function refetch() {
    setError("");
    Promise.all([api.listTherapists(token, kidId), api.listTherapistInvitations(token, kidId), api.listSchedule(token, kidId)])
      .then(([t, i, s]) => {
        setTherapists(t);
        setInvitations(i);
        setSchedule(s);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load the care team. Try again."));
  }

  useEffect(() => {
    setTherapists(null);
    setInvitations(null);
    setSchedule(null);
    refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, kidId]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || inviting) return;
    setInviting(true);
    setInviteError("");
    setInviteResult("");
    try {
      const result = await api.inviteTherapist(token, kidId, trimmed);
      setEmail("");
      setInviteResult(
        result.linked
          ? `Found them -- added to ${kidName}'s care team.`
          : `Invite sent to ${trimmed}. They'll get an email to set up their account.`
      );
      refetch();
    } catch (err) {
      setInviteError(err instanceof ApiError ? err.message : "Couldn't send that invite. Try again.");
    } finally {
      setInviting(false);
    }
  }

  async function handleRevoke(invitationId: string) {
    setActioningId(invitationId);
    setActionError("");
    try {
      await api.revokeTherapistInvitation(token, kidId, invitationId);
      refetch();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Couldn't cancel that invite. Try again.");
    } finally {
      setActioningId(null);
    }
  }

  async function handleResend(invitationId: string) {
    setActioningId(invitationId);
    setActionError("");
    try {
      await api.resendTherapistInvitation(token, kidId, invitationId);
      refetch();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Couldn't resend that invite. Try again.");
    } finally {
      setActioningId(null);
    }
  }

  async function handleUnlink(therapistId: string) {
    setActioningId(therapistId);
    setActionError("");
    try {
      await api.unlinkTherapist(token, kidId, therapistId);
      refetch();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Couldn't remove that therapist. Try again.");
    } finally {
      setActioningId(null);
    }
  }

  function startEditSlot(slot: ScheduleSlot) {
    setEditingSlotId(slot.id);
    setNewLabel(slot.label);
    setNewDay(slot.dayOfWeek);
    setNewTime(slot.startTime);
    setNewTherapistId(slot.therapist?.id ?? "");
    setSlotError("");
  }

  function cancelEditSlot() {
    setEditingSlotId(null);
    setNewLabel(SCHEDULE_LABELS[0]);
    setNewDay(SCHEDULE_DAYS[0]);
    setNewTime("16:00");
    setNewTherapistId("");
    setSlotError("");
  }

  async function handleAddSlot(e: React.FormEvent) {
    e.preventDefault();
    if (addingSlot) return;
    setAddingSlot(true);
    setSlotError("");
    const input = { label: newLabel, dayOfWeek: newDay, startTime: newTime, therapistId: newTherapistId || undefined };
    try {
      if (editingSlotId) {
        await api.updateScheduleSlot(token, kidId, editingSlotId, input);
      } else {
        await api.createScheduleSlot(token, kidId, input);
      }
      cancelEditSlot();
      refetch();
    } catch (err) {
      setSlotError(
        err instanceof ApiError ? err.message : `Couldn't ${editingSlotId ? "save that change" : "add that slot"}. Try again.`
      );
    } finally {
      setAddingSlot(false);
    }
  }

  async function handleDeleteSlot(slotId: string) {
    try {
      await api.deleteScheduleSlot(token, kidId, slotId);
      if (editingSlotId === slotId) cancelEditSlot();
      refetch();
    } catch {
      // A failed delete just leaves the slot in place -- the list re-fetches successfully next
      // time regardless, no separate error state needed for a quiet background action like this.
    }
  }

  // EXPIRED kept visible (not just PENDING) so a lapsed invite stays a "Retry" button instead of
  // silently disappearing -- ACCEPTED is redundant with the therapist card above, REVOKED is a
  // dead end with nothing left to do, so neither earns a slot in this list.
  const loaded = !!therapists && !!invitations && !!schedule;
  useEffect(() => {
    if (focusAccount && loaded) accountRef.current?.scrollIntoView?.({ block: "start" });
  }, [focusAccount, loaded]);

  const actionableInvitations = (invitations ?? []).filter((i) => i.status === "PENDING" || i.status === "EXPIRED");

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--pv-bg)]">
      <header className="flex min-h-16 items-center gap-3 border-b border-[var(--pv-border)] bg-[var(--pv-surface)] px-5 py-3.5">
        <p className="text-[1.05rem] font-semibold text-[var(--pv-ink)]">Profile</p>
      </header>

      <main className="mx-auto w-full min-h-0 max-w-2xl flex-1 overflow-y-auto px-5 py-6">
        {error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : !therapists || !invitations || !schedule ? (
          <div className="flex justify-center py-10">
            <img src={mark} alt="" className="h-8 w-8 animate-pulse opacity-60" />
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <section>
              <h2 className="mb-2 text-[0.78rem] font-bold uppercase tracking-wide text-[var(--pv-ink-faint)]">Care team</h2>

              {therapists.length === 0 && actionableInvitations.length === 0 ? (
                <p className="text-sm text-[var(--pv-ink-faint)]">
                  No one's linked to {kidName}'s care team yet -- invite their therapist below.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {actionError ? <p className="text-sm text-red-600">{actionError}</p> : null}
                  {therapists.map((t) => (
                    <TherapistCard key={t.id} therapist={t} onUnlink={() => handleUnlink(t.id)} busy={actioningId === t.id} />
                  ))}
                  {actionableInvitations.map((i) => (
                    <InvitationCard
                      key={i.id}
                      invitation={i}
                      onRevoke={() => handleRevoke(i.id)}
                      onResend={() => handleResend(i.id)}
                      busy={actioningId === i.id}
                    />
                  ))}
                </div>
              )}

              <form onSubmit={handleInvite} className="mt-4 flex flex-col gap-3 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-4">
                <TextField
                  id="therapistEmail"
                  label="Invite a therapist"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="their.email@example.com"
                />
                {inviteError ? <p className="text-sm text-red-600">{inviteError}</p> : null}
                {inviteResult ? <p className="text-sm text-[var(--pv-green-700)]">{inviteResult}</p> : null}
                <PrimaryButton type="submit" disabled={inviting || !email.trim()}>
                  {inviting ? "Sending..." : "Invite"}
                </PrimaryButton>
              </form>
            </section>

            <section>
              <h2 className="mb-2 text-[0.78rem] font-bold uppercase tracking-wide text-[var(--pv-ink-faint)]">Schedule</h2>

              {schedule.length === 0 ? (
                <p className="text-sm text-[var(--pv-ink-faint)]">Nothing on {kidName}'s schedule yet -- add a weekly slot below.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {schedule.map((s) => (
                    <ScheduleRow
                      key={s.id}
                      slot={s}
                      editing={editingSlotId === s.id}
                      onEdit={() => startEditSlot(s)}
                      onDelete={() => handleDeleteSlot(s.id)}
                    />
                  ))}
                </div>
              )}

              <form onSubmit={handleAddSlot} className="mt-4 flex flex-col gap-3 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-4">
                {editingSlotId ? <p className="text-[0.82rem] font-medium text-[var(--pv-green-700)]">Editing this slot</p> : null}
                <div>
                  <span className="mb-1.5 block text-[0.95rem] font-medium text-[var(--pv-ink-soft)]">What</span>
                  <div className="flex flex-wrap gap-2">
                    {SCHEDULE_LABELS.map((l) => (
                      <ChoiceChip key={l} label={l} selected={newLabel === l} onClick={() => setNewLabel(l)} />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-[0.95rem] font-medium text-[var(--pv-ink-soft)]">Day</span>
                  <div className="flex flex-wrap gap-2">
                    {SCHEDULE_DAYS.map((d) => (
                      <ChoiceChip key={d} label={d} selected={newDay === d} onClick={() => setNewDay(d)} />
                    ))}
                  </div>
                </div>

                <TextField id="slotTime" label="Time" type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} />

                {therapists.length > 0 ? (
                  <label className="block">
                    <span className="mb-1.5 block text-[0.95rem] font-medium text-[var(--pv-ink-soft)]">Therapist (optional)</span>
                    <select
                      value={newTherapistId}
                      onChange={(e) => setNewTherapistId(e.target.value)}
                      className="w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-3 text-[1.05rem] text-[var(--pv-ink)] outline-none transition focus:border-[var(--pv-green-500)] focus:ring-2 focus:ring-[var(--pv-green-100)]"
                    >
                      <option value="">No therapist linked</option>
                      {therapists.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}

                {slotError ? <p className="text-sm text-red-600">{slotError}</p> : null}
                <div className="flex items-center gap-4">
                  <PrimaryButton type="submit" disabled={addingSlot}>
                    {addingSlot ? "Saving..." : editingSlotId ? "Save changes" : "Add to schedule"}
                  </PrimaryButton>
                  {editingSlotId ? (
                    <button type="button" onClick={cancelEditSlot} className="text-[0.85rem] font-medium text-[var(--pv-ink-faint)] transition hover:text-[var(--pv-ink)]">
                      Cancel
                    </button>
                  ) : null}
                </div>
              </form>
            </section>
          </div>
        )}
        <div className="mt-6">
          <QuestionsCard token={token} kidId={kidId} />
        </div>
        {account ? (
          <div ref={accountRef} className="mt-6">
            {account}
          </div>
        ) : null}
      </main>
    </div>
  );
}
