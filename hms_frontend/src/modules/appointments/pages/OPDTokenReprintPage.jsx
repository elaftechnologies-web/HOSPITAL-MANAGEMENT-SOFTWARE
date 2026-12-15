import { useState } from "react"
import DashboardLayout from "../../../shared/components/layout/DashboardLayout"
import { useSearchReceiptsQuery, openTokenReceiptPdf } from "../services/appointmentApi"
import {
  Search, Printer, RotateCcw, Calendar, User, Stethoscope,
  FileText, Clock, AlertTriangle
} from "lucide-react"

const PAYMENT_ICONS = {
  Cash: "Cash",
  "Card / POS": "Card",
  "Online / Bank Transfer": "Online",
  "Insurance / TPL": "Insurance",
  "Waived / Exempt": "Waived",
}

export default function OPDTokenReprintPage() {
  const [search, setSearch] = useState("")
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split("T")[0])
  const [printingId, setPrintingId] = useState(null)

  const shouldFetch = search.length >= 2 || !!dateFilter
  const { data, isLoading, isFetching } = useSearchReceiptsQuery(
    { search: search || undefined, date: dateFilter || undefined },
    { skip: !shouldFetch }
  )

  const results = data?.results || []

  const handleReprint = async (appointmentId) => {
    setPrintingId(appointmentId)
    const token = localStorage.getItem("hms_access_token") || ""
    openTokenReceiptPdf(appointmentId, token)
    setTimeout(() => setPrintingId(null), 2000)
  }

  return (
    <DashboardLayout title="OPD Token Reprint">
      <div style={{
        background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f4c81 100%)",
        color: "#fff", borderRadius: "16px", padding: "1.5rem",
        marginBottom: "1.5rem", display: "flex", justifyContent: "space-between",
        alignItems: "center", flexWrap: "wrap", gap: "1rem",
        boxShadow: "0 8px 32px rgba(15,76,129,0.3)"
      }}>
        <div>
          <div style={{ fontSize: "0.78rem", fontWeight: 700, opacity: 0.75, textTransform: "uppercase", letterSpacing: "0.1em" }}>
            Reception -- Token and Fee Receipt Management
          </div>
          <h1 style={{ fontFamily: "var(--font-family-heading)", fontSize: "1.6rem", fontWeight: 800, margin: "0.2rem 0" }}>
            OPD Token Reprint Center
          </h1>
          <p style={{ fontSize: "0.88rem", opacity: 0.85 }}>
            Search by patient name, MRN, or receipt number to reprint a token slip
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "rgba(255,255,255,0.1)", borderRadius: "10px", padding: "0.6rem 1rem", fontSize: "0.82rem" }}>
          <RotateCcw size={15} /> Reprint preserves original token and receipt numbers
        </div>
      </div>

      <div className="card" style={{ marginBottom: "1.5rem", padding: "1.25rem" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{
            flex: 1, minWidth: 260, display: "flex", alignItems: "center", gap: "0.5rem",
            border: "2px solid rgba(15,76,129,0.2)", borderRadius: "10px",
            padding: "0.55rem 1rem", background: "#fff"
          }}>
            <Search size={16} color="#0f4c81" />
            <input
              id="reprint-search-input"
              placeholder="Search patient name, MRN, or receipt number..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ border: "none", outline: "none", flex: 1, fontSize: "0.88rem" }}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Calendar size={15} color="#64748b" />
            <input
              id="reprint-date-filter"
              type="date"
              className="form-control"
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
              style={{ width: 165 }}
            />
          </div>
          {(search || dateFilter) && (
            <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(""); setDateFilter(""); }}>
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{
          padding: "1rem 1.5rem", borderBottom: "1px solid var(--color-border)",
          display: "flex", justifyContent: "space-between", alignItems: "center"
        }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <FileText size={16} color="#0f4c81" /> Token Receipt Results
          </h3>
          <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
            {isFetching ? "Searching..." : shouldFetch ? results.length + " result" + (results.length !== 1 ? "s" : "") + " found" : ""}
          </span>
        </div>

        {(isLoading || isFetching) ? (
          <div style={{ padding: "3rem", textAlign: "center" }}>
            <p className="text-muted">Searching receipts...</p>
          </div>
        ) : results.length === 0 && shouldFetch ? (
          <div style={{ padding: "3rem", textAlign: "center" }}>
            <AlertTriangle size={32} color="#f59e0b" style={{ marginBottom: "0.75rem" }} />
            <p style={{ fontWeight: 700 }}>No receipts found</p>
            <p className="text-muted text-sm">Try a different name, MRN, or receipt number.</p>
          </div>
        ) : (
          results.map((r) => (
            <div key={r.receipt_id} style={{
              padding: "1rem 1.5rem", borderBottom: "1px solid var(--color-border)",
              display: "flex", alignItems: "center", gap: "1.25rem", flexWrap: "wrap",
              transition: "background 0.15s", cursor: "default"
            }}>
              <div style={{
                background: "linear-gradient(135deg, #0f4c81, #0284c7)",
                color: "#fff", borderRadius: "10px", padding: "0.5rem 0.9rem",
                textAlign: "center", minWidth: 70, flexShrink: 0
              }}>
                <div style={{ fontSize: "0.55rem", fontWeight: 700, opacity: 0.8, letterSpacing: "0.05em" }}>TOKEN</div>
                <div style={{ fontSize: "1.1rem", fontWeight: 900, fontFamily: "monospace" }}>{r.token_number}</div>
              </div>

              <div style={{ flex: 1, minWidth: 160 }}>
                <div style={{ fontWeight: 800, fontSize: "0.92rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                  <User size={13} color="#0f4c81" /> {r.patient_name}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", marginTop: "2px" }}>
                  MRN: {r.patient_mrn}
                </div>
              </div>

              <div style={{ minWidth: 140 }}>
                <div style={{ fontWeight: 600, fontSize: "0.82rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                  <Stethoscope size={13} color="#0284c7" /> {r.doctor_name}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--color-text-muted)" }}>{r.department_name}</div>
              </div>

              <div style={{ minWidth: 110 }}>
                <div style={{ fontSize: "0.8rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.3rem" }}>
                  <Calendar size={13} color="#64748b" /> {r.appointment_date}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", marginTop: "2px" }}>
                  <Clock size={11} style={{ display: "inline", verticalAlign: "middle" }} /> {r.slot_time ? r.slot_time.substring(0, 5) : ""}
                </div>
              </div>

              <div style={{ minWidth: 100, textAlign: "right" }}>
                <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "#166534" }}>Rs. {r.fee_amount}</div>
                <div style={{ fontSize: "0.7rem", color: "var(--color-text-muted)" }}>
                  {PAYMENT_ICONS[r.payment_method] || ""} {r.payment_method}
                </div>
              </div>

              <div style={{ minWidth: 120 }}>
                <div style={{ fontSize: "0.72rem", color: "var(--color-text-muted)" }}>Receipt No.</div>
                <div style={{ fontWeight: 700, fontSize: "0.82rem", fontFamily: "monospace", color: "#0f4c81" }}>
                  {r.receipt_number}
                </div>
                {r.reprint_count > 0 && (
                  <div style={{ fontSize: "0.65rem", color: "#f59e0b", fontWeight: 700 }}>
                    Reprinted x{r.reprint_count}
                  </div>
                )}
              </div>

              <button
                id={"btn-reprint-" + r.receipt_id}
                onClick={() => handleReprint(r.appointment_id)}
                disabled={printingId === r.appointment_id}
                style={{
                  background: printingId === r.appointment_id ? "rgba(2,132,199,0.1)" : "linear-gradient(135deg, #0f4c81, #0284c7)",
                  color: printingId === r.appointment_id ? "#0284c7" : "#fff",
                  border: printingId === r.appointment_id ? "2px solid #0284c7" : "none",
                  borderRadius: "8px", padding: "0.55rem 1rem",
                  fontWeight: 700, fontSize: "0.82rem", cursor: "pointer",
                  display: "flex", alignItems: "center", gap: "0.4rem", flexShrink: 0,
                  transition: "all 0.2s"
                }}
              >
                <Printer size={14} />
                {printingId === r.appointment_id ? "Opening..." : "Reprint"}
              </button>
            </div>
          ))
        )}

        {!shouldFetch && (
          <div style={{ padding: "3rem", textAlign: "center" }}>
            <Search size={36} color="#cbd5e1" style={{ marginBottom: "1rem" }} />
            <p style={{ fontWeight: 700, color: "var(--color-text-secondary)" }}>
              Search for a patient or select a date to find token receipts
            </p>
            <p className="text-muted text-sm" style={{ marginTop: "0.5rem" }}>
              All reprints preserve the original token number and receipt number.
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
