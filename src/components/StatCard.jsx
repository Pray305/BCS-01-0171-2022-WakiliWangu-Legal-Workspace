export default function StatCard({ title, value, hint, accent = "from-mint to-ocean", onClick, progress = 0, t }) {
  return (
    <article
      onClick={onClick}
      className={`group rounded-2xl bg-white/5 p-5 shadow-card ring-1 ring-white/10 transition backdrop-blur-sm ${onClick ? 'cursor-pointer hover:-translate-y-1 hover:bg-white/10 hover:shadow-2xl' : ''}`}
    >
      <div className="flex items-center justify-between">
        <p className="text-[11px] uppercase tracking-[0.2em] text-white/40">{title}</p>
        <span className={`h-2 w-2 rounded-full shadow-[0_0_8px_rgba(0,245,212,0.4)] ${onClick ? 'bg-mint' : 'bg-white/20'}`} />
      </div>
      <p className={`mt-3 bg-gradient-to-r ${accent} bg-clip-text text-3xl font-semibold text-transparent`}>
        {value}
      </p>
      <p className="mt-2 text-sm text-white/50">{hint}</p>
      {onClick && (
        <div className="mt-4 flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-mint opacity-0 transition group-hover:opacity-100">
          {t.common.viewDetails}
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      )}
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full bg-gradient-to-r ${accent} opacity-80 transition-all group-hover:w-full`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </article>
  );
}
