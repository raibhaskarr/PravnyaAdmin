import { useEffect, useState } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { useAuth } from "../../context/AuthContext";
import { api, ApiError } from "../../api/client";
import type { ContactSubmission, ContactSubmissionStatus } from "../../api/types";

const STATUSES: ContactSubmissionStatus[] = ["NEW", "IN_PROGRESS", "RESPONDED", "CLOSED"];
const statusOptions = [{ label: "All statuses", value: "" }, ...STATUSES.map((value) => ({ label: value.replace(/_/g, " "), value }))];
function label(value: string) { return value.replace(/-/g, " ").replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()); }

export function ContactSubmissionsPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<ContactSubmission[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const result = await api.listContactSubmissions(token!, { status: status as ContactSubmissionStatus, search: search || undefined });
      setItems(result.items); setTotal(result.total);
    } catch (err) { setError(err instanceof ApiError ? err.message : "Failed to load contact submissions"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [token, status]);

  async function update(item: ContactSubmission, nextStatus: ContactSubmissionStatus) {
    if (nextStatus === item.status) return;
    try {
      const updated = await api.updateContactSubmission(token!, item.id, { status: nextStatus });
      setItems((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
    } catch (err) { setError(err instanceof ApiError ? err.message : "Failed to update submission"); }
  }

  return <div>
    <h1>Contact Us</h1>
    <p className="hint-text">Messages submitted through pravnya.com.</p>
    <div className="page-toolbar" style={{ gap: "0.75rem" }}><label className="sr-only" htmlFor="contact-status-filter">Status filter</label><Dropdown inputId="contact-status-filter" ariaLabel="Contact submission status" value={status} options={statusOptions} onChange={(event) => setStatus(event.value)} /><InputText aria-label="Search contact submissions" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void load(); }} placeholder="Search name, email or subject" /><Button label="Search" icon="pi pi-search" onClick={() => void load()} /><Button label="Refresh" icon="pi pi-refresh" className="p-button-text" onClick={() => void load()} /></div>
    {error ? <p className="error-text">{error}</p> : null}
    <DataTable value={items} loading={loading} stripedRows size="small" emptyMessage="No contact messages yet." paginator rows={50} totalRecords={total}>
      <Column field="createdAt" header="Submitted" sortable body={(item: ContactSubmission) => new Date(item.createdAt).toLocaleString()} />
      <Column header="Person" body={(item: ContactSubmission) => <><strong>{item.name}</strong><br /><span className="hint-text">{item.email}</span></>} />
      <Column header="Role" body={(item: ContactSubmission) => label(item.role)} />
      <Column field="subject" header="Subject" body={(item: ContactSubmission) => item.subject || "—"} />
      <Column header="Message" body={(item: ContactSubmission) => <span title={item.message}>{item.message.length > 90 ? `${item.message.slice(0, 90)}…` : item.message}</span>} />
      <Column header="Status" body={(item: ContactSubmission) => <><label className="sr-only" htmlFor={`contact-status-${item.id}`}>Status for {item.name}</label><Dropdown inputId={`contact-status-${item.id}`} ariaLabel={`Status for ${item.name}`} value={item.status} options={STATUSES.map((value) => ({ label: value.replace(/_/g, " "), value }))} onChange={(event) => void update(item, event.value)} /></>} />
    </DataTable>
  </div>;
}
