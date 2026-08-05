import React, { useState, useMemo, useEffect } from "react";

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
    <span>{t.common.pageOf.replace('{page}', page).replace('{total}', totalPages)}</span>
    <div className="flex gap-2">
      <button className="rounded-lg border border-white/10 px-3 py-1.5 transition hover:bg-white/5 disabled:opacity-30" disabled={page <= 1} onClick={() => onPage(page - 1)}>{t.common.back}</button>
      <button className="rounded-lg border border-white/10 px-3 py-1.5 transition hover:bg-white/5 disabled:opacity-30" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>{t.common.next}</button>
    </div>
  </div>
);

export default function ServicesDashboard({ user, services = [], busy, onCreate, onUpdate, onDelete, lang, t }) {
  const isStaff = user?.role === "ADMIN" || user?.role === "LAWYER";
  const [form, setForm] = useState({ name: "", price: "", is_active: true });
  const [editId, setEditId] = useState("");
  const [editForm, setEditForm] = useState({ name: "", price: "", is_active: true });
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filtered = useMemo(() => {
    const q = (query || "").trim().toLowerCase();
    const data = Array.isArray(services) ? services : [];
    const base = q ? data.filter((s) => s && `${s.id} ${s.name || ""} ${s.price || ""} ${s.is_active ? "active" : "inactive"}`.toLowerCase().includes(q)) : data;
    const sorted = [...base].filter(Boolean);
    if (sortBy === "name_asc") sorted.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    if (sortBy === "name_desc") sorted.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
    if (sortBy === "price_low") sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    if (sortBy === "price_high") sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    if (sortBy === "newest") sorted.sort((a, b) => (b.id || 0) - (a.id || 0));
    return sorted;
  }, [services, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageSafe = Math.min(page, totalPages);
  const pageItems = filtered.slice((pageSafe - 1) * pageSize, pageSafe * pageSize);

  useEffect(() => setPage(1), [query, sortBy, Array.isArray(services) ? services.length : 0]);

  return (
    <div className="space-y-6 animate-rise">
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="space-y-6">
          <Surface title={t.services.newService} aside={<span className="text-[10px] text-mint uppercase tracking-widest">{t.services.catalog}</span>}>
            <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); await onCreate({ ...form, price: Number(form.price || 0) }); setForm({ name: "", price: "", is_active: true }); }}>
              <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder={t.services.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder={t.services.price} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
              <label className="flex items-center gap-2 text-sm text-white/60">
                <input type="checkbox" className="accent-mint" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                {t.services.status}
              </label>
              <button className="w-full rounded-xl bg-mint px-4 py-3 text-sm font-bold text-ink transition hover:scale-[1.02] disabled:opacity-50" disabled={busy || !isStaff}>{t.services.create}</button>
            </form>
          </Surface>

          <Surface title={t.services.quickUpdate}>
            <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); await onUpdate(editId, { ...editForm, price: editForm.price === "" ? undefined : Number(editForm.price) }); }}>
              <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder={t.services.serviceId} value={editId} onChange={(e) => setEditId(e.target.value)} required />
              <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder={t.services.newName} value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              <button className="w-full rounded-xl border border-mint/30 bg-mint/5 px-4 py-3 text-sm font-bold text-mint transition hover:bg-mint/10" disabled={busy || !isStaff}>{t.common.update}</button>
            </form>
          </Surface>
        </div>

        <Surface title={t.services.title} aside={<span className="text-xs text-white/40">{filtered.length} {t.services.objects}</span>}>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row">
            <input className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" placeholder={t.services.filter} value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint min-w-[160px]" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="newest">{t.common.newest}</option>
              <option value="name_asc">{t.common.name} A-Z</option>
              <option value="price_low">{t.services.priceLow}</option>
              <option value="price_high">{t.services.priceHigh}</option>
            </select>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pageItems.map((s) => (
              <div key={s.id} className="group relative rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 transition hover:bg-white/10">
                <div className="flex justify-between items-start">
                  <div className={`h-2 w-2 rounded-full ${s.is_active ? 'bg-mint shadow-[0_0_8px_rgba(0,245,212,0.5)]' : 'bg-white/20'}`}></div>
                  <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">#{s.id}</span>
                </div>
                <h3 className="mt-3 font-semibold text-white group-hover:text-mint transition">{s.name}</h3>
                <p className="mt-1 text-2xl font-serif text-white">{Number(s.price).toLocaleString()} <span className="text-xs font-sans text-white/40 uppercase">{t.common.currency}</span></p>
                <div className="mt-6 flex justify-end">
                  <button onClick={() => onDelete(s.id)} className="text-[10px] font-bold text-red-500/40 hover:text-red-500 uppercase tracking-widest transition" disabled={!isStaff}>{t.common.delete}</button>
                </div>
              </div>
            ))}
          </div>
          <PaginationBar page={pageSafe} totalPages={totalPages} onPage={setPage} t={t} />
        </Surface>
      </div>
    </div>
  );
}
