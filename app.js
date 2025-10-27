// Simple Clearsky JS Weather App using OpenWeatherMap API
// Save your API key in the input at top and click "Save Key". Key is stored in localStorage for convenience.
const FIXED_API_KEY = "b4f90cc1837295b0481f5d906d908e06";

const DOM = {
  apikey: document.getElementById('apikey'),
  saveKey: document.getElementById('saveKey'),
  query: document.getElementById('query'),
  searchBtn: document.getElementById('searchBtn'),
  geoBtn: document.getElementById('geoBtn'),
  unitsRadios: document.getElementsByName('units'),
  result: document.getElementById('result'),
  loc: document.getElementById('loc'),
  temp: document.getElementById('temp'),
  desc: document.getElementById('desc'),
  humidity: document.getElementById('humidity'),
  wind: document.getElementById('wind'),
  pressure: document.getElementById('pressure'),
  forecastCards: document.getElementById('forecastCards'),
  loading: document.getElementById('loading'),
  error: document.getElementById('error')
};

// localStorage keys (descriptive names)
const LS_KEY = 'weather_app_api_key';
const LS_UNITS = 'weather_app_units';

function show(el){ el.classList.remove('hidden'); }
function hide(el){ el.classList.add('hidden'); }
function setError(msg){ DOM.error.textContent = msg; show(DOM.error); }
function clearError(){ DOM.error.textContent=''; hide(DOM.error); }

function getSelectedUnits(){
  for(const r of DOM.unitsRadios) if(r.checked) return r.value;
  return 'metric';
}

function saveApiKey(){
  const k = DOM.apikey.value.trim();
  if(!k){ setError('API key cannot be empty'); return; }
  localStorage.setItem(LS_KEY, k);
  clearError();
  alert('API key saved to localStorage');
}

function loadSavedKey(){
  const k = localStorage.getItem(LS_KEY);
  if(k){ DOM.apikey.value = k; }

  // Ensure there's always a units value in localStorage. Default to metric.
  let u = localStorage.getItem(LS_UNITS);
  if(!u){ u = 'metric'; localStorage.setItem(LS_UNITS, u); }
  for(const r of DOM.unitsRadios) r.checked = (r.value === u);
}

async function fetchWeatherByQuery(q){
  const key = FIXED_API_KEY;
  if(!key) { setError('No API key set. Please enter and save your OpenWeatherMap API key.'); return; }
  clearError();
  show(DOM.loading);
  hide(DOM.result);

  const units = getSelectedUnits();
  localStorage.setItem(LS_UNITS, units);

  try{
    let lat, lon, cityName;
    const coordsMatch = q.match(/^\s*([+-]?\d+(?:\.\d+)?)[,\s]+([+-]?\d+(?:\.\d+)?)\s*$/);
    if(coordsMatch){ lat = coordsMatch[1]; lon = coordsMatch[2]; }
    else{
      // geocoding by city name
      const geoRes = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=1&appid=${key}`);
      const geo = await geoRes.json();
      if(!geo || geo.length===0) throw new Error('Location not found');
      lat = geo[0].lat; lon = geo[0].lon; cityName = `${geo[0].name}${geo[0].country? ', '+geo[0].country : ''}`;
    }

    // fetch current + forecast (One Call 3.0 / One Call 1.0 compatible via /data/2.5/onecall? or /data/3.0/onecall?)
    // We'll use 2.5 endpoints: current weather and 5-day/3-hour forecast
    const [curRes, forRes] = await Promise.all([
      fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=${units}&appid=${key}`),
      fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=${units}&appid=${key}`)
    ]);

    if(!curRes.ok) throw new Error('Failed to fetch current weather');
    if(!forRes.ok) throw new Error('Failed to fetch forecast');

    const cur = await curRes.json();
    const forData = await forRes.json();

    renderWeather(cur, forData, cityName);
  }catch(err){
    console.error(err);
    setError(err.message || 'Failed to fetch weather');
  }finally{
    hide(DOM.loading);
  }
}

function renderWeather(cur, forData, cityName){
  show(DOM.result);
  DOM.loc.textContent = cityName || `${cur.name}, ${cur.sys?.country || ''}`;
  DOM.temp.textContent = `${Math.round(cur.main.temp)}°` + (getSelectedUnits()==='metric' ? 'C' : 'F');
  DOM.desc.textContent = cur.weather?.[0]?.description || '';
  DOM.humidity.textContent = cur.main.humidity;
  DOM.wind.textContent = `${cur.wind.speed} ${getSelectedUnits()==='metric'?'m/s':'mph'}`;
  DOM.pressure.textContent = cur.main.pressure;

  // process forecast: we have 3-hour entries, convert to daily by picking midday or average
  const daily = {}; // date -> array of entries
  for(const item of forData.list){
    const d = new Date(item.dt * 1000);
    const dateKey = d.toISOString().slice(0,10);
    daily[dateKey] = daily[dateKey] || [];
    daily[dateKey].push(item);
  }
  const days = Object.keys(daily).slice(0,5);
  DOM.forecastCards.innerHTML = '';
  for(const day of days){
    const entries = daily[day];
    // pick entry closest to 12:00
    let best = entries[0];
    let bestDelta = Math.abs(new Date(entries[0].dt*1000).getHours() - 12);
    for(const e of entries){
      const h = new Date(e.dt*1000).getHours();
      const dlt = Math.abs(h-12);
      if(dlt < bestDelta){ best = e; bestDelta = dlt; }
    }
    const card = document.createElement('div');
    card.className = 'card';
    const date = new Date(best.dt*1000);
    const dayName = date.toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'});
    card.innerHTML = `<div>${dayName}<div style="font-size:12px;color:rgba(255,255,255,0.7)">${best.weather?.[0]?.description||''}</div></div><div>${Math.round(best.main.temp)}°</div>`;
    DOM.forecastCards.appendChild(card);
  }
}

// handlers
DOM.saveKey.addEventListener('click', saveApiKey);
DOM.searchBtn.addEventListener('click', ()=>{
  const q = DOM.query.value.trim();
  if(!q){ setError('Please enter a city name or coordinates'); return; }
  DOM.error.classList.add('hidden');
  fetchWeatherByQuery(q);
});

DOM.geoBtn.addEventListener('click', ()=>{
  if(!navigator.geolocation){ setError('Geolocation not supported'); return; }
  show(DOM.loading);
  navigator.geolocation.getCurrentPosition(pos=>{
    hide(DOM.loading);
    const {latitude, longitude} = pos.coords;
    fetchWeatherByQuery(`${latitude},${longitude}`);
  }, err=>{ hide(DOM.loading); setError('Unable to get location'); });
});

for(const r of DOM.unitsRadios){ r.addEventListener('change', ()=>{ localStorage.setItem(LS_UNITS, getSelectedUnits()); }); }

// init
loadSavedKey();
clearError();