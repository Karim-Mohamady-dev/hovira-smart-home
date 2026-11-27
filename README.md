# Hovira | Smart Home

An original rebuild of a smart-home dashboard concept: a dark glassmorphism
control panel for the whole house — devices, energy, weather, locks and cameras
in one place. All code was written from scratch for this project; no source
code from any template or video was copied.

## Features

- **Header** — "My House" title, live clock and date, and an "Ask Hovira…"
  search box that filters the device list as you type.
- **Language toggle** — full English / Arabic UI (EN / عربي), with RTL layout
  in Arabic. The choice is saved in `localStorage` (`hovira-lang`).
- **Energy panel** — total usage in kW, computed live from the current state
  of every device (defaults to 3.82 kW with everything on). Includes a 24-bar
  hourly usage chart and a today-vs-yesterday line chart.
- **Devices grid** — 7 devices across 4 rooms, each with a working on/off
  toggle and a live power draw in watts:
  - Kitchen Lights — working dimmer slider (0–100%); brightness changes the
    energy total immediately.
  - Dishwasher — on/off toggle with a 62% cycle-progress bar.
  - Fridge — on/off toggle with −/+ temperature buttons (1–7 °C, default 3°).
  - Living Room TV, Bedroom AC (16 °C, 16–30 °C), Washing Machine,
    Hallway Thermostat (22 °C, 16–30 °C).
- **Rooms filter** — Living Room, Kitchen, Bedroom, Bathroom (plus "All
  rooms"). Clicking a room filters the device grid to that room.
- **Weather card** — 27°/18°, sunny, humidity and wind, plus a 4-day forecast.
- **Locks** — Front Door, Back Door and Garage with working lock/unlock
  toggles and state text.
- **Cameras** — Front Yard, Backyard and Garage cards with on/off toggles and
  a pulsing "Live" badge when on.

## Behaviour

- Toggling any device, moving the dimmer, or changing a temperature updates
  the device state **and** the energy total (kW) immediately.
- All device, lock and camera states persist in `localStorage`
  (`hovira-state-v1`) and are restored on reload.
- A "Demo data" label in the footer marks all values as simulated — no real
  home or live sensor data is involved.

## Tech

React 19 + TypeScript + Vite + Tailwind CSS v4, with a small JSON i18n
system (`locales/en/common.json`, `locales/ar/common.json`).

## Run

```bash
npm run build   # tsc + vite build
npm run dev     # local dev server
npm run preview # serve the production build
```
