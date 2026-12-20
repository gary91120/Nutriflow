const DB_KEY = 'nutriflow_v_split';
const BASE_FOODS = [
  { k: 'poulet', kcal: 165, p: 31, g: 0, l: 3.6 },
  { k: 'riz', kcal: 130, p: 2.7, g: 28, l: 0.3 },
  { k: 'saumon', kcal: 208, p: 20, g: 0, l: 13 },
  { k: 'oeuf', kcal: 143, p: 13, g: 1.1, l: 10 },
  { k: 'avocat', kcal: 160, p: 2, g: 8.5, l: 14.7 }
];

const today = () => new Date().toISOString().slice(0, 10);

const defaultDB = () => ({
  theme: 'sage',
  mode: 'light',
  profile: { weight: 70, height: 170, waist: 78, hips: 98, kcal: 1950, prot: 140, carb: 190, fat: 65 },
  measures: [{ date: today(), weight: 70, waist: 78, hips: 98 }],
  days: {},
  recipes: [{ title: 'Bowl poulet riz avocat', url: '', kcal: 520, prot: 42, type: 'recipe' }]
});

const loadDB = () => JSON.parse(localStorage.getItem(DB_KEY) || 'null') || defaultDB();

let db = loadDB();
const saveDB = () => localStorage.setItem(DB_KEY, JSON.stringify(db));
const dayObj = (d) => db.days[d] || (db.days[d] = { foods: [], sports: [] });

function applyAppearance() {
  document.documentElement.dataset.theme = db.theme;
  document.documentElement.dataset.mode = db.mode;
  renderStats();
}

function go(tab) {
  ['home', 'journal', 'recipes', 'stats', 'profile'].forEach((t) => {
    document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab);
    const navBtn = document.getElementById('nav-' + t);
    if (navBtn) navBtn.classList.toggle('active', t === tab);
  });
  if (tab === 'stats') renderStats();
  if (tab === 'recipes') renderRecipes();
}

function shiftDay(delta) {
  const input = document.getElementById('dateInput');
  const d = new Date(input.value || today());
  d.setDate(d.getDate() + delta);
  input.value = d.toISOString().slice(0, 10);
  render();
}

function toggleDict() {
  document.getElementById('dictBox').classList.toggle('hidden');
}

function startVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    alert('Dictée non supportée ici, utilise la saisie texte.');
    return;
  }
  const rec = new SR();
  rec.lang = 'fr-FR';
  rec.onresult = (e) => {
    document.getElementById('dictText').value = e.results[0][0].transcript;
  };
  rec.start();
}

function applyDict() {
  const input = document.getElementById('dictText');
  const txt = (input.value || '').toLowerCase();
  const d = document.getElementById('dateInput').value || today();
  const day = dayObj(d);
  let matched = false;

  BASE_FOODS.forEach((f) => {
    if (txt.includes(f.k)) {
      const m = txt.match(new RegExp('(\\d+)\\s*g?\\s*(?:de\\s+|d\')?' + f.k));
      const grams = m ? Number(m[1]) : 100;
      day.foods.push({ name: f.k, grams, kcal: f.kcal, p: f.p, g: f.g, l: f.l });
      matched = true;
    }
  });

  if (!matched && txt.trim()) {
    day.foods.push({ name: txt.trim(), grams: 100, kcal: 150, p: 10, g: 15, l: 5 });
  }

  saveDB();
  input.value = '';
  document.getElementById('dictBox').classList.add('hidden');
  render();
}

function addFood() {
  const d = document.getElementById('dateInput').value || today();
  const name = document.getElementById('fName').value.trim() || 'Aliment';
  const grams = Number(document.getElementById('fGrams').value) || 100;
  dayObj(d).foods.push({
    name,
    grams,
    kcal: Number(document.getElementById('fKcal').value) || 0,
    p: Number(document.getElementById('fP').value) || 0,
    g: Number(document.getElementById('fG').value) || 0,
    l: Number(document.getElementById('fL').value) || 0
  });
  saveDB();
  render();
}

function addSport() {
  const d = document.getElementById('dateInput').value || today();
  dayObj(d).sports.push({
    name: document.getElementById('sName').value.trim() || 'Sport',
    kcal: Number(document.getElementById('sKcal').value) || 0
  });
  saveDB();
  render();
}

function addRecipe() {
  const titleEl = document.getElementById('rTitle');
  const urlEl = document.getElementById('rUrl');
  const title = titleEl.value.trim();
  if (!title) return;
  const url = urlEl.value.trim();
  db.recipes.unshift({
    title,
    url,
    kcal: Number(document.getElementById('rKcal').value) || 0,
    prot: Number(document.getElementById('rProt').value) || 0,
    type: url ? 'link' : 'recipe'
  });
  saveDB();
  titleEl.value = '';
  urlEl.value = '';
  renderRecipes();
}

function addRecipeToDay(name, kcal, p) {
  const d = document.getElementById('dateInput').value || today();
  dayObj(d).foods.push({ name, grams: 100, kcal, p, g: 0, l: 0 });
  saveDB();
  render();
  go('home');
}

function renderRecipes() {
  const q = (document.getElementById('rSearch').value || '').toLowerCase();
  const flt = document.getElementById('rFilter').value;
  const list = db.recipes.filter((r) => (flt === 'all' || r.type === flt) && r.title.toLowerCase().includes(q));
  const container = document.getElementById('recipeList');

  container.innerHTML = list.map((r) => `
    <div class="list-item">
      <div>
        <b>${r.title}</b>
        <div class="muted">${r.kcal} kcal · ${r.prot}g P ${r.url ? `· <a href="${r.url}" target="_blank" rel="noopener">Lien</a>` : ''}</div>
      </div>
      <button type="button" class="add-recipe-day" data-name="${encodeURIComponent(r.title)}" data-kcal="${r.kcal}" data-prot="${r.prot}">+ Jour</button>
    </div>
  `).join('') || '<div class="muted">Aucune recette.</div>';

  container.querySelectorAll('.add-recipe-day').forEach((btn) => {
    btn.addEventListener('click', () => {
      addRecipeToDay(decodeURIComponent(btn.dataset.name), Number(btn.dataset.kcal), Number(btn.dataset.prot));
    });
  });
}

function saveProfile() {
  const p = db.profile;
  p.weight = Number(document.getElementById('pWeight').value) || p.weight;
  p.height = Number(document.getElementById('pHeight').value) || p.height;
  p.waist = Number(document.getElementById('pWaist').value) || p.waist;
  p.hips = Number(document.getElementById('pHips').value) || p.hips;
  p.kcal = Number(document.getElementById('pKcal').value) || p.kcal;
  p.prot = Number(document.getElementById('pProt').value) || p.prot;
  db.measures.push({ date: today(), weight: p.weight, waist: p.waist, hips: p.hips });
  saveDB();
  render();
}

function exportData() {
  const payload = {
    app: 'NutriFlow',
    exportedAt: new Date().toISOString(),
    data: db
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nutriflow-backup-${today()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || '{}'));
      const incoming = parsed && parsed.data ? parsed.data : parsed;
      if (!incoming || typeof incoming !== 'object' || !incoming.days || !incoming.profile) {
        alert('Fichier de sauvegarde invalide.');
        return;
      }
      const base = defaultDB();
      db = {
        ...base,
        ...incoming,
        profile: { ...base.profile, ...incoming.profile },
        measures: Array.isArray(incoming.measures) ? incoming.measures : base.measures,
        recipes: Array.isArray(incoming.recipes) ? incoming.recipes : base.recipes
      };
      saveDB();
      applyAppearance();
      render();
      renderRecipes();
      alert('Sauvegarde restaurée.');
    } catch {
      alert('Impossible de lire ce fichier JSON.');
    }
  };
  reader.readAsText(file);
}

function drawLine(canvas, values, color) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width = canvas.clientWidth || 320;
  const h = canvas.height = 190;
  ctx.clearRect(0, 0, w, h);
  if (!values.length) return;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = values.length === 1 ? w / 2 : (i / (values.length - 1)) * (w - 24) + 12;
    const y = h - 18 - ((v - min) / span) * (h - 36);
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  ctx.stroke();
}

function renderStats() {
  const span = Number(document.getElementById('macroSpan').value || 7);
  const dates = [];
  for (let i = span - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  const totals = dates.map((d) => {
    const foods = (db.days[d] && db.days[d].foods) || [];
    return foods.reduce((a, f) => ({
      kcal: a.kcal + (f.kcal * f.grams) / 100,
      p: a.p + (f.p * f.grams) / 100
    }), { kcal: 0, p: 0 });
  });

  const avgK = Math.round(totals.reduce((s, x) => s + x.kcal, 0) / span);
  const avgP = Math.round(totals.reduce((s, x) => s + x.p, 0) / span);
  document.getElementById('macroAvg').textContent = `Moyenne ${span}j : ${avgK} kcal/j · ${avgP}g protéines/j`;

  const styles = getComputedStyle(document.documentElement);
  drawLine(document.getElementById('macroCanvas'), totals.map((x) => x.kcal), styles.getPropertyValue('--p').trim());
  drawLine(document.getElementById('measureCanvas'), db.measures.map((m) => m.weight), styles.getPropertyValue('--s').trim());
}

function render() {
  const d = document.getElementById('dateInput').value || today();
  const day = dayObj(d);
  const fSum = day.foods.reduce((a, f) => ({
    kcal: a.kcal + (f.kcal * f.grams) / 100,
    p: a.p + (f.p * f.grams) / 100,
    g: a.g + (f.g * f.grams) / 100,
    l: a.l + (f.l * f.grams) / 100
  }), { kcal: 0, p: 0, g: 0, l: 0 });

  const sSum = day.sports.reduce((a, s) => a + s.kcal, 0);
  const goal = db.profile.kcal || 1950;

  document.getElementById('kpiIn').textContent = Math.round(fSum.kcal);
  document.getElementById('kpiSport').textContent = Math.round(sSum);
  document.getElementById('kpiLeft').textContent = Math.round(goal - fSum.kcal + sSum);

  document.getElementById('mP').textContent = `${Math.round(fSum.p)} / ${db.profile.prot} g`;
  document.getElementById('mG').textContent = `${Math.round(fSum.g)} / ${db.profile.carb} g`;
  document.getElementById('mL').textContent = `${Math.round(fSum.l)} / ${db.profile.fat} g`;

  document.getElementById('bP').style.width = Math.min(100, (fSum.p / (db.profile.prot || 1)) * 100) + '%';
  document.getElementById('bG').style.width = Math.min(100, (fSum.g / (db.profile.carb || 1)) * 100) + '%';
  document.getElementById('bL').style.width = Math.min(100, (fSum.l / (db.profile.fat || 1)) * 100) + '%';

  const foodList = document.getElementById('foodList');
  foodList.innerHTML = day.foods.map((f, i) => `
    <div class="list-item">
      <span>${f.name} (${f.grams}g) — ${Math.round((f.kcal * f.grams) / 100)} kcal</span>
      <button type="button" class="del-food" data-idx="${i}">×</button>
    </div>
  `).join('');
  foodList.querySelectorAll('.del-food').forEach((btn) => {
    btn.addEventListener('click', () => {
      db.days[d].foods.splice(Number(btn.dataset.idx), 1);
      saveDB();
      render();
    });
  });

  const sportList = document.getElementById('sportList');
  sportList.innerHTML = day.sports.map((s, i) => `
    <div class="list-item">
      <span>${s.name} — ${s.kcal} kcal</span>
      <button type="button" class="del-sport" data-idx="${i}">×</button>
    </div>
  `).join('');
  sportList.querySelectorAll('.del-sport').forEach((btn) => {
    btn.addEventListener('click', () => {
      db.days[d].sports.splice(Number(btn.dataset.idx), 1);
      saveDB();
      render();
    });
  });

  const p = db.profile;
  document.getElementById('pWeight').value = p.weight;
  document.getElementById('pHeight').value = p.height;
  document.getElementById('pWaist').value = p.waist;
  document.getElementById('pHips').value = p.hips;
  document.getElementById('pKcal').value = p.kcal;
  document.getElementById('pProt').value = p.prot;

  const imc = (p.weight / ((p.height / 100) ** 2 || 1)).toFixed(1);
  document.getElementById('imcInfo').textContent = `IMC estimé : ${imc}`;
}

function bindEvents() {
  document.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      db.theme = btn.dataset.theme;
      applyAppearance();
      saveDB();
    });
  });
  document.getElementById('modeBtn').addEventListener('click', () => {
    db.mode = db.mode === 'dark' ? 'light' : 'dark';
    applyAppearance();
    saveDB();
  });

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => go(btn.dataset.tab));
  });

  document.getElementById('prevDay').addEventListener('click', () => shiftDay(-1));
  document.getElementById('nextDay').addEventListener('click', () => shiftDay(1));
  document.getElementById('dateInput').addEventListener('change', render);

  document.getElementById('openDictTop').addEventListener('click', toggleDict);
  document.getElementById('openDictBottom').addEventListener('click', toggleDict);
  document.getElementById('voiceBtn').addEventListener('click', startVoice);
  document.getElementById('applyDictBtn').addEventListener('click', applyDict);

  document.getElementById('addFoodBtn').addEventListener('click', addFood);
  document.getElementById('addSportBtn').addEventListener('click', addSport);
  document.getElementById('addRecipeBtn').addEventListener('click', addRecipe);
  document.getElementById('rSearch').addEventListener('input', renderRecipes);
  document.getElementById('rFilter').addEventListener('change', renderRecipes);
  document.getElementById('macroSpan').addEventListener('change', renderStats);
  document.getElementById('saveProfileBtn').addEventListener('click', saveProfile);

  document.getElementById('exportBtn').addEventListener('click', exportData);
  document.getElementById('importBtn').addEventListener('click', () => {
    document.getElementById('importFile').click();
  });
  document.getElementById('importFile').addEventListener('change', (e) => {
    importData(e.target.files && e.target.files[0]);
    e.target.value = '';
  });
}

document.getElementById('dateInput').value = today();
bindEvents();
applyAppearance();
render();
renderRecipes();
