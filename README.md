# BookMarkSoft Weather

Four tabs. Today says what to wear and when it rains, Rain shows where, Plan finds the best hour for what you do, and More holds every other page.

```bash
bun install
```

```bash
bun run dev
```

```bash
bun run build
```

No keys are needed. The forecast, air and waves come from Open-Meteo, earthquakes from USGS, events from NASA and the northern lights from NOAA. If a source does not answer, the page says so and never shows a made-up figure.

- `src/App.tsx`: the frame, the page addresses, search and options
- `src/weather/pages/`: the pages
- `src/weather/plan.ts`: what to wear, the best hour, dry gaps
- `src/weather/ui.tsx`: cards, rows, the chart, sheets
- `src/weather/art.tsx`: every picture
- `src/weather/look.css`: every colour and size
