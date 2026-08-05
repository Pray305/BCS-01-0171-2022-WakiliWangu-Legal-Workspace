import { useState } from "react";

const offices = [
  {
    city: "Arusha",
    address: "Arusha Mjini",
    phone: "+255 683 328 919",
    hours: "Mon-Fri, 08:00-18:00"
  },
  {
    city: "Arusha",
    address: "Arusha Mjini, Clock Tower",
    phone: "+255 683 328 919",
    hours: "Mon-Fri, 08:00-17:00"
  }
];

const channels = [
  {
    title: "General Support",
    value: "myombopraygod2001@gmail.com",
    note: "Platform and account guidance"
  },
  {
    title: "Sales & Onboarding",
    value: "myombopraygod2001@gmail.com",
    note: "Pricing, demos, setup flow"
  },
  {
    title: "Emergency Legal Ops",
    value: "+255 683 328 919",
    note: "Priority response window"
  }
];

const stats = [
  {
    title: "Response",
    value: "< 2 Hours",
    note: "Average first reply for support tickets."
  },
  {
    title: "Onboarding",
    value: "3-5 Days",
    note: "Typical setup timeline for firms."
  },
  {
    title: "Uptime",
    value: "99.9%",
    note: "Stable service delivery for legal teams."
  }
];

export default function ContactUs({ onHome, onEnter, onRegister }) {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sent, setSent] = useState(false);

  return (
    <main className="relative min-h-screen overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_0%,rgba(0,245,212,0.12),transparent_32%),radial-gradient(circle_at_90%_14%,rgba(0,168,150,0.15),transparent_36%)]" />

      <header className="relative mx-auto flex w-full max-w-[1650px] items-center justify-between px-6 py-7 sm:px-10">
        <div>
          <p className="font-serif text-3xl leading-none text-white">WakiliWangu</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.28em] text-mint">Contact Center</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onHome} className="rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10">
            Back Home
          </button>
          <button onClick={onEnter} className="rounded-xl bg-mint px-5 py-2 text-sm font-semibold text-ink transition hover:scale-105">
            Enter Console
          </button>
        </div>
      </header>

      <section className="relative mx-auto grid w-full max-w-[1650px] gap-6 px-6 pb-8 pt-2 sm:px-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="animate-rise rounded-3xl bg-gradient-to-br from-ink via-ocean to-mint p-8 text-white shadow-card ring-1 ring-white/10 sm:p-10">
          <p className="text-[11px] uppercase tracking-[0.2em] text-mint">Reach our team</p>
          <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">Contact WakiliWangu</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-white/80 sm:text-base">
            For onboarding, pricing, technical support, or workflow consultation, contact our operations desk and we will route your request to the right team.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button onClick={onRegister} className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-white/90">
              Register Account
            </button>
            <button onClick={onEnter} className="rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
              Open Platform
            </button>
          </div>
        </div>

        <div className="animate-rise rounded-3xl bg-white/5 p-6 shadow-card ring-1 ring-white/10 backdrop-blur-sm sm:p-8" style={{ animationDelay: "120ms" }}>
          <p className="text-xs uppercase tracking-[0.16em] text-white/40">Direct Channels</p>
          <div className="mt-4 space-y-3">
            {channels.map((item) => (
              <article key={item.title} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-[11px] uppercase tracking-[0.16em] text-mint">{item.title}</p>
                <p className="mt-1 text-base font-semibold text-white">{item.value}</p>
                <p className="mt-1 text-sm text-white/50">{item.note}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="relative mx-auto w-full max-w-[1650px] px-6 pb-16 sm:px-10">
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          {stats.map((item) => (
            <article key={item.title} className="rounded-2xl bg-white/5 p-4 shadow-card ring-1 ring-white/10">
              <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">{item.title}</p>
              <p className="mt-2 text-2xl font-semibold text-mint">{item.value}</p>
              <p className="mt-1 text-sm text-white/50">{item.note}</p>
            </article>
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {offices.map((office, i) => (
            <article key={office.city} className="animate-rise rounded-2xl bg-white/5 p-6 shadow-card ring-1 ring-white/10" style={{ animationDelay: `${140 + i * 80}ms` }}>
              <p className="text-[11px] uppercase tracking-[0.16em] text-mint">{office.city} Office</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">{office.address}</h2>
              <p className="mt-3 text-sm text-white/60">Phone: {office.phone}</p>
              <p className="mt-1 text-sm text-white/60">Hours: {office.hours}</p>
            </article>
          ))}
        </div>

        <section className="mt-5 rounded-3xl bg-white/5 p-6 shadow-card ring-1 ring-white/10 sm:p-8">
          <div className="mb-5">
            <p className="text-xs uppercase tracking-[0.16em] text-mint">Send an inquiry</p>
            <h2 className="mt-1 font-serif text-3xl text-white">Tell us what you need</h2>
          </div>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
              setForm({ name: "", email: "", subject: "", message: "" });
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white focus:ring-1 focus:ring-mint outline-none"
                placeholder="Your name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <input
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white focus:ring-1 focus:ring-mint outline-none"
                type="email"
                placeholder="Email address"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white focus:ring-1 focus:ring-mint outline-none"
              placeholder="Subject"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
            />
            <textarea
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white focus:ring-1 focus:ring-mint outline-none"
              placeholder="How can we help?"
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              required
            />
            <div className="flex flex-wrap items-center gap-3">
              <button className="rounded-xl bg-mint px-6 py-3 text-sm font-semibold text-ink transition hover:scale-105">
                Submit Request
              </button>
              {sent ? <p className="text-sm text-mint">Message queued. Our team will contact you shortly.</p> : null}
            </div>
          </form>
        </section>
      </section>
    </main>
  );
}
