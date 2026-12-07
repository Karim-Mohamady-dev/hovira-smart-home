import { useEffect, useState } from 'react'
import { dicts, getList, getText, loadLang, saveLang, type Lang } from './i18n'
import { CookieBar, Faq, FinalCta, Header, LegalDialog, LeadForm, Pricing, SiteFooter, useLead } from './Shared'

type Panel = { name: string; meta: string; value: string }
type Item = { title: string; text: string }
type Stat = { value: string; label: string }
type Quote = { quote: string; name: string; role: string; avatar: string }

const KEY = 'hovira-lang'
const COOKIE = 'hovira-cookie'

export default function App() {
  const [lang, setLang] = useState<Lang>(() => loadLang(KEY))
  const dict = dicts[lang]
  const t = (k: string) => getText(dict, k)
  const list = <T,>(k: string) => getList<T>(dict, k)
  const lead = useLead(t)
  const [legal, setLegal] = useState<'' | 'privacy' | 'terms'>('')
  const [cookieOpen, setCookieOpen] = useState(() => { try { return !localStorage.getItem(COOKIE) } catch { return true } })
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    saveLang(KEY, lang)
  }, [lang])
  function closeCookie(c: string) { try { localStorage.setItem(COOKIE, c) } catch { /* ignore */ } setCookieOpen(false) }

  const panel = list<Panel>('panel.items')
  const stats = list<Stat>('stats.items')
  const problems = list<Item>('problem.items')
  const features = list<Item>('features.items')
  const steps = list<Item>('steps.items')
  const quotes = list<Quote>('social.items')
  const nav = [
    { href: '#panel', label: t('nav.product') },
    { href: '#features', label: t('nav.features') },
    { href: '#how', label: t('nav.how') },
    { href: '#pricing', label: t('nav.pricing') },
    { href: '#faq', label: t('nav.faq') },
  ]

  return (
    <div id="top" className="min-h-screen bg-paper text-ink">
      <Header t={t} list={list} lang={lang} setLang={setLang} brand="Hovira" nav={nav} />
      <main>
        <section className="relative isolate overflow-hidden">
          <img src="/photos/hero.jpg" alt={t('hero.photoAlt')} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--color-ink)_78%,transparent)]" />
          <div className="relative mx-auto max-w-6xl px-5 pb-40 pt-16 text-[var(--color-paper)] sm:pt-20 lg:pb-48">
            <p className="mono text-[var(--color-paper)]/80">{t('hero.eyebrow')}</p>
            <h1 className="mt-4 max-w-3xl text-4xl leading-[1.03] sm:text-5xl lg:text-6xl">{t('hero.title')}</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--color-paper)]/85 sm:text-lg">{t('hero.subtitle')}</p>
            <p className="mono mt-6 text-[var(--color-paper)]/75">{t('hero.proof')}</p>
          </div>
        </section>

        <div id="panel" className="mx-auto -mt-28 max-w-6xl px-5 sm:-mt-32">
          <div className="grid gap-6 rounded-[var(--radius)] border border-line bg-panel p-5 lg:grid-cols-[0.85fr_1.15fr] lg:p-7">
            <div className="flex flex-col justify-center">
              <h2 className="text-xl">{t('hero.caption')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t('hero.trust')}</p>
              <div className="mt-7 max-w-md"><LeadForm t={t} list={list} email={lead.email} setEmail={lead.setEmail} error={lead.error} sent={lead.sent} submit={lead.submit} id="email-hero" label={t('form.button')} /></div>
            </div>
            <div className="rounded-[var(--radius)] border border-line bg-paper p-4">
              <div className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
                <p className="mono text-accent">{t('panel.label')}</p>
                <p className="mono text-muted">{t('misc.demo')}</p>
              </div>
              <ul className="divide-y divide-line">
                {panel.map((p) => (
                  <li key={p.name} className="py-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-sm font-semibold">{p.name}</h3>
                      <span className="mono shrink-0 text-accent">{p.value}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{p.meta}</p>
                  </li>
                ))}
              </ul>
              <p className="mono mt-3 text-muted">{t('panel.note')}</p>
            </div>
          </div>
        </div>
        <section className="border-y border-line bg-panel py-10">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-5 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label}>
                <p className="font-display text-3xl text-accent">{s.value}</p>
                <p className="mt-1 text-xs leading-snug text-muted">{s.label}</p>
              </div>
            ))}
          </div>
          <p className="mono mx-auto max-w-6xl px-5 pt-5 text-muted">{t('stats.note')}</p>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div>
              <p className="mono text-accent">{t('problem.eyebrow')}</p>
              <h2 className="mt-3 text-3xl sm:text-4xl">{t('problem.title')}</h2>
              <p className="mt-4 text-sm leading-relaxed text-muted">{t('problem.text')}</p>
            </div>
            <ul className="space-y-3">
              {problems.map((p) => (
                <li key={p.title} className="rounded-[var(--radius)] border border-line bg-panel p-5">
                  <h3 className="text-base font-semibold">{p.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="features" className="border-y border-line bg-panel py-16">
          <div className="mx-auto max-w-6xl px-5">
            <p className="mono text-accent">{t('features.eyebrow')}</p>
            <h2 className="mt-3 max-w-xl text-3xl sm:text-4xl">{t('features.title')}</h2>
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <article key={f.title} className="rounded-[var(--radius)] border border-line bg-paper p-5">
                  <h3 className="text-base font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{f.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-5 py-16">
          <p className="mono text-accent">{t('steps.eyebrow')}</p>
          <h2 className="mt-3 max-w-xl text-3xl sm:text-4xl">{t('steps.title')}</h2>
          <ol className="mt-9 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="border-t border-line pt-4">
                <span className="mono text-accent">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-2 text-base font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-y border-line bg-panel py-16">
          <div className="mx-auto max-w-6xl px-5">
            <p className="mono text-accent">{t('social.eyebrow')}</p>
            <h2 className="mt-3 max-w-xl text-3xl sm:text-4xl">{t('social.title')}</h2>
            <div className="mt-9 grid gap-4 md:grid-cols-3">
              {quotes.map((q) => (
                <figure key={q.name} className="rounded-[var(--radius)] border border-line bg-paper p-5">
                  <blockquote className="text-sm leading-relaxed">“{q.quote}”</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3">
                    <img src={`/photos/${q.avatar}`} alt="" className="size-9 rounded-full object-cover" loading="lazy" />
                    <div>
                      <p className="text-sm font-semibold">{q.name}</p>
                      <p className="mono text-muted">{q.role}</p>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
        <Pricing t={t} list={list} />
        <Faq t={t} list={list} />
        <FinalCta t={t} list={list} lead={lead} photo="cta.jpg" />
      </main>
      <SiteFooter t={t} list={list} brand="Hovira" onLegal={setLegal} />
      <LegalDialog t={t} list={list} legal={legal} onClose={() => setLegal('')} />
      {cookieOpen && <CookieBar t={t} list={list} onClose={closeCookie} />}
    </div>
  )
}
