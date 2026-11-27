import { useEffect, useMemo, useState } from 'react'
import {
  Armchair,
  Bed,
  Bathtub,
  CloudSun,
  CookingPot,
  Drop,
  Fan,
  House,
  Lightbulb,
  Lock,
  LockOpen,
  MagnifyingGlass,
  Plug,
  Snowflake,
  Sun,
  Television,
  Thermometer,
  VideoCamera,
  Wind,
} from '@phosphor-icons/react'
import { detectLang, useDict, type Lang } from './i18n.ts'

/* ------------------------------------------------------------------ types */

type RoomId = 'living' | 'kitchen' | 'bedroom' | 'bathroom'
type DeviceKind = 'lights' | 'dishwasher' | 'fridge' | 'tv' | 'ac' | 'washer' | 'thermostat'

interface Device {
  id: string
  kind: DeviceKind
  room: RoomId
  on: boolean
  watts: number // full-power draw in watts
  brightness?: number // 0-100, lights
  temp?: number // °C, fridge / ac / thermostat
  cycle?: number // 0-100, dishwasher progress
}

interface LockState {
  id: string
  locked: boolean
}

interface CameraState {
  id: string
  on: boolean
}

interface HomeState {
  devices: Device[]
  locks: LockState[]
  cameras: CameraState[]
}

const STATE_KEY = 'hovira-state-v1'

const DEFAULT_STATE: HomeState = {
  devices: [
    { id: 'kitchenLights', kind: 'lights', room: 'kitchen', on: true, watts: 120, brightness: 90 },
    { id: 'dishwasher', kind: 'dishwasher', room: 'kitchen', on: true, watts: 1050, cycle: 62 },
    { id: 'fridge', kind: 'fridge', room: 'kitchen', on: true, watts: 152, temp: 3 },
    { id: 'tv', kind: 'tv', room: 'living', on: true, watts: 130 },
    { id: 'ac', kind: 'ac', room: 'bedroom', on: true, watts: 1180, temp: 16 },
    { id: 'washer', kind: 'washer', room: 'bathroom', on: true, watts: 500 },
    { id: 'thermostat', kind: 'thermostat', room: 'living', on: true, watts: 700, temp: 22 },
  ],
  locks: [
    { id: 'frontDoor', locked: true },
    { id: 'backDoor', locked: true },
    { id: 'garage', locked: false },
  ],
  cameras: [
    { id: 'frontYard', on: true },
    { id: 'backyard', on: true },
    { id: 'garage', on: false },
  ],
}

function loadState(): HomeState {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as HomeState
    if (!parsed.devices || !parsed.locks || !parsed.cameras) return DEFAULT_STATE
    return parsed
  } catch {
    return DEFAULT_STATE
  }
}

const ROOMS: { id: RoomId; icon: typeof Armchair }[] = [
  { id: 'living', icon: Armchair },
  { id: 'kitchen', icon: CookingPot },
  { id: 'bedroom', icon: Bed },
  { id: 'bathroom', icon: Bathtub },
]

const DEVICE_ICONS: Record<DeviceKind, typeof Lightbulb> = {
  lights: Lightbulb,
  dishwasher: CookingPot,
  fridge: Snowflake,
  tv: Television,
  ac: Fan,
  washer: Drop,
  thermostat: Thermometer,
}

/* Demo hourly usage (kW) for 24 hours — peaks in the evening. */
const HOURLY_KW = [
  0.9, 0.7, 0.6, 0.5, 0.5, 0.8, 1.4, 2.1, 2.6, 2.2, 1.9, 1.7,
  1.8, 1.6, 1.5, 1.9, 2.4, 3.1, 3.8, 4.2, 3.9, 3.4, 2.2, 1.3,
]

const FORECAST = [
  { high: 27, low: 18, icon: 'sun' },
  { high: 28, low: 19, icon: 'sun' },
  { high: 26, low: 17, icon: 'cloud' },
  { high: 25, low: 16, icon: 'cloud' },
] as const

function deviceDraw(device: Device): number {
  if (!device.on) return 0
  if (device.kind === 'lights') return (device.watts * (device.brightness ?? 100)) / 100
  return device.watts
}

/* --------------------------------------------------------------- small UI */

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${
        on ? 'bg-cyan-400' : 'bg-white/15'
      }`}
    >
      <span
        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all duration-200 ${
          on ? 'start-5' : 'start-0.5'
        }`}
      />
    </button>
  )
}

function Glass({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-3xl border border-white/10 bg-white/[0.06] shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl ${className}`}
    >
      {children}
    </section>
  )
}

/* ------------------------------------------------------------------- app */

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang())
  const { t } = useDict(lang)
  const [state, setState] = useState<HomeState>(() => loadState())
  const [query, setQuery] = useState('')
  const [room, setRoom] = useState<RoomId | 'all'>('all')
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try {
      localStorage.setItem('hovira-lang', lang)
    } catch {
      // storage unavailable
    }
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state))
    } catch {
      // storage unavailable
    }
  }, [state])

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const updateDevice = (id: string, patch: Partial<Device>) =>
    setState((s) => ({ ...s, devices: s.devices.map((d) => (d.id === id ? { ...d, ...patch } : d)) }))

  const totalKw = useMemo(
    () => state.devices.reduce((sum, d) => sum + deviceDraw(d), 0) / 1000,
    [state.devices],
  )

  const filteredDevices = state.devices.filter((d) => {
    const name = t(`deviceNames.${d.id}`).toLowerCase()
    const q = query.trim().toLowerCase()
    const matchesQuery = !q || name.includes(q) || d.id.toLowerCase().includes(q)
    const matchesRoom = room === 'all' || d.room === room
    return matchesQuery && matchesRoom
  })

  const timeStr = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(now)
  const dateStr = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now)

  const maxHourly = Math.max(...HOURLY_KW)
  const todayKwh = HOURLY_KW.reduce((a, b) => a + b, 0)
  const yesterdayKwh = 44.6

  /* today vs yesterday line chart (24 points each) */
  const yesterdayLine = HOURLY_KW.map((v) => Math.max(0.3, v - 0.4))
  const linePoints = (values: number[]) =>
    values
      .map((v, i) => `${(i / 23) * 100},${100 - (v / 5) * 100}`)
      .join(' ')

  const forecastDays = useMemo(
    () =>
      Array.from({ length: 4 }, (_, i) => {
        const d = new Date()
        d.setDate(d.getDate() + i)
        return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'short' }).format(d)
      }),
    [lang],
  )

  return (
    <div className="min-h-screen bg-[#050914] bg-[radial-gradient(1200px_600px_at_80%_-10%,rgba(34,211,238,0.18),transparent),radial-gradient(900px_500px_at_0%_110%,rgba(59,130,246,0.16),transparent)] text-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* ---------------------------------------------------------- header */}
        <header className="mb-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/30">
              <House size={24} weight="fill" className="text-white" />
            </span>
            <div>
              <p className="text-xl font-extrabold tracking-tight">Hovira</p>
              <p className="text-xs text-slate-400">{t('header.subtitle')}</p>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md flex-1">
            <MagnifyingGlass size={18} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('header.searchPlaceholder')}
              aria-label={t('header.searchLabel')}
              className="w-full rounded-full border border-white/10 bg-white/[0.06] py-2.5 pe-4 ps-10 text-sm text-slate-100 placeholder:text-slate-400 outline-none backdrop-blur-xl focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/30"
            />
          </div>

          <div className="ms-auto flex items-center gap-4">
            <div className="text-end">
              <p className="text-lg font-bold leading-none tabular-nums">{timeStr}</p>
              <p className="mt-1 text-xs text-slate-400">{dateStr}</p>
            </div>
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              aria-label={t('header.languageLabel')}
              className="rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 text-sm font-bold backdrop-blur-xl transition hover:border-cyan-400/60 hover:text-cyan-300"
            >
              {t('header.language')}
            </button>
          </div>
        </header>

        <h1 className="mb-5 text-3xl font-extrabold tracking-tight sm:text-4xl">{t('header.title')}</h1>

        <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)_300px]">
          {/* --------------------------------------------------------- rooms */}
          <aside>
            <Glass className="p-4 lg:sticky lg:top-6">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-400">{t('rooms.title')}</h2>
              <nav className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
                <button
                  type="button"
                  onClick={() => setRoom('all')}
                  className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    room === 'all' ? 'bg-cyan-400/20 text-cyan-300 ring-1 ring-cyan-400/40' : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <House size={18} /> {t('rooms.all')}
                </button>
                {ROOMS.map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRoom(id)}
                    className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      room === id ? 'bg-cyan-400/20 text-cyan-300 ring-1 ring-cyan-400/40' : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <Icon size={18} /> {t(`rooms.${id}`)}
                  </button>
                ))}
              </nav>
            </Glass>
          </aside>

          {/* -------------------------------------------------- main column */}
          <div className="space-y-5">
            {/* energy */}
            <Glass className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">{t('energy.title')}</h2>
                  <p className="mt-2 text-4xl font-extrabold tabular-nums">
                    {totalKw.toFixed(2)} <span className="text-lg font-semibold text-cyan-300">kW</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{t('energy.totalLabel')}</p>
                </div>
                <div className="text-end">
                  <p className="text-2xl font-extrabold tabular-nums">{todayKwh.toFixed(1)} kWh</p>
                  <p className="mt-1 text-xs text-slate-400">{t('energy.kwh')}</p>
                  <p className="mt-2 text-xs font-semibold text-emerald-300">
                    {t('energy.today')} {todayKwh.toFixed(1)} · {t('energy.yesterday')} {yesterdayKwh.toFixed(1)} kWh
                  </p>
                </div>
              </div>

              {/* hourly bar chart */}
              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold text-slate-400">{t('energy.hourlyTitle')}</p>
                <div className="flex h-28 items-end gap-1" role="img" aria-label={t('energy.hourlyTitle')}>
                  {HOURLY_KW.map((v, i) => (
                    <div
                      key={i}
                      title={`${i}:00 — ${v.toFixed(1)} kW`}
                      className={`flex-1 rounded-t-md transition-all ${
                        i === new Date().getHours() ? 'bg-cyan-400' : 'bg-blue-500/50 hover:bg-blue-400'
                      }`}
                      style={{ height: `${(v / maxHourly) * 100}%` }}
                    />
                  ))}
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                  <span>00:00</span>
                  <span>06:00</span>
                  <span>12:00</span>
                  <span>18:00</span>
                  <span>23:00</span>
                </div>
              </div>

              {/* today vs yesterday line */}
              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold text-slate-400">{t('energy.comparisonTitle')}</p>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-24 w-full" aria-hidden="true">
                  <polyline
                    points={linePoints(yesterdayLine)}
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="4 3"
                  />
                  <polyline
                    points={linePoints(HOURLY_KW)}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <div className="mt-1 flex gap-4 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-cyan-400" /> {t('energy.today')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-slate-500 [background-image:linear-gradient(90deg,#64748b_60%,transparent_0)] [background-size:6px_2px]" />
                    {t('energy.yesterday')}
                  </span>
                </div>
              </div>
            </Glass>

            {/* devices */}
            <Glass className="p-5">
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">{t('devices.title')}</h2>
              {filteredDevices.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  {query.trim() ? t('devices.noResults') : t('devices.noRoomResults')}
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {filteredDevices.map((device) => {
                    const Icon = DEVICE_ICONS[device.kind]
                    const draw = deviceDraw(device)
                    return (
                      <article
                        key={device.id}
                        className={`rounded-2xl border p-4 transition ${
                          device.on ? 'border-cyan-400/25 bg-cyan-400/[0.07]' : 'border-white/10 bg-white/[0.03]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                                device.on ? 'bg-cyan-400/20 text-cyan-300' : 'bg-white/5 text-slate-400'
                              }`}
                            >
                              <Icon size={22} />
                            </span>
                            <div>
                              <h3 className="text-sm font-bold">{t(`deviceNames.${device.id}`)}</h3>
                              <p className="text-xs text-slate-400">{t(`rooms.${device.room}`)}</p>
                            </div>
                          </div>
                          <Toggle
                            on={device.on}
                            onChange={(v) => updateDevice(device.id, { on: v })}
                            label={t(`deviceNames.${device.id}`)}
                          />
                        </div>

                        <p className="mt-3 text-xs text-slate-400">
                          {t('devices.power')}:{' '}
                          <span className="font-bold text-slate-200 tabular-nums">{Math.round(draw)} W</span>
                          <span className="ms-2 rounded-full bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                            {device.on ? t('devices.on') : t('devices.off')}
                          </span>
                        </p>

                        {device.kind === 'lights' && (
                          <div className="mt-3">
                            <div className="mb-1 flex justify-between text-xs text-slate-400">
                              <span>{t('devices.brightness')}</span>
                              <span className="font-bold text-slate-200 tabular-nums">{device.brightness ?? 0}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={device.brightness ?? 0}
                              onChange={(e) =>
                                updateDevice(device.id, { brightness: Number(e.target.value), on: true })
                              }
                              aria-label={t('devices.brightness')}
                              className="w-full accent-cyan-400"
                            />
                          </div>
                        )}

                        {device.kind === 'dishwasher' && (
                          <div className="mt-3">
                            <div className="mb-1 flex justify-between text-xs text-slate-400">
                              <span>{t('devices.cycle')}</span>
                              <span className="font-bold text-slate-200 tabular-nums">{device.cycle ?? 0}%</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-white/10">
                              <div className="h-full rounded-full bg-cyan-400" style={{ width: `${device.cycle ?? 0}%` }} />
                            </div>
                          </div>
                        )}

                        {(device.kind === 'fridge' || device.kind === 'ac' || device.kind === 'thermostat') && (
                          <div className="mt-3 flex items-center justify-between">
                            <span className="text-xs text-slate-400">{t('devices.temperature')}</span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label="Decrease temperature"
                                onClick={() =>
                                  updateDevice(device.id, {
                                    temp: Math.max(device.kind === 'fridge' ? 1 : 16, (device.temp ?? 20) - 1),
                                  })
                                }
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-base font-bold transition hover:bg-white/20"
                              >
                                −
                              </button>
                              <span className="w-12 text-center text-lg font-extrabold tabular-nums">
                                {device.temp ?? 20}°
                              </span>
                              <button
                                type="button"
                                aria-label="Increase temperature"
                                onClick={() =>
                                  updateDevice(device.id, {
                                    temp: Math.min(device.kind === 'fridge' ? 7 : 30, (device.temp ?? 20) + 1),
                                  })
                                }
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-base font-bold transition hover:bg-white/20"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </Glass>
          </div>

          {/* --------------------------------------------------- right column */}
          <div className="space-y-5">
            {/* weather */}
            <Glass className="p-5">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-400">{t('weather.title')}</h2>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-5xl font-extrabold tabular-nums">
                    27°<span className="text-xl font-semibold text-slate-400"> / 18°</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-amber-300">
                    <Sun size={16} weight="fill" /> {t('weather.condition')}
                  </p>
                </div>
                <Sun size={56} weight="fill" className="text-amber-300 drop-shadow-[0_0_18px_rgba(252,211,77,0.45)]" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-white/5 p-3">
                  <p className="flex items-center gap-1.5 text-slate-400">
                    <Drop size={14} /> {t('weather.humidity')}
                  </p>
                  <p className="mt-1 text-base font-bold tabular-nums">42%</p>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <p className="flex items-center gap-1.5 text-slate-400">
                    <Wind size={14} /> {t('weather.wind')}
                  </p>
                  <p className="mt-1 text-base font-bold tabular-nums">14 km/h</p>
                </div>
              </div>
              <p className="mt-4 mb-2 text-xs font-semibold text-slate-400">{t('weather.forecastTitle')}</p>
              <div className="grid grid-cols-4 gap-2 text-center">
                {FORECAST.map((f, i) => (
                  <div key={i} className="rounded-xl bg-white/5 p-2.5">
                    <p className="text-[11px] font-semibold text-slate-400">{forecastDays[i]}</p>
                    {f.icon === 'sun' ? (
                      <Sun size={20} weight="fill" className="mx-auto my-1.5 text-amber-300" />
                    ) : (
                      <CloudSun size={20} weight="fill" className="mx-auto my-1.5 text-slate-300" />
                    )}
                    <p className="text-xs font-bold tabular-nums">
                      {f.high}° <span className="font-medium text-slate-400">/ {f.low}°</span>
                    </p>
                  </div>
                ))}
              </div>
            </Glass>

            {/* locks */}
            <Glass className="p-5">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-400">{t('locks.title')}</h2>
              <ul className="space-y-2.5">
                {state.locks.map((lock) => (
                  <li key={lock.id} className="flex items-center justify-between gap-2 rounded-2xl bg-white/5 px-3.5 py-3">
                    <span className="flex items-center gap-2.5 text-sm font-semibold">
                      {lock.locked ? (
                        <Lock size={18} className="text-emerald-300" />
                      ) : (
                        <LockOpen size={18} className="text-amber-300" />
                      )}
                      {t(`locks.${lock.id}`)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setState((s) => ({
                          ...s,
                          locks: s.locks.map((l) => (l.id === lock.id ? { ...l, locked: !l.locked } : l)),
                        }))
                      }
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                        lock.locked
                          ? 'bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30'
                          : 'bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30'
                      }`}
                    >
                      {lock.locked ? t('locks.locked') : t('locks.unlocked')}
                    </button>
                  </li>
                ))}
              </ul>
            </Glass>

            {/* cameras */}
            <Glass className="p-5">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-400">{t('cameras.title')}</h2>
              <ul className="space-y-2.5">
                {state.cameras.map((cam) => (
                  <li key={cam.id} className="flex items-center justify-between gap-2 rounded-2xl bg-white/5 px-3.5 py-3">
                    <span className="flex items-center gap-2.5 text-sm font-semibold">
                      <VideoCamera size={18} className={cam.on ? 'text-cyan-300' : 'text-slate-500'} />
                      {t(`cameras.${cam.id}`)}
                      {cam.on && (
                        <span className="flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-300 ring-1 ring-red-400/30">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
                          {t('cameras.live')}
                        </span>
                      )}
                    </span>
                    <Toggle
                      on={cam.on}
                      onChange={(v) =>
                        setState((s) => ({
                          ...s,
                          cameras: s.cameras.map((c) => (c.id === cam.id ? { ...c, on: v } : c)),
                        }))
                      }
                      label={t(`cameras.${cam.id}`)}
                    />
                  </li>
                ))}
              </ul>
            </Glass>
          </div>
        </div>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-slate-500">
          <p>{t('footer.tagline')}</p>
          <p className="rounded-full bg-white/5 px-3 py-1 font-semibold text-slate-400">{t('footer.demo')}</p>
        </footer>
      </div>
    </div>
  )
}
