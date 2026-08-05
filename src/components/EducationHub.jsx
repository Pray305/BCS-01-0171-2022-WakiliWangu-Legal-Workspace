import React from "react";
import { translations } from "../lib/translations";

const CONTENT = {
  en: [
    {
      id: "land",
      title: "Land Rights",
      icon: "🏘️",
      topics: [
        { q: "How do I register my land?", a: "Land registration involves applying through the Ministry of Lands. You need a survey map, application forms, and payment of prescribed fees." },
        { q: "What is a 'Right of Occupancy'?", a: "It is a title to use and occupy land for a specific period (usually 33, 66, or 99 years) granted by the government." },
        {
          q: "The Land Act, 1999",
          a: "The primary legislation governing land in Tanzania. It provides for the management and administration of land.",
          links: [{ label: "Read Land Act (PDF)", url: "https://www.wipo.int/edocs/lexdocs/laws/en/tz/tz008en.pdf" }]
        }
      ]
    },
    {
      id: "marriage",
      title: "Marriage & Family",
      icon: "💍",
      topics: [
        { q: "What are the types of marriage in Tanzania?", a: "Civil, Religious, and Customary marriages are recognized. All must be registered with RITA." },
        { q: "Divorce process?", a: "Divorce requires a certificate from a Conciliation Board and then a court petition showing 'irreparable breakdown'." },
        {
          q: "Law of Marriage Act, 1971",
          a: "The main law regulating marriage, divorce, and maintenance in Tanzania.",
          links: [{ label: "Read Marriage Act (PDF)", url: "https://www.wipo.int/edocs/lexdocs/laws/en/tz/tz014en.pdf" }]
        }
      ]
    },
    {
      id: "labor",
      title: "Labor Rights",
      icon: "💼",
      topics: [
        { q: "What is the minimum notice period?", a: "Usually 28 days for an employee employed for more than a month, or as specified in your contract." },
        { q: "Unfair termination?", a: "If terminated without fair reason or procedure, you can file a dispute with CMA." },
        {
          q: "Employment and Labour Relations Act",
          a: "The core law governing labour standards, contracts, and dispute resolutions.",
          links: [{ label: "Read Labour Laws (PDF)", url: "https://www.wipo.int/edocs/lexdocs/laws/en/tz/tz005en.pdf" }]
        }
      ]
    },
    {
      id: "general",
      title: "General Laws",
      icon: "⚖️",
      topics: [
        {
          q: "The Constitution / Katiba (1977)",
          a: "The supreme law of the United Republic of Tanzania. All other laws must comply with it.",
          links: [
            { label: "English Version", url: "https://www.constituteproject.org/constitution/Tanzania_2005.pdf" },
            { label: "Toleo la Kiswahili", url: "https://www.wipo.int/edocs/lexdocs/laws/sw/tz/tz026sw.pdf" }
          ]
        }
      ]
    }
  ],
  sw: [
    {
      id: "land",
      title: "Haki za Ardhi",
      icon: "🏘️",
      topics: [
        { q: "Ninawezaje kusajili ardhi yangu?", a: "Usajili wa ardhi unahusisha kuomba kupitia Wizara ya Ardhi. Unahitaji ramani ya upimaji, fomu za maombi, na malipo ya ada zilizowekwa." },
        { q: "Nini maana ya 'Haki ya Kumiliki' (Right of Occupancy)?", a: "Ni hati ya kutumia na kukaa kwenye ardhi kwa muda maalum (kawaida miaka 33, 66, au 99) iliyotolewa na serikali." },
        {
          q: "Sheria ya Ardhi (1999)",
          a: "Sheria kuu inayosimamia masuala yote ya ardhi Tanzania Bara.",
          links: [{ label: "Soma Kitabu (PDF)", url: "https://www.wipo.int/edocs/lexdocs/laws/en/tz/tz008en.pdf" }]
        }
      ]
    },
    {
      id: "marriage",
      title: "Ndoa na Familia",
      icon: "💍",
      topics: [
        { q: "Kuna aina gani za ndoa Tanzania?", a: "Ndoa za Serikali, Kidini, na Kimila zinatambulika. Zote lazima zisajiliwe na RITA." },
        { q: "Mchakato wa talaka?", a: "Talaka inahitaji cheti kutoka kwa Baraza la Usuluhishi na kisha shauri mahakamani likionyesha 'kuvunjika kwa ndoa kusioweza kurekebishika'." },
        {
          q: "Sheria ya Ndoa (1971)",
          a: "Inasimamia taratibu za ndoa, talaka, na haki za wanandoa nchini Tanzania.",
          links: [{ label: "Soma Kitabu (PDF)", url: "https://www.wipo.int/edocs/lexdocs/laws/en/tz/tz014en.pdf" }]
        }
      ]
    },
    {
      id: "labor",
      title: "Haki za Kazi",
      icon: "💼",
      topics: [
        { q: "Muda wa kutoa taarifa ya kuacha kazi ni upi?", a: "Kawaida ni siku 28 kwa mfanyakazi aliyedumu zaidi ya mwezi mmoja, au kama ilivyoainishwa kwenye mkataba wako." },
        { q: "Kuachishwa kazi isivyo haki?", a: "Ukifukuzwa bila sababu ya msingi au utaratibu, unaweza kufungua shauri CMA (Tume ya Usuluhishi na Uamuzi)." },
        {
          q: "Sheria za Kazi na Ajira",
          a: "Inahusu haki za mfanyakazi, mikataba ya kazi, na migogoro mahali pa kazi.",
          links: [{ label: "Soma Kitabu (PDF)", url: "https://www.wipo.int/edocs/lexdocs/laws/en/tz/tz005en.pdf" }]
        }
      ]
    },
    {
      id: "general",
      title: "Sheria Mama",
      icon: "⚖️",
      topics: [
        {
          q: "Katiba / The Constitution (1977)",
          a: "Sheria mama ya nchi inayoeleza mfumo wa utawala na haki za msingi za raia.",
          links: [
            { label: "Toleo la Kiswahili", url: "https://www.wipo.int/edocs/lexdocs/laws/sw/tz/tz026sw.pdf" },
            { label: "English Version", url: "https://www.constituteproject.org/constitution/Tanzania_2005.pdf" }
          ]
        }
      ]
    }
  ]
};

export default function EducationHub({ lang, t }) {
  const content = CONTENT[lang] || CONTENT.en;
  const [activeTab, setActiveTab] = React.useState(content[0].id);

  return (
    <div className="space-y-10 animate-rise">
      <header className="flex flex-col gap-2">
        <h2 className="text-4xl font-serif text-white font-black tracking-tight">
          {t.tabs.education}
        </h2>
        <p className="text-xs text-mint font-black uppercase tracking-[0.3em] flex items-center gap-3">
          <span className="h-1.5 w-1.5 rounded-full bg-mint animate-pulse" />
          {lang === 'sw' ? 'Elimu ni Nguvu • Knowledge is Power' : 'Knowledge is Power • Elimu ni Nguvu'}
        </p>
      </header>

      <div className="flex gap-3 overflow-x-auto pb-4 custom-scrollbar">
        {content.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveTab(cat.id)}
            className={`flex items-center gap-3 whitespace-nowrap rounded-2xl px-6 py-4 text-xs font-black uppercase tracking-widest transition-all duration-300 ${
              activeTab === cat.id
                ? "bg-mint text-ink shadow-[0_10px_25px_rgba(0,245,212,0.3)] scale-105"
                : "bg-white/5 text-white hover:bg-white/10 hover:border-white/20 border-2 border-transparent"
            }`}
          >
            <span className="text-xl">{cat.icon}</span>
            {cat.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {content.find(c => c.id === activeTab)?.topics.map((topic, i) => (
          <div key={i} className="group rounded-[2.5rem] bg-white/[0.02] p-10 border-2 border-white/5 hover:border-mint/30 transition-all flex flex-col justify-between shadow-2xl relative overflow-hidden">
            <div className="relative z-10">
              <h4 className="flex items-start gap-4 text-xl font-black text-white leading-tight">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-mint text-ink text-[12px] font-black">{i+1}</span>
                {topic.q}
              </h4>
              <p className="mt-6 text-sm leading-relaxed text-white font-bold opacity-80 italic">
                "{topic.a}"
              </p>
            </div>

            <div className="mt-10 flex flex-wrap gap-4 relative z-10">
              {topic.links && topic.links.map((link, idx) => (
                <a
                  key={idx}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 rounded-xl bg-white/5 px-6 py-3 text-[10px] font-black uppercase tracking-widest text-mint hover:bg-mint hover:text-ink transition-all border-2 border-mint/20"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-[3rem] bg-mint/10 p-12 border-2 border-mint/20 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-mint/5 animate-pulse" />
        <div className="relative z-10">
          <h4 className="text-2xl font-black text-mint uppercase tracking-tight">
            {lang === 'sw' ? 'Unahitaji ushauri maalum zaidi?' : 'Need more specific advice?'}
          </h4>
          <p className="mt-2 text-sm text-mint font-bold uppercase tracking-widest opacity-80">
            {lang === 'sw' ? 'Wataalamu wetu wa sheria wako tayari kuchambua hali yako ya kipekee.' : 'Our legal experts are ready to decode your unique situation.'}
          </p>
        </div>
        <button className="relative z-10 whitespace-nowrap rounded-2xl bg-mint px-10 py-5 text-xs font-black uppercase tracking-[0.2em] text-ink hover:scale-105 active:scale-95 transition-all shadow-[0_15px_30px_rgba(0,245,212,0.3)]">
          {t.lawyers.requestConsultation}
        </button>
      </div>
    </div>
  );
}
