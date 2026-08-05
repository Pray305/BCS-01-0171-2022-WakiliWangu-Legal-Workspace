import { useState, useEffect } from "react";
import QRCode from "qrcode";

export default function LandingPage({ onEnter, onRegister, onContact, theme, setTheme, lang, setLang, t }) {
  const isDark = theme === "dark";
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    QRCode.toDataURL(window.location.href, {
      margin: 2,
      scale: 8,
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    }).then(setQrUrl).catch(console.error);
  }, []);

  return (
    <main className={`relative min-h-screen transition-colors duration-500 ${isDark ? 'bg-[#060606] text-white' : 'bg-slate-50 text-slate-900'}`}>
      {/* Floating Settings */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
        <button
          onClick={() => setTheme(isDark ? "light" : "dark")}
          className={`h-12 w-12 rounded-full shadow-2xl flex items-center justify-center transition hover:scale-110 active:scale-95 ${isDark ? 'bg-white text-ink' : 'bg-ink text-white'}`}
          title="Toggle Theme"
        >
          {isDark ? (
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
          ) : (
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
          )}
        </button>
        <button
          onClick={() => setLang(lang === "en" ? "sw" : "en")}
          className="h-12 w-12 rounded-full bg-mint text-ink shadow-2xl font-black text-xs flex items-center justify-center transition hover:scale-110 active:scale-95"
          title="Change Language"
        >
          {lang === "en" ? "SW" : "EN"}
        </button>
      </div>

      {/* Background Ambience */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className={`absolute -left-20 top-0 h-[500px] w-[500px] rounded-full blur-[120px] ${isDark ? 'bg-mint/5' : 'bg-mint/10'}`} />
        <div className={`absolute -right-20 bottom-0 h-[500px] w-[500px] rounded-full blur-[120px] ${isDark ? 'bg-ocean/5' : 'bg-ocean/10'}`} />
      </div>

      {/* Navigation */}
      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint shadow-[0_0_20px_rgba(0,245,212,0.3)]">
            <svg className="h-6 w-6 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
            </svg>
          </div>
          <div>
            <p className="font-serif text-xl font-bold tracking-tight">WakiliWangu</p>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-mint">Legal Infrastructure</p>
          </div>
        </div>

        <nav className="hidden items-center gap-8 lg:flex">
          <a href="#how" className={`text-sm font-semibold transition ${isDark ? 'text-white/50 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>{t.nav.how}</a>
          <a href="#security" className={`text-sm font-semibold transition ${isDark ? 'text-white/50 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>{t.nav.security}</a>
          <button onClick={onContact} className={`text-sm font-semibold transition ${isDark ? 'text-white/50 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>{t.nav.support}</button>
        </nav>

        <div className="flex items-center gap-4">
          <button onClick={onEnter} className={`text-sm font-bold transition ${isDark ? 'text-white/70 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}>{t.nav.login}</button>
          <button
            onClick={onRegister}
            className={`rounded-xl px-6 py-2.5 text-sm font-bold transition hover:scale-105 active:scale-95 shadow-xl ${isDark ? 'bg-white text-ink hover:bg-mint shadow-white/5' : 'bg-ink text-white hover:bg-mint hover:text-ink shadow-ink/10'}`}
          >
            {t.nav.open}
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative w-full pt-20 pb-28 text-center lg:pt-32 overflow-hidden">
        {/* Background Image for Hero */}
        <div className="absolute inset-0 pointer-events-none">
          <img
            src="/background/hammer.jpg"
            className={`w-full h-full object-cover transition-opacity duration-1000 ${isDark ? 'opacity-40 grayscale-[0.5]' : 'opacity-20'}`}
            alt="Court hammer and scales"
          />
          {/* Overlay to ensure text contrast */}
          <div className={`absolute inset-0 bg-gradient-to-b ${isDark ? 'from-[#060606]/80 via-[#060606]/40 to-[#060606]' : 'from-white/60 via-white/40 to-slate-50'}`} />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-6 animate-rise space-y-10">
          <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-mint/20 bg-mint/5 px-4 py-1.5">
            <span className="h-2 w-2 rounded-full bg-mint animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-[0.15em] text-mint">{t.hero.tag}</span>
          </div>

          <h1 className="mx-auto max-w-4xl font-serif text-5xl font-medium leading-[1.05] sm:text-7xl xl:text-8xl">
            {t.hero.title1} <span className={isDark ? 'text-white/40' : 'text-slate-300'}>{t.hero.title2}</span>
          </h1>

          <p className={`mx-auto max-w-2xl text-lg leading-relaxed sm:text-xl ${isDark ? 'text-white/50' : 'text-slate-500'}`}>
            {t.hero.desc}
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <button
              onClick={onRegister}
              className="group relative w-full overflow-hidden rounded-2xl bg-mint px-8 py-5 text-sm font-black text-ink transition hover:scale-[1.02] sm:w-auto"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full transition-transform group-hover:translate-y-0" />
              <span className="relative">{t.hero.cta1}</span>
            </button>
            <button
              onClick={onContact}
              className={`w-full rounded-2xl px-8 py-5 text-sm font-bold ring-1 transition sm:w-auto ${isDark ? 'bg-white/5 text-white ring-white/10 hover:bg-white/10' : 'bg-slate-200 text-slate-700 ring-slate-300 hover:bg-slate-300'}`}
            >
              {t.hero.cta2}
            </button>
          </div>

          {/* Product Preview Mockup */}
          <div className={`relative mt-20 mx-auto max-w-5xl rounded-3xl border p-2 shadow-2xl overflow-hidden group ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-white'}`}>
            <div className={`absolute inset-0 z-10 ${isDark ? 'bg-gradient-to-t from-[#060606] via-transparent to-transparent' : 'bg-gradient-to-t from-slate-50 via-transparent to-transparent'}`} />
            <div className={`rounded-2xl overflow-hidden aspect-video relative ${isDark ? 'bg-zinc-900' : 'bg-slate-100'}`}>
               <div className={`absolute top-0 left-0 w-48 h-full border-r p-4 space-y-4 ${isDark ? 'border-white/5' : 'border-slate-200'}`}>
                  <div className={`h-4 w-32 rounded ${isDark ? 'bg-white/10' : 'bg-slate-300'}`} />
                  <div className={`h-4 w-24 rounded ${isDark ? 'bg-white/5' : 'bg-slate-200'}`} />
                  <div className={`h-4 w-28 rounded ${isDark ? 'bg-white/5' : 'bg-slate-200'}`} />
               </div>
               <div className="absolute top-0 right-0 left-48 h-full p-8">
                  <div className="flex justify-between items-center mb-10">
                    <div className={`h-8 w-48 rounded-lg ${isDark ? 'bg-white/10' : 'bg-slate-300'}`} />
                    <div className="h-8 w-24 bg-mint/20 rounded-lg border border-mint/30" />
                  </div>
                  <div className="grid grid-cols-3 gap-6 mb-10">
                    <div className={`h-24 rounded-2xl border ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-slate-200'}`} />
                    <div className={`h-24 rounded-2xl border ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-slate-200'}`} />
                    <div className={`h-24 rounded-2xl border ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-slate-200'}`} />
                  </div>
                  <div className={`h-64 rounded-3xl border relative overflow-hidden ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-slate-200'}`}>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-32 w-32 rounded-full border-4 border-dashed border-mint/20 flex items-center justify-center opacity-40">
                       <span className="text-[10px] font-black text-mint uppercase rotate-12">Digital Stamp</span>
                    </div>
                  </div>
               </div>
            </div>
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20">
               <div className={`rounded-full backdrop-blur-md px-6 py-2.5 border text-xs font-bold flex items-center gap-3 ${isDark ? 'bg-ink/80 border-white/10 text-white/80' : 'bg-white/80 border-slate-200 text-slate-700'}`}>
                 <span className="h-2 w-2 rounded-full bg-mint" />
                 {t.hero.preview}
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Security Badge Section */}
      <section className={`border-y py-12 ${isDark ? 'border-white/5 bg-white/[0.01]' : 'border-slate-200 bg-white'}`}>
        <div className={`mx-auto max-w-7xl px-6 flex flex-wrap justify-center gap-10 md:gap-20 opacity-40 grayscale hover:grayscale-0 transition duration-500 ${!isDark && 'opacity-60'}`}>
           <div className="flex items-center gap-2">
             <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
             <span className="text-sm font-bold uppercase tracking-widest">{t.trust.enc}</span>
           </div>
           <div className="flex items-center gap-2">
             <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
             <span className="text-sm font-bold uppercase tracking-widest">{t.trust.seals}</span>
           </div>
           <div className="flex items-center gap-2">
             <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
             <span className="text-sm font-bold uppercase tracking-widest">{t.trust.audit}</span>
           </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how" className="mx-auto max-w-7xl px-6 py-24 sm:py-32">
        <div className="text-center mb-16">
          <h2 className="font-serif text-4xl sm:text-5xl">{t.how.title}</h2>
          <p className={isDark ? 'text-white/40' : 'text-slate-400'}>{t.how.subtitle}</p>
        </div>
        <div className="grid gap-12 sm:grid-cols-5">
           {t.how.steps.map((step, i) => (
             <div key={i} className="relative text-center group">
                <div className={`mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl font-serif text-2xl font-bold ring-1 transition group-hover:bg-mint group-hover:text-ink ${isDark ? 'bg-white/5 text-mint ring-white/10' : 'bg-slate-200 text-slate-700 ring-slate-300'}`}>
                  {i + 1}
                </div>
                <h3 className="text-lg font-bold">{step.name}</h3>
                <p className={`mt-2 text-xs leading-relaxed ${isDark ? 'text-white/30' : 'text-slate-500'}`}>{step.desc}</p>
                {i < t.how.steps.length - 1 && (
                  <div className={`absolute top-7 left-[calc(50%+2rem)] hidden h-px w-[calc(100%-4rem)] sm:block ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />
                )}
             </div>
           ))}
        </div>
      </section>

      {/* Unique Feature: Digital Stamping */}
      <section className={`mx-auto max-w-7xl px-6 py-24 sm:py-32 rounded-[4rem] border mb-24 overflow-hidden relative ${isDark ? 'bg-mint/5 border-mint/10' : 'bg-mint/10 border-mint/20'}`}>
        <div className="absolute -right-20 top-1/2 -translate-y-1/2 opacity-10">
           <svg className="h-96 w-96 text-mint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
           </svg>
        </div>
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center relative z-10">
          <div className="space-y-6">
            <p className="text-xs font-black uppercase tracking-widest text-mint">{t.stamp.tag}</p>
            <h2 className="font-serif text-4xl sm:text-6xl">{t.stamp.title}</h2>
            <p className={`text-lg leading-relaxed ${isDark ? 'text-white/60' : 'text-slate-600'}`}>
              {t.stamp.desc}
            </p>
            <ul className="space-y-4">
              {t.stamp.features.map(item => (
                <li key={item} className="flex items-center gap-3 text-sm font-bold">
                  <svg className="h-5 w-5 text-mint" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className={`rounded-3xl border p-10 shadow-3xl text-center ${isDark ? 'border-white/10 bg-[#0A0A0A]' : 'border-slate-200 bg-white'}`}>
             <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-mint/10 text-mint">
                <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 17h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
             </div>
             <p className={`text-xs font-bold uppercase tracking-[0.3em] mb-2 ${isDark ? 'text-white/30' : 'text-slate-400'}`}>{t.stamp.verify}</p>
             <div className={`mx-auto w-48 h-48 rounded-2xl p-3 shadow-lg flex items-center justify-center ${isDark ? 'bg-white' : 'bg-slate-50 border border-slate-200'}`}>
                {qrUrl ? (
                  <img src={qrUrl} alt="App QR Code" className="w-full h-full object-contain" />
                ) : (
                  <div className="w-full h-full bg-slate-200 animate-pulse rounded flex items-center justify-center text-[10px] text-slate-400 font-bold uppercase">Generating...</div>
                )}
             </div>
             <p className="mt-6 text-sm font-bold text-mint uppercase tracking-widest">Serial: WW-XXXX-XXXX</p>
          </div>
        </div>
      </section>

      {/* FAQ & Contact */}
      <section className="mx-auto max-w-7xl px-6 py-24 sm:py-32">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr]">
           <div className="space-y-8">
              <h2 className="font-serif text-4xl sm:text-5xl">{t.faq.title}</h2>
              <div className="space-y-4">
                 {t.faq.items.map((item, i) => (
                   <div key={i} className={`group rounded-2xl p-6 ring-1 transition ${isDark ? 'bg-white/5 ring-white/5 hover:bg-white/10' : 'bg-white ring-slate-200 hover:shadow-lg'}`}>
                      <p className="text-sm font-bold">{item.q}</p>
                      <p className={`mt-2 text-sm ${isDark ? 'text-white/40' : 'text-slate-500'}`}>{item.a}</p>
                   </div>
                 ))}
              </div>
           </div>

           <div className={`rounded-[3rem] p-10 ring-1 relative overflow-hidden ${isDark ? 'bg-white/[0.03] ring-white/10' : 'bg-white ring-slate-200 shadow-xl'}`}>
              <div className="absolute top-0 right-0 h-40 w-40 bg-mint/5 blur-[60px]" />
              <div className="relative z-10">
                <h2 className="font-serif text-4xl mb-6">{t.contact.title}</h2>
                <div className="grid gap-8 sm:grid-cols-2">
                   <div className="space-y-6">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black uppercase text-mint tracking-widest">{t.contact.email}</p>
                        <p className="text-lg font-bold">myombopraygod2001@gmail.com</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black uppercase text-mint tracking-widest">{t.contact.hours}</p>
                        <p className="text-lg font-bold">Mon — Fri, 8AM - 5PM</p>
                      </div>
                      <div className="space-y-4 pt-4">
                         <a
                            href="https://wa.me/255683328919"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-3 rounded-xl bg-[#25D366] px-6 py-3 text-sm font-bold text-white transition hover:scale-105"
                         >
                            <svg className="h-5 w-5 fill-white" viewBox="0 0 448 512"><path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.7 18.2 69.5 27.9 106.2 27.9h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-5.5-2.8-23.2-8.5-44.2-27.1-16.4-14.6-27.4-32.7-30.6-38.2-3.2-5.6-.3-8.6 2.5-11.3 2.5-2.5 5.5-6.5 8.3-9.7 2.8-3.3 3.7-5.6 5.5-9.3 1.8-3.7.9-7-0.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-0.2-6.9-0.2-10.6-0.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 13.2 5.7 23.5 9.2 31.6 11.8 13.3 4.2 25.4 3.6 35 2.2 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></svg>
                            {t.contact.whatsapp}
                         </a>
                      </div>
                   </div>
                   <div className="space-y-4">
                      <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/[0.05] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                         <p className="text-sm font-bold mb-4">{t.contact.consult}</p>
                         <input className={`w-full mb-3 rounded-xl px-4 py-3 text-sm outline-none transition focus:ring-1 focus:ring-mint ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-slate-200'}`} placeholder="Your Work Email" />
                         <button onClick={() => alert(t.notices.consultationSent)} className="w-full rounded-xl bg-mint px-4 py-3 text-sm font-black text-ink">{t.contact.request}</button>
                      </div>
                   </div>
                </div>
              </div>
           </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={`border-t py-20 ${isDark ? 'border-white/5 bg-[#030303]' : 'border-slate-200 bg-white'}`}>
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-12 sm:grid-cols-4">
             <div className="col-span-1 sm:col-span-2">
                <div className="flex items-center gap-2 mb-4">
                   <div className="h-6 w-6 rounded bg-mint" />
                   <p className="font-serif text-xl font-bold">WakiliWangu</p>
                </div>
                <p className={`max-w-xs text-sm leading-relaxed ${isDark ? 'text-white/30' : 'text-slate-400'}`}>
                   Providing professional legal infrastructure for modern firms in Tanzania.
                   Secure, automated, and legally compliant.
                </p>
             </div>
             <div>
                <p className={`text-xs font-black uppercase tracking-widest mb-6 ${isDark ? 'text-white/50' : 'text-slate-400'}`}>Platform</p>
                <ul className={`space-y-4 text-sm font-bold ${isDark ? 'text-white/30' : 'text-slate-400'}`}>
                   <li><button onClick={onRegister} className="hover:text-mint transition">Case Management</button></li>
                   <li><button onClick={onRegister} className="hover:text-mint transition">Digital Stamping</button></li>
                   <li><button onClick={onRegister} className="hover:text-mint transition">Payment Bill</button></li>
                   <li><button onClick={onContact} className="hover:text-mint transition">Public Verify</button></li>
                </ul>
             </div>
             <div>
                <p className={`text-xs font-black uppercase tracking-widest mb-6 ${isDark ? 'text-white/50' : 'text-slate-400'}`}>Legal</p>
                <ul className={`space-y-4 text-sm font-bold ${isDark ? 'text-white/30' : 'text-slate-400'}`}>
                   <li><a href="#" className="hover:text-mint transition">Privacy Policy</a></li>
                   <li><a href="#" className="hover:text-mint transition">Terms of Service</a></li>
                   <li><a href="#" className="hover:text-mint transition">GDPR Compliance</a></li>
                   <li><a href="#" className="hover:text-mint transition">Audit Security</a></li>
                </ul>
             </div>
          </div>
          <div className={`mt-20 flex flex-col items-center justify-between gap-6 border-t pt-8 sm:flex-row ${isDark ? 'border-white/5' : 'border-slate-200'}`}>
            <p className="text-xs text-white/20">© 2026 WakiliWangu Legal Operations Engine. Built in Tanzania.</p>
            <div className="flex gap-6">
               {['Twitter', 'LinkedIn', 'Instagram'].map(social => (
                 <a key={social} href="#" className="text-xs font-bold text-white/20 hover:text-white transition">{social}</a>
               ))}
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
