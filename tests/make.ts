import type { WeatherData } from '../src/types/weather';
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 16);
/** Mild, dry weather from Friday 25 December 2026, 2 pm. `change` alters single hours by their number. */
export function weather(change: (i: number, time: string) => Partial<WeatherData['hourly'][0]> = () => ({}), start = '2026-12-25T14:00'): WeatherData {
  const t0 = Date.parse(`${start}Z`), hourly = Array.from({ length: 192 }, (_, i) => { const time = iso(t0 + i * 36e5); return { time, temperature: 9, apparentTemperature: 7, relativeHumidity: 65, dewPoint: 3, precipitationProbability: 5, precipitation: 0, weatherCode: 2, windSpeed: 10, windDirection: 220, windGusts: 18, cloudCover: 30, visibility: 20, uvIndex: 0, pressureMsl: 1015, ...change(i, time) }; });
  const daily = Array.from({ length: 10 }, (_, i) => { const date = iso(t0 + i * 864e5).slice(0, 10); return { date, weatherCode: 2, temperatureMax: 10, temperatureMin: 5, apparentTemperatureMax: 8, apparentTemperatureMin: 2, precipitationSum: 0, precipitationProbabilityMax: 5, windSpeedMax: 12, windGustsMax: 20, windDirectionDominant: 220, sunrise: `${date}T08:05`, sunset: `${date}T15:56`, uvIndexMax: 1 }; });
  return { location: { id: 'x', name: 'Croydon', country: 'United Kingdom', latitude: 51.37, longitude: -0.1 }, timezone: 'Europe/London', lastUpdated: `${start}:00.000Z`, hourly, daily, current: { ...hourly[0], time: start.slice(0, 14) + '20', rain: 0, showers: 0, snowfall: 0, surfacePressure: 1010, pressureMsl: 1015, isDay: 1 } } as unknown as WeatherData;
}
