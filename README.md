# BookMarkSoft Weather

The next 24 hours are a washing line. It rises when it gets warmer, every third hour hangs what you would wear, and the wind swings it.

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
- `src/weather/pages/`: one file for each page
- `src/weather/art.tsx`: every picture
- `src/weather/look.css`: every colour and size
