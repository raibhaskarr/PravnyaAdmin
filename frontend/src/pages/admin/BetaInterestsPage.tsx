import { useEffect, useState } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { useAuth } from "../../context/AuthContext";
import { api, ApiError } from "../../api/client";
import type { BetaInterest, BetaInterestStatus } from "../../api/types";

const STATUSES: BetaInterestStatus[] = ["NEW", "CONTACTED", "QUALIFIED", "INVITED", "CLOSED"];
const statusOptions = [{ label: "All statuses", value: "" }, ...STATUSES.map((value) => ({ label: value, value }))];

function label(value: string) {
  return value.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

export function BetaInterestsPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<BetaInterest[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const result = await api.listBetaInterests(token!, { status: status as BetaInterestStatus, search: search || undefined });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load beta interest");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [token, status]);

  async function update(item: BetaInterest, nextStatus: BetaInterestStatus) {
    if (nextStatus === item.status) return;
    try {
      const updated = await api.updateBetaInterest(token!, item.id, { status: nextStatus });
      setItems((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update submission");
    }
  }

  return (
    <div>
      <h1>Beta interest</h1>
      <p className="hint-text">People who asked to hear about the Pravnya beta.</p>
      <div className="page-toolbar" style={{ gap: "0.75rem" }}>
        <label className="sr-only" htmlFor="beta-interest-status-filter">Status filter</label>
        <Dropdown inputId="beta-interest-status-filter" ariaLabel="Beta interest status" value={status} options={statusOptions} onChange={(event) => setStatus(event.value)} placeholder="All statuses" />
        <InputText aria-label="Search beta interest" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void load(); }} placeholder="Search name, email or location" />
        <Button label="Search" icon="pi pi-search" onClick={() => void load()} />
        <Button label="Refresh" icon="pi pi-refresh" className="p-button-text" onClick={() => void load()} />
      </div>
      {error ? <p className="error-text">{error}</p> : null}
      <DataTable value={items} loading={loading} stripedRows size="small" emptyMessage="No beta-interest submissions yet." paginator rows={50} totalRecords={total}>
        <Column field="createdAt" header="Submitted" sortable body={(item: BetaInterest) => new Date(item.createdAt).toLocaleString()} />
        <Column header="Person" body={(item: BetaInterest) => <><strong>{item.name}</strong><br /><span className="hint-text">{item.email}</span></>} />
        <Column header="Role" body={(item: BetaInterest) => label(item.role)} />
        <Column header="Interest" body={(item: BetaInterest) => label(item.interest)} />
        <Column field="location" header="Location" />
        <Column header="Needs" body={(item: BetaInterest) => <span title={item.workflow}>{item.workflow.length > 70 ? `${item.workflow.slice(0, 70)}…` : item.workflow}</span>} />
        <Column header="Status" body={(item: BetaInterest) => (
          <>
            <label className="sr-only" htmlFor={`beta-interest-status-${item.id}`}>Status for {item.name}</label>
            <Dropdown inputId={`beta-interest-status-${item.id}`} ariaLabel={`Status for ${item.name}`} value={item.status} options={STATUSES.map((value) => ({ label: value, value }))} onChange={(event) => void update(item, event.value)} />
          </>
        )} />
      </DataTable>
    </div>
  );
}
