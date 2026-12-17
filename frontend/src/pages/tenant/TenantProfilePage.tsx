import { useEffect, useState } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { useAuth } from "../../context/AuthContext";
import { api, ApiError } from "../../api/client";
import type { AuditLogEntry, Tenant, TenantHealth } from "../../api/types";
import {
  businessFieldsFromTenant,
  businessFieldsToUpdateInput,
  EMPTY_BUSINESS_FORM,
  TenantBusinessFieldsSection,
  type BusinessFormState
} from "../../components/TenantBusinessFields";

const KYC_LABEL: Record<Tenant["kycStatus"], string> = {
  PENDING: "Pending review",
  VERIFIED: "Verified",
  REJECTED: "Rejected -- contact us to resolve"
};

const ACTION_LABEL: Record<string, string> = {
  TENANT_STATUS_CHANGED: "Status changed",
  TENANT_KYC_STATUS_CHANGED: "KYC status changed",
  THERAPIST_INVITED: "Therapist invited",
  THERAPIST_INVITATION_REVOKED: "Therapist invitation revoked",
  KID_ADDED: "Kid added",
  PARENT_LINKED: "Parent linked to a kid"
};

function auditLabel(entry: AuditLogEntry): string {
  const label = ACTION_LABEL[entry.action] ?? entry.action;
  if (entry.fromValue && entry.toValue) return `${label}: ${entry.fromValue} → ${entry.toValue}`;
  if (entry.toValue) return `${label}: ${entry.toValue}`;
  return label;
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ marginBottom: "0.6rem" }}>
      <span className="field-label">{label}</span>
      <p style={{ margin: "0.1rem 0 0" }}>{value ?? <span className="hint-text">—</span>}</p>
    </div>
  );
}

/** Self-service business profile for a tenant admin -- same fields as the superadmin's
 * TenantDetailPage, minus KYC editing (that's a Pravnya-side decision, shown read-only here), and
 * the business profile form here stays always-editable rather than behind an Edit toggle -- it's
 * the admin's own tenant, not someone else's record being reviewed. */
export function TenantProfilePage() {
  const { token } = useAuth();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [health, setHealth] = useState<TenantHealth | null>(null);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [form, setForm] = useState<BusinessFormState>(EMPTY_BUSINESS_FORM);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "profile" | "activity">("overview");

  function load() {
    api.getOwnTenantProfile(token!).then((t) => {
      setTenant(t);
      setForm(businessFieldsFromTenant(t));
    });
    api.getOwnTenantHealth(token!).then(setHealth);
    api.listOwnTenantAuditLog(token!).then(setAuditLog);
  }

  useEffect(load, [token]);

  function set<K extends keyof BusinessFormState>(key: K, value: BusinessFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  async function handleSave() {
    setError("");
    setSaving(true);
    try {
      const updated = await api.updateOwnTenantProfile(token!, businessFieldsToUpdateInput(form));
      setTenant(updated);
      setForm(businessFieldsFromTenant(updated));
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save your business profile");
    } finally {
      setSaving(false);
    }
  }

  if (!tenant) return <p className="empty-state">Loading...</p>;

  return (
    <div>
      <h1>{tenant.name}</h1>

      <div className="admin-tabs" role="tablist" aria-label="Tenant profile sections">
        {([
          ["overview", "Overview"],
          ["profile", "Business Profile"],
          ["activity", "Activity"]
        ] as const).map(([id, label]) => (
          <button
            key={id}
            id={`tenant-profile-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-controls={`tenant-profile-panel-${id}`}
            className={activeTab === id ? "admin-tab admin-tab-active" : "admin-tab"}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "overview" ? (
        <section id="tenant-profile-panel-overview" role="tabpanel" aria-labelledby="tenant-profile-tab-overview">
          <div className="form-panel" style={{ maxWidth: 480 }}>
            <Field label="Kids" value={health?.totalKids} />
            <Field label="No goals yet" value={health?.kidsWithNoGoals} />
            <Field label="No activity in 30 days" value={health?.kidsWithNoRecentActivity} />
          </div>
        </section>
      ) : null}

      {activeTab === "profile" ? (
        <section id="tenant-profile-panel-profile" role="tabpanel" aria-labelledby="tenant-profile-tab-profile">
          <p className="hint-text" style={{ marginBottom: "1.25rem" }}>
            Tell us more about {tenant.name} -- this helps us verify your account and shows up wherever your profile is displayed.
          </p>
          <div className="form-panel" style={{ maxWidth: 820 }}>
            <TenantBusinessFieldsSection form={form} onChange={set} />

            <fieldset className="form-group">
              <legend>KYC</legend>
              <p>{KYC_LABEL[tenant.kycStatus]}</p>
              {tenant.kycNotes ? <p className="hint-text">{tenant.kycNotes}</p> : null}
            </fieldset>

            {error ? <p className="error-text">{error}</p> : null}
            {saved ? <p className="hint-text">Saved.</p> : null}

            <Button label={saving ? "Saving..." : "Save"} className="p-button-sm" onClick={handleSave} disabled={saving} />
          </div>
        </section>
      ) : null}

      {activeTab === "activity" ? (
        <section id="tenant-profile-panel-activity" role="tabpanel" aria-labelledby="tenant-profile-tab-activity">
          <DataTable value={auditLog} emptyMessage="No activity recorded yet." size="small" stripedRows>
            <Column header="When" body={(entry: AuditLogEntry) => new Date(entry.createdAt).toLocaleString()} />
            <Column header="Change" body={auditLabel} />
          </DataTable>
        </section>
      ) : null}
    </div>
  );
}
