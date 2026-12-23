import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button } from '../../components/ui';
import { PLAN_YEAR } from '../../lib/year';

interface Place { id: number; name: string; country?: string; admin1?: string; latitude: number; longitude: number }
interface Day { date: string; max: number; min: number; rain: number }

// Free, keyless, CORS-enabled APIs. Only what you type (a place name, a currency, a budget) leaves the device.
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER = 'https://api.open-meteo.com/v1/forecast';
const FX = 'https://api.frankfurter.dev/v1';
async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Request failed (${r.status})`);
  return r.json();
}

export function TripGuide() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [days, setDays] = useState<Day[]>([]);
  const [currencies, setCurrencies] = useState<Record<string, string>>({});
  const [code, setCode] = useState('JPY');
  const [budget, setBudget] = useState('50000');
  const [converted, setConverted] = useState<{ rate: number; date: string } | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => { getJson<Record<string, string>>(`${FX}/currencies`).then((c) => { delete c.PHP; setCurrencies(c); }).catch(() => setErr("Couldn't load currencies right now.")); }, []);

  useEffect(() => {
    setConverted(null);
    if (!code) return;
    getJson<{ rates: Record<string, number>; date: string }>(`${FX}/latest?base=PHP&symbols=${code}`)
      .then((r) => setConverted({ rate: r.rates[code], date: r.date })).catch(() => setErr("Couldn't get the exchange rate right now."));
  }, [code]);

  useEffect(() => {
    setDays([]);
    if (!place) return;
    getJson<{ daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: number[] } }>(
      `${WEATHER}?latitude=${place.latitude}&longitude=${place.longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`)
      .then(({ daily: d }) => setDays(d.time.map((date, i) => ({ date, max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], rain: d.precipitation_probability_max[i] ?? 0 }))))
      .catch(() => setErr("Couldn't load the weather right now."));
  }, [place]);

  const search = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setPlace(null);
    if (!q.trim()) return;
    try {
      const r = await getJson<{ results?: Place[] }>(`${GEO}?name=${encodeURIComponent(q.trim())}&count=5&language=en&format=json`);
      setPlaces(r.results ?? []);
      if (!r.results?.length) setErr('No places found. Try another spelling?');
    } catch { setErr("Couldn't search right now."); }
  };

  const amt = converted && +budget > 0 ? +budget * converted.rate : null;
  const label = (p: Place) => [p.name, p.admin1 !== p.name ? p.admin1 : undefined, p.country].filter(Boolean).join(', ');
  const input = 'min-h-11 rounded-2xl border border-line bg-canvas px-4';

  return (
    <Card className="space-y-4">
      <div><h2 className="font-serif text-xl font-extrabold">Gala &amp; Trips Guide</h2><p className="text-sm text-muted">Peek at the weather and what your pesos become, before you plan.</p></div>

      <form onSubmit={search} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Where to?" placeholder="Where to? (Tokyo, Cebu, Lisbon…)" className={`${input} flex-1`} maxLength={60} />
        <Button type="submit">Search</Button>
      </form>
      {err && <p role="alert" className="text-sm text-terracotta">{err}</p>}
      {!place && places.length > 0 && (
        <ul className="space-y-1">{places.map((p) => <li key={p.id}><button onClick={() => setPlace(p)} className="min-h-11 w-full rounded-2xl border border-line px-4 text-left text-sm font-semibold hover:bg-canvas">{label(p)}</button></li>)}</ul>
      )}

      {place && (
        <div className="space-y-3">
          <p className="font-bold">{label(place)} <span className="font-normal text-muted">· next 7 days</span></p>
          <ul className="hide-scroll -mx-1 flex gap-2 overflow-x-auto px-1">
            {days.map((d) => (
              <li key={d.date} className="min-w-16 shrink-0 rounded-2xl bg-canvas p-2 text-center">
                <p className="font-mono text-xs uppercase text-muted">{new Date(d.date + 'T00:00').toLocaleDateString('en', { weekday: 'short' })}</p>
                <p className="font-bold">{Math.round(d.max)}°</p><p className="text-xs text-muted">{Math.round(d.min)}°</p><p className="text-xs">💧{d.rain}%</p>
              </li>
            ))}
          </ul>
          <Button variant="ghost" onClick={() => nav('/tracker', { state: { prefill: { title: `Trip to ${place.name}`, category: 'travel', quarter: 'Q4', priority: 'p3-big-dream' } } })}>+ Add this trip as a {PLAN_YEAR} goal</Button>
        </div>
      )}

      <div className="space-y-2 border-t border-line pt-4">
        <p className="text-sm font-bold">Trip budget converter</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono">₱</span>
          <input value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ''))} inputMode="numeric" aria-label="Budget in pesos" className={`${input} w-32`} maxLength={9} />
          <span>≈</span>
          <select value={code} onChange={(e) => setCode(e.target.value)} aria-label="Destination currency" className={input}>
            {Object.entries(currencies).map(([c, n]) => <option key={c} value={c}>{c} · {n}</option>)}
          </select>
        </div>
        {amt !== null && <p className="font-mono text-lg font-bold" aria-live="polite">{amt.toLocaleString('en', { maximumFractionDigits: 0 })} {code}</p>}
        <p className="text-xs text-muted">European Central Bank rates via Frankfurter{converted ? `, ${converted.date}` : ''}. Estimates only; your bank&apos;s rate will differ.</p>
      </div>
    </Card>
  );
}
