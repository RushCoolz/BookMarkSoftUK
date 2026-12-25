# BookMarkSoft Weather

Five tabs, each with its own pages in a row at the top. Today says what to wear and when it rains. Map shows rain, cloud, wind and warmth, your places and world events. Plan finds the best hour for your day, travel, sport and the washing. Health covers air, pollen, sunburn and pressure. Sky has the stars, a diary and sounds.

Ask a plain question, such as "can I run at 6 tomorrow?", and it answers from the forecast. "How sure is this?" compares five weather services. It can be put on the home screen and opens without internet, with the last weather it loaded.

```bash
bun install
```

```bash
bun run dev
```

```bash
bun run test
```

```bash
bun run build
```

No keys are needed. The forecast, air and waves come from Open-Meteo, earthquakes from USGS, events from NASA and the northern lights from NOAA. If a source does not answer, the page says so and never shows a made-up figure.

- `src/App.tsx`: the frame, the page addresses, search and options
- `src/weather/pages/`: the pages
- `src/weather/plan.ts`: what to wear, the best hour, dry gaps
- `src/weather/ask.ts`: questions in plain words
- `src/weather/sure.ts`: five services compared
- `src/weather/keep.ts`, `src/sw.js`: working without internet
- `src/weather/ui.tsx`: cards, rows, the chart, sheets
- `src/weather/live.tsx`: everything that moves, the walker, the weather signs and the colours of heat
- `src/weather/dials.tsx`: the small drawings for one hour
- `src/weather/art.tsx`: every picture
- `src/weather/pages/About.tsx`: privacy, and who the readings come from
- `src/weather/look.css`: every colour and size

Open-Meteo is free for non-commercial use only. With ads or a paid app, its paid plan is needed.

The earlier CV and money tools are kept on the branch `archive/cv-and-money-tools`. Their UK tax figures are out of date.
