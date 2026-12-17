import React, { useState, useMemo } from "react";

const INITIAL_SLOTS = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  code: `A-${String(i + 1).padStart(2, "0")}`,
  status: i < 4 ? "OCCUPIED" : "AVAILABLE",
  vehicleNumber: i < 4 ? `RAD ${100 + i}A` : null,
}));

const INITIAL_SESSIONS = [
  { id: "TKT-1001", vehicleNumber: "RAD 100A", vehicleType: "Car", slotCode: "A-01", entryTime: "2026-12-16 07:30", status: "ACTIVE" },
  { id: "TKT-1002", vehicleNumber: "RAD 101A", vehicleType: "SUV", slotCode: "A-02", entryTime: "2026-12-16 07:45", status: "ACTIVE" },
  { id: "TKT-1003", vehicleNumber: "RAD 102A", vehicleType: "Motorcycle", slotCode: "A-03", entryTime: "2026-12-16 08:00", status: "ACTIVE" },
  { id: "TKT-1004", vehicleNumber: "RAD 103A", vehicleType: "Car", slotCode: "A-04", entryTime: "2026-12-16 08:15", status: "ACTIVE" },
];

const ROLES = ["Owner", "Manager", "Attendant", "Cashier"];

export default function App() {
  const [user, setUser] = useState(null);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Attendant");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");

  const [activeTab, setActiveTab] = useState("dashboard");
  const [slots, setSlots] = useState(INITIAL_SLOTS);
  const [sessions, setSessions] = useState(INITIAL_SESSIONS);
  const [slotFilter, setSlotFilter] = useState("ALL");

  const [plate, setPlate] = useState("");
  const [vehicleType, setVehicleType] = useState("Car");
  const [phone, setPhone] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [photoPreview, setPhotoPreview] = useState(null);
  const [entryError, setEntryError] = useState("");
  const [lastTicket, setLastTicket] = useState(null);

  const [sessionSearch, setSessionSearch] = useState("");
  const [reportSearch, setReportSearch] = useState("");
  const [lotFilter, setLotFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

  const stats = useMemo(() => {
    const total = slots.length;
    const occupied = slots.filter((s) => s.status === "OCCUPIED").length;
    const available = total - occupied;
    const activeSessionsCount = sessions.filter((s) => s.status === "ACTIVE").length;
    const occupancyPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
    return { total, occupied, available, activeSessionsCount, occupancyPct };
  }, [slots, sessions]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setAuthError("Shyiramo imeli/telefone n'ijambo banga.");
      return;
    }
    setAuthError("");
    setUser({ name: identifier.trim(), role });
    setActiveTab("dashboard");
  };

  const handleLogout = () => {
    setUser(null);
    setPassword("");
    setAuthError("");
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) setPhotoPreview(URL.createObjectURL(file));
  };

  const handleRegisterVehicle = (e) => {
    e.preventDefault();
    setEntryError("");
    setLastTicket(null);

    const normalizedPlate = plate.trim().toUpperCase();
    if (!normalizedPlate) {
      setEntryError("Nomero y'ikinyabiziga irakenewe.");
      return;
    }

    const alreadyActive = sessions.some(
      (s) => s.status === "ACTIVE" && s.vehicleNumber.toUpperCase() === normalizedPlate
    );
    if (alreadyActive) {
      setEntryError("Iki kinyabiziga gisanzwe kiri mu parikingi.");
      return;
    }

    const chosenSlot = slots.find((s) => String(s.id) === String(selectedSlotId));
    if (!chosenSlot) {
      setEntryError("Hitamo umwanya wo guparikamo.");
      return;
    }
    if (chosenSlot.status === "OCCUPIED") {
      setEntryError("Uyu mwanya urafashwe. Hitamo undi.");
      return;
    }

    const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
    const ticketCode = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;

    const newSession = {
      id: ticketCode,
      vehicleNumber: normalizedPlate,
      vehicleType,
      phone: phone.trim() || "N/A",
      slotCode: chosenSlot.code,
      entryTime: nowStr,
      status: "ACTIVE",
      photo: photoPreview,
    };

    setSlots((prev) =>
      prev.map((s) =>
        s.id === chosenSlot.id
          ? { ...s, status: "OCCUPIED", vehicleNumber: normalizedPlate }
          : s
      )
    );
    setSessions((prev) => [newSession, ...prev]);
    setLastTicket(newSession);
    setPlate("");
    setPhone("");
    setSelectedSlotId("");
    setPhotoPreview(null);
  };

  const visibleSlots = slots.filter((s) => slotFilter === "ALL" || s.status === slotFilter);
  const visibleSessions = sessions.filter((s) =>
    s.vehicleNumber.toLowerCase().includes(sessionSearch.trim().toLowerCase())
  );
  const filteredReports = sessions.filter((s) => {
    const matchesSearch = s.vehicleNumber.toLowerCase().includes(reportSearch.trim().toLowerCase());
    const matchesLot = lotFilter === "ALL" || s.slotCode.startsWith(lotFilter);
    const matchesDate = !dateFilter || s.entryTime.startsWith(dateFilter);
    return matchesSearch && matchesLot && matchesDate;
  });

  const handleExportCSV = () => {
    const headers = ["Ticket ID", "Vehicle Number", "Type", "Slot", "Entry Time", "Status"];
    const rows = filteredReports.map((r) => [r.id, r.vehicleNumber, r.vehicleType, r.slotCode, r.entryTime, r.status]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].map((e) => e.join(",")).join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "parkflow_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!user) {
    return (
      <div className="auth-container">
        <form className="card auth-card" onSubmit={handleLogin}>
          <h1>ParkFlow Login</h1>
          <p className="muted">Injira ukoresheje konti yawe</p>
          {authError && <div className="alert error">{authError}</div>}
          <label>
            Email cyangwa Telefoni
            <input type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="urugero@parkflow.rw" />
          </label>
          <label>
            Ijambo banga (Password)
            <div className="password-row">
              <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
              <button type="button" onClick={() => setShowPassword((prev) => !prev)}>{showPassword ? "Hide" : "Show"}</button>
            </div>
          </label>
          <label>
            Uruhare (Role)
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <button type="submit" className="btn-primary">Injira (Login)</button>
        </form>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div><strong>ParkFlow</strong> · Role: {user.role} ({user.name})</div>
        <nav className="nav-links">
          <button className={activeTab === "dashboard" ? "active" : ""} onClick={() => setActiveTab("dashboard")}>Dashboard</button>
          {(user.role === "Attendant" || user.role === "Manager" || user.role === "Owner") && (
            <button className={activeTab === "entry" ? "active" : ""} onClick={() => setActiveTab("entry")}>Vehicle Entry</button>
          )}
          <button className={activeTab === "sessions" ? "active" : ""} onClick={() => setActiveTab("sessions")}>Active Sessions</button>
          {(user.role === "Manager" || user.role === "Owner" || user.role === "Cashier") && (
            <button className={activeTab === "reports" ? "active" : ""} onClick={() => setActiveTab("reports")}>Reports</button>
          )}
          <button onClick={handleLogout}>Logout</button>
        </nav>
      </header>

      <main className="main-content">
        {activeTab === "dashboard" && (
          <section>
            <h2>Attendant Dashboard</h2>
            <div className="stats-grid">
              <div className="card stat-card"><span>Total Spaces</span><strong>{stats.total}</strong></div>
              <div className="card stat-card"><span>Available Spaces</span><strong>{stats.available}</strong></div>
              <div className="card stat-card"><span>Occupied Spaces</span><strong>{stats.occupied}</strong></div>
              <div className="card stat-card"><span>Active Sessions</span><strong>{stats.activeSessionsCount}</strong></div>
            </div>
            <div className="filter-bar">
              {["ALL", "AVAILABLE", "OCCUPIED"].map((f) => (
                <button key={f} className={slotFilter === f ? "active" : ""} onClick={() => setSlotFilter(f)}>{f}</button>
              ))}
            </div>
            <div className="slots-grid">
              {visibleSlots.map((slot) => {
                const isOccupied = slot.status === "OCCUPIED";
                return (
                  <button
                    key={slot.id}
                    disabled={isOccupied}
                    className={`slot-card ${isOccupied ? "occupied" : "available"}`}
                    onClick={() => {
                      if (!isOccupied) {
                        setSelectedSlotId(String(slot.id));
                        setActiveTab("entry");
                      }
                    }}
                  >
                    <strong>{slot.code}</strong>
                    <span>{slot.status}</span>
                    {slot.vehicleNumber && <small>{slot.vehicleNumber}</small>}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === "entry" && (
          <section className="card">
            <h2>Vehicle Entry Registration</h2>
            {entryError && <div className="alert error">{entryError}</div>}
            <form onSubmit={handleRegisterVehicle} className="entry-form">
              <label>
                Vehicle Registration Number *
                <input type="text" value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="RAD 456B" />
              </label>
              <label>
                Vehicle Type
                <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
                  <option value="Car">Car</option>
                  <option value="Motorcycle">Motorcycle</option>
                  <option value="SUV">SUV</option>
                  <option value="Truck">Truck</option>
                </select>
              </label>
              <label>
                Customer Phone Number (Optional)
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0788000000" />
              </label>
              <label>
                Available Parking Slot *
                <select value={selectedSlotId} onChange={(e) => setSelectedSlotId(e.target.value)}>
                  <option value="">-- Hitamo umwanya --</option>
                  {slots.map((s) => (
                    <option key={s.id} value={s.id} disabled={s.status === "OCCUPIED"}>{s.code} ({s.status})</option>
                  ))}
                </select>
              </label>
              <label>
                Vehicle Photo / Camera Capture
                <input type="file" accept="image/*" capture="environment" onChange={handlePhotoChange} />
              </label>
              {photoPreview && (
                <div className="photo-preview">
                  <img src={photoPreview} alt="Preview" />
                  <button type="button" onClick={() => setPhotoPreview(null)}>Remove Photo</button>
                </div>
              )}
              <button type="submit" className="btn-primary">Register Entry & Generate Ticket</button>
            </form>
            {lastTicket && (
              <div className="alert success">
                <h3>Entry Confirmed — Ticket Generated</h3>
                <p><strong>Ticket Ref:</strong> {lastTicket.id}</p>
                <p><strong>Vehicle:</strong> {lastTicket.vehicleNumber} ({lastTicket.vehicleType})</p>
                <p><strong>Slot:</strong> {lastTicket.slotCode}</p>
                <p><strong>Entry Time:</strong> {lastTicket.entryTime}</p>
              </div>
            )}
          </section>
        )}

        {activeTab === "sessions" && (
          <section className="card">
            <h2>Active Parking Sessions</h2>
            <input type="text" placeholder="Shakisha nomero y'ikinyabiziga..." value={sessionSearch} onChange={(e) => setSessionSearch(e.target.value)} />
            {visibleSessions.length === 0 ? (
              <p className="muted">Nta kinyabiziga kibonetse.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Ticket Ref</th><th>Vehicle</th><th>Type</th><th>Slot</th><th>Entry Date & Time</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {visibleSessions.map((s) => (
                      <tr key={s.id}><td>{s.id}</td><td>{s.vehicleNumber}</td><td>{s.vehicleType}</td><td>{s.slotCode}</td><td>{s.entryTime}</td><td>{s.status}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === "reports" && (
          <section className="card">
            <div className="reports-header">
              <h2>Parking Reports</h2>
              <button onClick={handleExportCSV} className="btn-primary">Export CSV</button>
            </div>
            <div className="filters-row">
              <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
              <select value={lotFilter} onChange={(e) => setLotFilter(e.target.value)}>
                <option value="ALL">All Lots</option>
                <option value="A-">Zone A</option>
              </select>
              <input type="text" placeholder="Search plate..." value={reportSearch} onChange={(e) => setReportSearch(e.target.value)} />
            </div>
            <div className="stats-grid">
              <div className="card stat-card"><span>Total Sessions</span><strong>{sessions.length}</strong></div>
              <div className="card stat-card"><span>Active Sessions</span><strong>{stats.activeSessionsCount}</strong></div>
              <div className="card stat-card"><span>Available Spaces</span><strong>{stats.available}</strong></div>
              <div className="card stat-card"><span>Occupied Spaces</span><strong>{stats.occupied}</strong></div>
              <div className="card stat-card"><span>Occupancy %</span><strong>{stats.occupancyPct}%</strong></div>
            </div>
            {filteredReports.length === 0 ? (
              <p className="muted">Nta raporo zihuye n'ibyo wahisemo.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Ticket ID</th><th>Vehicle</th><th>Type</th><th>Slot</th><th>Entry Time</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {filteredReports.map((r) => (
                      <tr key={r.id}><td>{r.id}</td><td>{r.vehicleNumber}</td><td>{r.vehicleType}</td><td>{r.slotCode}</td><td>{r.entryTime}</td><td>{r.status}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}


