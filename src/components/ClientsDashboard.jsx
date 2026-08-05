import React, { useState, useMemo, useEffect } from "react";
import { translations } from "../lib/translations";
import Uploader from "./Uploader";

const Surface = ({ title, children, aside }) => (
  <section className="rounded-2xl bg-white/5 p-6 shadow-card ring-1 ring-white/10 backdrop-blur-sm">
    <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

const PaginationBar = ({ page, totalPages, onPage, t }) => (
  <div className="mt-4 flex items-center justify-between text-xs text-white/40">
    <span>{t?.common?.pageOf?.replace("{page}", page)?.replace("{total}", totalPages) || `Page ${page} of ${totalPages}`}</span>
    <div className="flex gap-2">
      <button className="rounded-lg border border-white/10 px-3 py-1.5 transition hover:bg-white/5 disabled:opacity-30" disabled={page <= 1} onClick={() => onPage(page - 1)}>{t?.common?.prev || "Prev"}</button>
      <button className="rounded-lg border border-white/10 px-3 py-1.5 transition hover:bg-white/5 disabled:opacity-30" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>{t?.common?.next || "Next"}</button>
    </div>
  </div>
);

export default function ClientsDashboard({ user, clients, busy, onCreate, onUpdate, onDelete, onViewCases, onViewDocuments, lang = "en", t, externalQuery = "" }) {
  const isAdmin = user?.role === "ADMIN";
  const isLawyer = user?.role === "LAWYER";
  const isStaff = isAdmin || isLawyer;
  const isClient = user?.role === "CLIENT";

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    gender: "",
    age: "",
    id_type: "",
    occupation: "",
    region: "",
    id_front_url: "",
    id_back_url: "",
    address: "",
    client_no: ""
  });
  const [editId, setEditId] = useState("");
  const [editForm, setEditForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    gender: "",
    age: "",
    id_type: "",
    occupation: "",
    region: "",
    id_front_url: "",
    id_back_url: "",
    address: "",
    client_no: ""
  });
  const [query, setQuery] = useState(externalQuery);
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const filtered = useMemo(() => {
    const q = (query || "").trim().toLowerCase();
    const data = Array.isArray(clients) ? clients : [];
    const base = q ? data.filter((c) => `${c.client_no || c.id} ${c.full_name} ${c.phone || ""} ${c.address || ""}`.toLowerCase().includes(q)) : data;
    const sorted = [...base];
    if (sortBy === "name_asc") sorted.sort((a, b) => (a.full_name || "").localeCompare(b.full_name || ""));
    if (sortBy === "name_desc") sorted.sort((a, b) => (b.full_name || "").localeCompare(a.full_name || ""));
    if (sortBy === "newest") sorted.sort((a, b) => (b.id || 0) - (a.id || 0));
    return sorted;
  }, [clients, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageSafe = Math.min(page, totalPages);
  const pageItems = filtered.slice((pageSafe - 1) * pageSize, pageSafe * pageSize);

  useEffect(() => {
    if (isClient && clients.length && !editId) {
      const myProfile = clients[0];
      setEditId(String(myProfile.id));
      setEditForm({
        full_name: myProfile.full_name || "",
        phone: myProfile.phone || "",
        email: myProfile.email || "",
        gender: myProfile.gender || "",
        age: myProfile.age || "",
        id_type: myProfile.id_type || "",
        occupation: myProfile.occupation || "",
        region: myProfile.region || "",
        id_front_url: myProfile.id_front_url || "",
        id_back_url: myProfile.id_back_url || "",
        address: myProfile.address || "",
        client_no: myProfile.client_no || ""
      });
    }
  }, [isClient, clients]);

  return (
    <div className="space-y-6 animate-rise">
      <div className="grid gap-6">
        {/* Profile Management */}
        {!isAdmin && (
          <div className="space-y-6">
            <Surface
              title={isClient ? (t?.clients?.profileInfo || "Profile Information") : (t?.clients?.registerClient || "Register Client")}
              aside={<span className="text-[10px] text-mint uppercase tracking-widest">{isClient ? (t?.clients?.contactDetails || "Contact Details") : (t?.clients?.newEntry || "New Entry")}</span>}
            >
            {isClient && clients.length === 0 ? (
              <form className="space-y-6" onSubmit={async (e) => {
                e.preventDefault();
                await onCreate(form);
                setForm({ full_name: "", phone: "", email: "", gender: "", age: "", id_type: "", occupation: "", region: "", id_front_url: "", id_back_url: "", address: "", client_no: "" });
              }}>
                <p className="text-xs text-white/60 mb-4">{t?.clients?.completeProfile || "Please complete your profile details to help us serve you better."}</p>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">NAME</label>
                    <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">PHONE</label>
                    <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">EMAIL</label>
                    <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="Email Address" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">GENDER</label>
                    <select className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">AGE</label>
                    <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="Age" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">ID TYPE</label>
                    <select className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" value={form.id_type} onChange={(e) => setForm({ ...form, id_type: e.target.value })}>
                      <option value="">Select ID Type</option>
                      <option value="NIDA">NIDA</option>
                      <option value="Voters">Voters Card</option>
                      <option value="Passport">Passport</option>
                      <option value="Driving">Driving License</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">OCCUPATION</label>
                    <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="e.g. Teacher" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">REGION / CITY</label>
                  <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="e.g. Dar es Salaam" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} />
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">IDENTITY CARD (FRONT VIEW)</label>
                    <Uploader
                      value={form.id_front_url}
                      onUpload={(url) => setForm({ ...form, id_front_url: url })}
                      compact
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">IDENTITY CARD (BACK VIEW)</label>
                    <Uploader
                      value={form.id_back_url}
                      onUpload={(url) => setForm({ ...form, id_back_url: url })}
                      compact
                    />
                  </div>
                </div>

                <button className="w-full rounded-xl bg-mint px-4 py-4 text-sm font-bold text-ink transition hover:scale-[1.01] active:scale-95 disabled:opacity-50 shadow-lg shadow-mint/20" disabled={busy}>
                  {t?.clients?.saveProfile || "Create Profile"}
                </button>
              </form>
            ) : isClient ? (
              <form className="space-y-6" onSubmit={async (e) => { e.preventDefault(); await onUpdate(editId, editForm); }}>
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest ml-1">{t?.clients?.clientId || "Client ID"}</label>
                      <div className="mt-1 w-full rounded-xl border border-white/5 bg-white/5 px-4 py-2.5 text-mint/80 font-mono text-sm">
                        {editForm.client_no || `ID-${editId.substring(0, 8)}`}
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest ml-1">{t?.common?.name || "Full Name"}</label>
                      <input className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder={t?.common?.name || "Name"} value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest ml-1">{t?.common?.phone || "Phone Number"}</label>
                      <input className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder={t?.common?.phone || "Phone"} value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest ml-1">{t?.clients?.physicalAddress || "Physical Address"}</label>
                      <input className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder={t?.common?.address || "Address"} value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">GENDER</label>
                        <select className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}>
                          <option value="">Select Gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">AGE</label>
                        <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="Age" value={editForm.age} onChange={(e) => setEditForm({ ...editForm, age: e.target.value })} />
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">ID TYPE</label>
                        <select className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" value={editForm.id_type} onChange={(e) => setEditForm({ ...editForm, id_type: e.target.value })}>
                          <option value="">Select ID Type</option>
                          <option value="NIDA">NIDA</option>
                          <option value="Voters">Voters Card</option>
                          <option value="Passport">Passport</option>
                          <option value="Driving">Driving License</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">OCCUPATION</label>
                        <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="e.g. Teacher" value={editForm.occupation} onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">REGION / CITY</label>
                      <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="e.g. Dar es Salaam" value={editForm.region} onChange={(e) => setEditForm({ ...editForm, region: e.target.value })} />
                    </div>
                  </div>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">IDENTITY CARD (FRONT VIEW)</label>
                    <Uploader
                      value={editForm.id_front_url}
                      onUpload={(url) => setEditForm({ ...editForm, id_front_url: url })}
                      compact
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">IDENTITY CARD (BACK VIEW)</label>
                    <Uploader
                      value={editForm.id_back_url}
                      onUpload={(url) => setEditForm({ ...editForm, id_back_url: url })}
                      compact
                    />
                  </div>
                </div>

                <button className="w-full rounded-xl bg-mint px-4 py-4 text-sm font-bold text-ink transition hover:scale-[1.01] shadow-lg shadow-mint/20" disabled={busy}>{t?.clients?.updateProfile || "Update Profile"}</button>
              </form>
            ) : (
              /* Staff View: Create Form */
              <form className="space-y-6" onSubmit={async (e) => {
                e.preventDefault();
                await onCreate(form);
                setForm({ full_name: "", phone: "", email: "", gender: "", age: "", id_type: "", occupation: "", region: "", id_front_url: "", id_back_url: "", address: "", client_no: "" });
              }}>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">NAME</label>
                    <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">PHONE</label>
                    <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">EMAIL</label>
                    <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="Email Address" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">GENDER</label>
                    <select className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">AGE</label>
                    <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="Age" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">ID TYPE</label>
                    <select className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" value={form.id_type} onChange={(e) => setForm({ ...form, id_type: e.target.value })}>
                      <option value="">Select ID Type</option>
                      <option value="NIDA">NIDA</option>
                      <option value="Voters">Voters Card</option>
                      <option value="Passport">Passport</option>
                      <option value="Driving">Driving License</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">OCCUPATION</label>
                    <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="e.g. Teacher" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">REGION / CITY</label>
                  <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint" placeholder="e.g. Dar es Salaam" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} />
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">IDENTITY CARD (FRONT VIEW)</label>
                    <Uploader
                      value={form.id_front_url}
                      onUpload={(url) => setForm({ ...form, id_front_url: url })}
                      compact
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">IDENTITY CARD (BACK VIEW)</label>
                    <Uploader
                      value={form.id_back_url}
                      onUpload={(url) => setForm({ ...form, id_back_url: url })}
                      compact
                    />
                  </div>
                </div>

                <button className="w-full rounded-xl bg-mint px-4 py-4 text-sm font-bold text-ink transition hover:scale-[1.01] active:scale-95 disabled:opacity-50 shadow-lg shadow-mint/20" disabled={busy}>
                  {t?.clients?.createProfile || "Create Profile"}
                </button>
              </form>
            )}
          </Surface>

          {isLawyer && clients.length > 0 && (
            <Surface title={t?.clients?.modifyRecord || "Modify Record"}>
              <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); await onUpdate(editId, editForm); }}>
                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest ml-1">{t?.clients?.systemRef || "System Reference (Read Only)"}</label>
                  <input className="mt-1 w-full rounded-xl border border-white/5 bg-white/5 px-4 py-2.5 text-white/30 outline-none cursor-not-allowed" value={editId} readOnly />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest ml-1">{t?.clients?.clientNo || "Client ID (WW-No)"}</label>
                  <input className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder="WW-XXXXX" value={editForm.client_no || ""} onChange={(e) => setEditForm({ ...editForm, client_no: e.target.value })} />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest ml-1">{t?.common?.name || "Full Name"}</label>
                  <input className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder={t?.common?.name || "Name"} value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} />
                </div>
                <button className="w-full rounded-xl border border-mint/30 bg-mint/5 px-4 py-3 text-sm font-bold text-mint transition hover:bg-mint/10" disabled={busy}>{t?.clients?.saveChanges || "Save Changes"}</button>
              </form>
            </Surface>
          )}
        </div>
        )}

        {/* Main Content: Client Directory - Only for Staff (Admin & Lawyers) */}
        {!isClient && (
          <Surface title={t?.clients?.title || "Directory"} aside={<span className="text-xs text-white/40">{t?.clients?.activeRecords?.replace("{n}", filtered.length) || `${filtered.length} Active Records`}</span>}>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row">
              <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder={t?.clients?.searchPlaceholder || "Search by name, ID, or location..."} value={query} onChange={(e) => setQuery(e.target.value)} />
              <select className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint min-w-[160px]" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="newest">{t?.clients?.recentlyAdded || "Recently Added"}</option>
                <option value="name_asc">{t?.clients?.nameAsc || "Name A-Z"}</option>
                <option value="name_desc">{t?.clients?.nameDesc || "Name Z-A"}</option>
              </select>
            </div>

            <div className="grid gap-4">
              {pageItems.map((c) => (
                <div key={c.id} className="group relative rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 transition hover:bg-white/10 border-l-4 border-l-transparent hover:border-l-mint">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-mint/20 to-ocean/20 flex items-center justify-center text-mint font-bold text-xl ring-1 ring-white/10">
                        {c.full_name?.[0]?.toUpperCase() || "C"}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white">{c.full_name}</h3>
                        <p className="text-[10px] text-mint/60 uppercase tracking-widest font-bold">
                          {c.client_no || `ID-${c.id.substring(0, 8)}`}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 md:px-6 border-t border-white/5 pt-4 md:border-t-0 md:pt-0">
                      <div className="space-y-1">
                        <p className="text-[9px] uppercase tracking-widest text-white/30 font-bold">Contact</p>
                        <p className="text-xs text-white/80 truncate">{c.phone || "N/A"}</p>
                        <p className="text-[10px] text-white/40 truncate">{c.email || "N/A"}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] uppercase tracking-widest text-white/30 font-bold">Occupation</p>
                        <p className="text-xs text-white/80 truncate">{c.occupation || "N/A"}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] uppercase tracking-widest text-white/30 font-bold">Location</p>
                        <p className="text-xs text-white/80 truncate">{c.region || c.address || "N/A"}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] uppercase tracking-widest text-white/30 font-bold">ID Type</p>
                        <p className="text-xs text-white/80">{c.id_type || "N/A"}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-white/5 pt-4 md:border-t-0 md:pt-0 justify-end">
                      <button
                        onClick={() => onViewCases && onViewCases(c.id)}
                        className="flex items-center gap-2 rounded-xl bg-mint/10 border border-mint/20 px-4 py-2 text-[10px] font-black text-mint uppercase tracking-widest hover:bg-mint hover:text-ink transition-all shadow-sm"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>
                        {t?.tabs?.cases || "Cases"}
                      </button>
                      <button
                        onClick={() => onViewDocuments && onViewDocuments(c.id)}
                        className="flex items-center gap-2 rounded-xl bg-ocean/10 border border-ocean/20 px-4 py-2 text-[10px] font-black text-ocean-light uppercase tracking-widest hover:bg-ocean hover:text-white transition-all shadow-sm"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        {t?.tabs?.documents || "Docs"}
                      </button>
                      {isLawyer && (
                        <button onClick={() => onDelete(c.id)} className="rounded-xl p-2.5 text-white/20 hover:bg-red-500/10 hover:text-red-500 transition-all border border-transparent hover:border-red-500/20">
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <PaginationBar page={pageSafe} totalPages={totalPages} onPage={setPage} t={t} />
          </Surface>
        )}
      </div>
    </div>
  );
}
