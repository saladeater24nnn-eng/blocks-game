import { ATHLETES, CLUBS, STATS, EVENT_NAMES } from "./data.js";
import { EVENTS, POINTS_BY_PLACE, simulateEvent, progressAt, formatPerformance, getEvent } from "./engine.js";

const SAVE_KEY = "insectOlympics.v2";
const OLD_SAVE_KEY = "insectOlympics.v1";
const screenEl = document.getElementById("screen");
const toastEl = document.getElementById("toast");
const titleEl = document.getElementById("top-title");
const kickerEl = document.getElementById("top-kicker");
const dateEl = document.getElementById("date-pill");
const seasonEl = document.getElementById("season-label");
const saveEl = document.getElementById("save-label");
const importInput = document.getElementById("import-file");

const SPECIES_COLOURS = {
  "Grasshopper":"#94b879","Rhinoceros beetle":"#b88b62","Dragonfly":"#83b7c7","Ant":"#ad6251",
  "Flea":"#cf88a8","Praying mantis":"#90a86b","Cricket":"#9bba76","Tiger beetle":"#60a99d",
  "Firefly":"#e0bd69","Dung beetle":"#b68e64","Damselfly":"#83bdc0","Cockroach":"#9b876a",
  "Wasp":"#d3a052","Katydid":"#8da86e","Cicada":"#b2a176","Moth":"#a99bbd"
};
const TRAINING = {
  sprint:{name:"Sprint Training",description:"Build acceleration, top speed and sharper starts.",stats:{"Acceleration":0.48,"Top Speed":0.44,"Reaction Time":0.22},fatigue:13},
  endurance:{name:"Endurance Training",description:"Improve stamina, endurance and efficient recovery.",stats:{"Stamina":0.48,"Endurance":0.52,"Recovery":0.2},fatigue:12},
  strength:{name:"Strength Training",description:"Develop power, stability and take-off force.",stats:{"Strength":0.46,"Jump Power":0.34,"Balance":0.18},fatigue:14},
  jumping:{name:"Jump Training",description:"Refine spring, coordination and landing control.",stats:{"Jump Power":0.48,"Coordination":0.28,"Balance":0.22},fatigue:12},
  technical:{name:"Technical Training",description:"Improve execution, focus and movement quality.",stats:{"Technique":0.45,"Coordination":0.34,"Focus":0.18},fatigue:9},
  balanced:{name:"Balanced Programme",description:"A small, measured gain across several areas.",stats:{"Acceleration":0.15,"Stamina":0.15,"Agility":0.15,"Technique":0.15,"Focus":0.15},fatigue:8}
};
const PAGE_META = {
  home:["Overview","OFFICIAL COMPETITION NETWORK"],
  career:["Career & training","ATHLETE DEVELOPMENT"],
  competitions:["Competitions","MEET OPERATIONS"],
  broadcast:["Live broadcast","OFFICIAL EVENT COVERAGE"],
  athletes:["Athlete database","ROSTER & PERFORMANCE DATA"],
  profile:["Athlete profile","INDIVIDUAL ATHLETE FILE"],
  clubs:["Clubs","TEAM ATHLETICS"],
  rankings:["Rankings","FEDERATION RANKINGS"],
  records:["Records archive","HISTORICAL PERFORMANCE DATABASE"],
  news:["Sports news","MICRO-ATHLETICS MEDIA DESK"],
  settings:["Data & settings","CAREER FILE MANAGEMENT"]
};

function initialState() {
  const athleteCareer = {};
  const fatigue = {};
  const morale = {};
  const development = {};
  const personalBests = {};
  const confidence = {};
  for (const athlete of ATHLETES) {
    athleteCareer[athlete.id] = {starts:0,wins:0,podiums:0,medals:{gold:0,silver:0,bronze:0},points:0,seasonPoints:0,experience:0};
    fatigue[athlete.id] = 0;
    morale[athlete.id] = 70;
    development[athlete.id] = {};
    personalBests[athlete.id] = {};
    confidence[athlete.id] = 68;
  }
  return {
    schemaVersion:2, season:1, day:1, playerAthleteId:ATHLETES[0].id,
    athleteCareer,fatigue,morale,development,personalBests,confidence,
    clubPoints:{canopy:0,burrow:0,meadow:0,twilight:0},
    records:{}, recordHistory:[], events:[], news:[{headline:"A new season begins",body:"Sixteen athletes, four clubs and six disciplines are ready for the first official meet.",day:1,season:1,type:"season"}],
    trainingHistory:[], rivalries:{}, seasonHistory:[], nextSeed:24017,
    settings:{surface:"standard"}, legacyNotice:false
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (validateImport(parsed)) {
        const base = initialState();
        const athleteCareer = {...base.athleteCareer};
        for (const item of ATHLETES) {
          const savedCareer = parsed.athleteCareer[item.id];
          athleteCareer[item.id] = {
            ...base.athleteCareer[item.id],
            ...savedCareer,
            seasonPoints:Number.isFinite(savedCareer.seasonPoints) ? savedCareer.seasonPoints : savedCareer.points,
            medals:{...base.athleteCareer[item.id].medals,...savedCareer.medals}
          };
        }
        return {
          ...base,...parsed,athleteCareer,
          fatigue:{...base.fatigue,...parsed.fatigue},
          morale:{...base.morale,...parsed.morale},
          development:{...base.development,...parsed.development},
          personalBests:{...base.personalBests,...parsed.personalBests},
          confidence:{...base.confidence,...parsed.confidence},
          clubPoints:{...base.clubPoints,...parsed.clubPoints},
          recordHistory:Array.isArray(parsed.recordHistory) ? parsed.recordHistory : [],
          trainingHistory:Array.isArray(parsed.trainingHistory) ? parsed.trainingHistory : [],
          seasonHistory:Array.isArray(parsed.seasonHistory) ? parsed.seasonHistory : [],
          rivalries:parsed.rivalries || {},
          settings:{...base.settings,...(parsed.settings || {})}
        };
      }
    }
  } catch (error) {
    console.warn("The local save could not be read. A fresh career will be started.", error);
  }
  const fresh = initialState();
  try {
    fresh.legacyNotice = Boolean(localStorage.getItem(OLD_SAVE_KEY));
  } catch (_) {}
  return fresh;
}

let state = loadState();
let page = "home";
let selectedAthleteId = state.playerAthleteId;
let selectedEventId = "dash100";
let fieldIds = ATHLETES.map((athlete) => athlete.id);
let rosterSearch = "";
let rosterSpecies = "all";
let rosterSort = "rating";
let activeMeetId = null;
let playback = null;
let frameId = null;
let lastToastTimer = null;

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    saveEl.textContent = "SAVED LOCALLY";
    saveEl.style.color = "#83b69b";
  } catch (error) {
    saveEl.textContent = "SAVE UNAVAILABLE";
    saveEl.style.color = "#d27c72";
    console.error("Unable to save game data:", error);
  }
}

function notify(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(lastToastTimer);
  lastToastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[character]);
}

function athleteData(id) {
  return ATHLETES.find((athlete) => athlete.id === id) ?? null;
}

function athlete(id) {
  const base = athleteData(id);
  if (!base) return null;
  const bonuses = state.development[id] || {};
  const stats = {};
  for (const stat of STATS) stats[stat] = Math.min(100, base.baseStats[stat] + (bonuses[stat] || 0));
  const career = state.athleteCareer[id] || {starts:0,wins:0,podiums:0,medals:{gold:0,silver:0,bronze:0},points:0,seasonPoints:0,experience:0};
  return {...base,stats,fatigue:state.fatigue[id] || 0,morale:state.morale[id] ?? 70,confidence:state.confidence[id] ?? 68,experience:career.experience || 0,career};
}

function allAthletes() {
  return ATHLETES.map((item) => athlete(item.id));
}

function club(id) {
  return CLUBS.find((item) => item.id === id) ?? CLUBS[0];
}

function overviewRating(item) {
  const values = STATS.map((stat) => item.stats[stat]);
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function dateLabel() {
  return "SEASON " + String(state.season).padStart(2,"0") + " · DAY " + String(state.day).padStart(2,"0");
}

function updateHeader() {
  const meta = PAGE_META[page] || PAGE_META.home;
  titleEl.textContent = meta[0];
  kickerEl.textContent = meta[1];
  dateEl.textContent = dateLabel();
  seasonEl.textContent = dateLabel();
  document.querySelectorAll("[data-nav]").forEach((button) => {
    button.classList.toggle("active", button.dataset.nav === page || (page === "profile" && button.dataset.nav === "athletes") || (page === "broadcast" && button.dataset.nav === "competitions"));
  });
}

function portraitSVG(item) {
  const colour = SPECIES_COLOURS[item.species] || "#9eb78d";
  const wing = ["Dragonfly","Damselfly","Firefly","Moth","Wasp"].includes(item.species);
  const longBody = ["Ant","Grasshopper","Cricket","Katydid","Wasp"].includes(item.species);
  const headX = longBody ? 61 : 58;
  return '<svg viewBox="0 0 100 100" role="img" aria-label="' + escapeHtml(item.species) + ' athlete portrait" xmlns="http://www.w3.org/2000/svg">' +
    '<g stroke="#101923" stroke-width="3.5" stroke-linecap="round" fill="none">' +
    '<path d="M44 59 28 75 19 75M49 63 42 83 32 87M57 64 61 83 72 87M63 58 78 71 87 70M43 50 26 42 18 45M62 49 78 41 87 45"/>' +
    '<path d="M48 33 39 19 31 16M64 33 70 18 79 16"/>' +
    '</g>' +
    (wing ? '<g fill="#dcebe4" fill-opacity=".25" stroke="#c1d7cb" stroke-opacity=".65" stroke-width="1.3"><ellipse cx="40" cy="43" rx="18" ry="8" transform="rotate(-28 40 43)"/><ellipse cx="65" cy="41" rx="18" ry="8" transform="rotate(24 65 41)"/></g>' : '') +
    '<ellipse cx="43" cy="58" rx="11" ry="15" fill="' + colour + '" stroke="#17242e" stroke-width="2"/>' +
    '<ellipse cx="59" cy="54" rx="' + (longBody ? 11 : 13) + '" ry="' + (longBody ? 18 : 16) + '" fill="' + colour + '" stroke="#17242e" stroke-width="2"/>' +
    '<circle cx="' + headX + '" cy="39" r="12" fill="' + colour + '" stroke="#17242e" stroke-width="2"/>' +
    '<circle cx="' + (headX + 4) + '" cy="36" r="2.6" fill="#12202a"/><circle cx="' + (headX + 4) + '" cy="36" r="1" fill="#f3e8c7"/>' +
    '<path d="M' + (headX - 5) + ' 29 Q ' + (headX - 14) + ' 17 ' + (headX - 19) + ' 22 M' + (headX + 3) + ' 28 Q ' + (headX + 5) + ' 15 ' + (headX + 13) + ' 18" stroke="#d8b66e" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M47 53 Q 52 46 58 52" stroke="#f0d7a0" stroke-opacity=".65" stroke-width="2" fill="none"/>' +
    '</svg>';
}

function pageShell(content) {
  screenEl.innerHTML = content;
  updateHeader();
}

function metricCard(label, value, foot) {
  return '<div class="metric-card"><span class="metric-label">' + escapeHtml(label) + '</span><strong class="metric-value">' + escapeHtml(value) + '</strong><span class="metric-foot">' + escapeHtml(foot) + '</span></div>';
}

function athleteCard(item) {
  const team = club(item.clubId);
  return '<article class="athlete-card" role="button" tabindex="0" data-athlete="' + item.id + '">' +
    '<div class="athlete-top"><div class="portrait">' + portraitSVG(item) + '</div><div class="athlete-name"><h3>' + escapeHtml(item.name) + '</h3><p>' + escapeHtml(item.species) + ' · ' + escapeHtml(team.short) + '</p></div></div>' +
    '<div class="athlete-meta"><div class="rating"><strong>' + overviewRating(item) + '</strong><span>INDEX</span></div><span class="trait-chip">' + escapeHtml(item.trait) + '</span></div></article>';
}

function renderHome() {
  const athletes = allAthletes();
  const starts = state.events.length;
  const medals = Object.values(state.athleteCareer).reduce((sum, row) => sum + row.medals.gold + row.medals.silver + row.medals.bronze, 0);
  const leader = [...athletes].sort((a,b) => b.career.points - a.career.points || b.career.wins - a.career.wins)[0];
  const nextEvent = EVENTS.find((item) => !state.events.some((meet) => meet.eventId === item.id)) || EVENTS[state.events.length % EVENTS.length];
  const latest = state.news.slice(0,4);
  const topClub = [...CLUBS].sort((a,b) => (state.clubPoints[b.id] || 0) - (state.clubPoints[a.id] || 0))[0];
  const latestRows = latest.length ? latest.map((item) => '<div class="news-item"><strong>' + escapeHtml(item.headline) + '</strong><small>SEASON ' + item.season + ' · DAY ' + item.day + '</small></div>').join("") : '<div class="empty-state">The first sporting headline is waiting to be written.</div>';
  const rosterLead = ATHLETES.find((item) => item.id === leader.id);
  const heroAthlete = athlete(rosterLead.id);
  pageShell(
    '<div class="hero"><div class="hero-copy"><p class="eyebrow">THE WORLD OF MICRO-ATHLETICS</p><h2>Small athletes.<br><span>Major moments.</span></h2><p>Sixteen original competitors. Four ambitious clubs. Six disciplines. Follow every performance as the sporting world takes shape.</p><div class="button-row"><button class="button primary" data-action="go-competitions">Create a meet <span>→</span></button><button class="button subtle" data-action="go-career">Enter career mode</button></div></div><div class="hero-art"><div class="hero-track"><span></span><span></span><span></span><span></span><span></span></div><div class="hero-athlete">' + portraitSVG(heroAthlete) + '</div></div></div>' +
    '<div class="metric-grid">' +
      metricCard("Official meets",starts,"Recorded competition results") +
      metricCard("Medals awarded",medals,"Gold, silver and bronze") +
      metricCard("Current season",String(state.season).padStart(2,"0"),"Day " + state.day + " of 28") +
      metricCard("Club leader",topClub.short,(state.clubPoints[topClub.id] || 0) + " team points") +
    '</div>' +
    '<div class="dashboard-grid"><section class="panel"><div class="panel-head"><h3>Next on the programme</h3><a href="#" data-action="go-competitions">OPEN MEET CENTRE ↗</a></div><div class="meet-feature"><div class="event-symbol">' + (nextEvent.kind === "jump" ? "↗" : "≫") + '</div><div><h4>' + escapeHtml(nextEvent.name) + '</h4><p>' + escapeHtml(nextEvent.description) + '</p><p class="small dim">Sixteen available athletes · Seeded simulation</p></div></div><div class="button-row" style="margin-top:13px"><button class="button primary" data-action="go-competitions">Build competition field</button></div></section>' +
    '<section class="panel"><div class="panel-head"><h3>Federation newswire</h3><a href="#" data-nav="news">ALL NEWS ↗</a></div><div class="news-list">' + latestRows + '</div></section></div>' +
    '<div class="section-heading"><div><p class="eyebrow">FEATURED ATHLETE</p><h2>' + escapeHtml(leader.name) + '</h2><p>' + escapeHtml(leader.species) + ' · ' + escapeHtml(club(leader.clubId).name) + '</p></div><button class="button small-button" data-athlete="' + leader.id + '">View athlete file</button></div>' +
    '<div class="profile-head"><div class="profile-identity"><div class="portrait">' + portraitSVG(leader) + '</div><div><p class="eyebrow">CAREER POINTS LEADER</p><h2>' + escapeHtml(leader.name) + '</h2><p>' + escapeHtml(leader.bio) + '</p></div></div><div class="profile-aside"><div class="info-row"><span>Career points</span><strong>' + leader.career.points + '</strong></div><div class="info-row"><span>Wins</span><strong>' + leader.career.wins + '</strong></div><div class="info-row"><span>Podiums</span><strong>' + leader.career.podiums + '</strong></div><div class="info-row"><span>Primary trait</span><strong>' + escapeHtml(leader.trait) + '</strong></div></div></div>'
  );
}

function renderCareer() {
  const selected = athlete(selectedAthleteId);
  const history = state.trainingHistory.filter((item) => item.athleteId === selected.id).slice(0,5);
  const log = history.length ? history.map((item) => '<div class="info-row"><span>Season ' + item.season + ' · Day ' + item.day + ' · ' + escapeHtml(item.name) + '</span><strong>' + escapeHtml(item.note) + '</strong></div>').join("") : '<p class="muted small">Your training log will appear here after the first session.</p>';
  const trainingCards = Object.entries(TRAINING).map(([id,program]) => '<button class="training-card" data-training="' + id + '"><strong>' + escapeHtml(program.name) + '</strong><span>' + escapeHtml(program.description) + '</span><i>FATIGUE +' + program.fatigue + ' · TRAIN</i></button>').join("");
  pageShell(
    '<div class="section-heading" style="margin-top:0"><div><p class="eyebrow">CAREER MANAGEMENT</p><h2>Build the athlete. Build the legacy.</h2><p>Training is gradual. Fatigue and rest matter.</p></div><div class="field"><label for="career-athlete">ACTIVE ATHLETE</label><select id="career-athlete" class="control">' + ATHLETES.map((item) => '<option value="' + item.id + '"' + (item.id === selected.id ? " selected" : "") + '>' + escapeHtml(item.name) + '</option>').join("") + '</select></div></div>' +
    '<div class="profile-head"><div class="profile-identity"><div class="portrait">' + portraitSVG(selected) + '</div><div><p class="eyebrow">SEASON ' + state.season + ' · ' + escapeHtml(selected.stage.toUpperCase()) + '</p><h2>' + escapeHtml(selected.name) + '</h2><p>' + escapeHtml(selected.species) + ' · ' + escapeHtml(club(selected.clubId).short) + '</p><p class="profile-bio">' + escapeHtml(selected.objective) + '</p></div></div><div class="profile-aside"><div class="info-row"><span>Overall index</span><strong>' + overviewRating(selected) + '/100</strong></div><div class="info-row"><span>Potential</span><strong>' + selected.potential + '</strong></div><div class="info-row"><span>Morale</span><strong>' + Math.round(selected.morale) + '/100</strong></div><div class="info-row"><span>Experience</span><strong>' + selected.career.experience + ' XP</strong></div></div></div>' +
    '<div class="metric-grid">' +
      metricCard("Current fatigue",Math.round(selected.fatigue) + "%",selected.fatigue > 65 ? "High fatigue · recovery advised" : selected.fatigue > 35 ? "Moderate training load" : "Fresh training condition") +
      metricCard("Career starts",selected.career.starts,"Official recorded appearances") +
      metricCard("Career victories",selected.career.wins,"Competition wins") +
      metricCard("Development rate",selected.developmentRate.toFixed(2) + "×","Potential-informed growth") +
    '</div>' +
    '<div class="section-heading"><div><p class="eyebrow">TRAINING FACILITY</p><h2>Choose today&#39;s programme</h2><p>One session advances the sporting calendar by one day.</p></div><button class="button" data-action="rest">Rest & recover</button></div>' +
    '<div class="training-grid">' + trainingCards + '</div>' +
    '<div class="dashboard-grid"><section class="panel"><div class="panel-head"><h3>Development attributes</h3><span class="tag">15 PRIMARY STATS</span></div><div class="stat-list">' + STATS.map((stat) => '<div class="stat-row"><span>' + escapeHtml(stat) + '</span><div class="stat-track"><i style="width:' + selected.stats[stat] + '%"></i></div><strong>' + Math.round(selected.stats[stat]) + '</strong></div>').join("") + '</div></section><section class="panel"><div class="panel-head"><h3>Training history</h3><span class="dim small">LATEST 5</span></div>' + log + '</section></div>'
  );
}

function renderAthletes() {
  const filtered = allAthletes().filter((item) => (rosterSpecies === "all" || item.species === rosterSpecies) && (item.name.toLowerCase().includes(rosterSearch.toLowerCase()) || item.species.toLowerCase().includes(rosterSearch.toLowerCase()) || item.trait.toLowerCase().includes(rosterSearch.toLowerCase())));
  if (rosterSort === "rating") filtered.sort((a,b) => overviewRating(b) - overviewRating(a));
  if (rosterSort === "wins") filtered.sort((a,b) => b.career.wins - a.career.wins || overviewRating(b) - overviewRating(a));
  if (rosterSort === "species") filtered.sort((a,b) => a.species.localeCompare(b.species));
  pageShell(
    '<div class="section-heading" style="margin-top:0"><div><p class="eyebrow">OFFICIAL ATHLETE REGISTER</p><h2>Meet the competitors</h2><p>Sixteen athletes, fifteen attributes each. Select a competitor to open their full file.</p></div><span class="tag">16 REGISTERED ATHLETES</span></div>' +
    '<div class="toolbar"><div class="field search-field"><label for="roster-search">SEARCH THE ROSTER</label><input id="roster-search" class="control" type="search" placeholder="Name, species or trait…" value="' + escapeHtml(rosterSearch) + '"></div><div class="field"><label for="roster-species">SPECIES</label><select id="roster-species" class="control"><option value="all">All species</option>' + [...new Set(ATHLETES.map((item) => item.species))].sort().map((species) => '<option value="' + escapeHtml(species) + '"' + (rosterSpecies === species ? " selected" : "") + '>' + escapeHtml(species) + '</option>').join("") + '</select></div><div class="field"><label for="roster-sort">SORT BY</label><select id="roster-sort" class="control"><option value="rating"' + (rosterSort === "rating" ? " selected" : "") + '>Overview index</option><option value="wins"' + (rosterSort === "wins" ? " selected" : "") + '>Career victories</option><option value="species"' + (rosterSort === "species" ? " selected" : "") + '>Species</option></select></div></div>' +
    '<p id="roster-count" class="muted small">' + filtered.length + ' athletes found</p><div id="athlete-grid" class="athlete-grid">' + filtered.map(athleteCard).join("") + '</div>'
  );
}

function renderProfile(id) {
  const item = athlete(id);
  if (!item) { page = "athletes"; return renderAthletes(); }
  const recent = state.events.filter((meet) => meet.results.some((result) => result.athleteId === id)).slice(0,5);
  const pb = state.personalBests[id] || {};
  const historyHtml = recent.length ? recent.map((meet) => {
    const result = meet.results.find((entry) => entry.athleteId === id);
    return '<div class="info-row"><span>' + escapeHtml(meet.eventName) + ' · S' + meet.season + ' D' + meet.day + '</span><strong>' + escapeHtml(formatPerformance(meet.eventId,result)) + ' · #' + result.position + '</strong></div>';
  }).join("") : '<p class="muted small">No official competition starts yet.</p>';
  const recordsHtml = EVENTS.map((event) => '<div class="info-row"><span>' + escapeHtml(event.name) + '</span><strong>' + (pb[event.id] ? escapeHtml(formatPerformance(event.id,pb[event.id])) : "—") + '</strong></div>').join("");
  pageShell(
    '<div class="button-row"><button class="button small-button" data-action="back-athletes">← All athletes</button><button class="button small-button" data-action="select-career-athlete">Set as career athlete</button></div>' +
    '<div class="profile-head"><div class="profile-identity"><div class="portrait">' + portraitSVG(item) + '</div><div><p class="eyebrow">' + escapeHtml(item.stage.toUpperCase()) + ' · ' + escapeHtml(item.habitat) + '</p><h2>' + escapeHtml(item.name) + '</h2><p>' + escapeHtml(item.species) + ' · ' + escapeHtml(club(item.clubId).name) + '</p><span class="trait-chip">' + escapeHtml(item.trait) + '</span></div></div><div class="profile-aside"><div class="info-row"><span>Overview index</span><strong>' + overviewRating(item) + '</strong></div><div class="info-row"><span>Potential</span><strong>' + item.potential + '</strong></div><div class="info-row"><span>Career wins</span><strong>' + item.career.wins + '</strong></div><div class="info-row"><span>Podiums</span><strong>' + item.career.podiums + '</strong></div><div class="info-row"><span>Career points</span><strong>' + item.career.points + '</strong></div></div></div>' +
    '<div class="profile-detail-grid"><section class="panel"><div class="panel-head"><h3>Primary attributes</h3><span class="tag">15 / 15</span></div><div class="stat-list">' + STATS.map((stat) => '<div class="stat-row"><span>' + escapeHtml(stat) + '</span><div class="stat-track"><i style="width:' + item.stats[stat] + '%"></i></div><strong>' + Math.round(item.stats[stat]) + '</strong></div>').join("") + '</div></section><section class="panel"><div class="panel-head"><h3>Personal bests</h3><span class="dim small">OFFICIAL MARKS</span></div>' + recordsHtml + '</section></div>' +
    '<div class="dashboard-grid"><section class="panel"><div class="panel-head"><h3>Athlete biography</h3><span class="trait-chip">' + escapeHtml(item.secondTrait) + '</span></div><p class="profile-bio">' + escapeHtml(item.bio) + '</p><div class="divider"></div><div class="info-row"><span>Preferred disciplines</span><strong>' + item.preferredEvents.map((eventId) => escapeHtml(EVENT_NAMES[eventId])).join(", ") + '</strong></div><div class="info-row"><span>Career objective</span><strong>' + escapeHtml(item.objective) + '</strong></div><div class="info-row"><span>Primary rival</span><strong>' + escapeHtml(athleteData(item.rivalId)?.name || "None recorded") + '</strong></div></section><section class="panel"><div class="panel-head"><h3>Recent performances</h3><span class="dim small">LATEST FIVE</span></div>' + historyHtml + '</section></div>'
  );
}

function renderCompetitions() {
  const eventCards = EVENTS.map((event) => '<article class="event-card' + (event.id === selectedEventId ? " selected" : "") + '"><div class="event-card-top"><span class="tag">' + escapeHtml(event.category) + '</span><span class="dim small">' + (event.kind === "run" ? event.distance + "cm" : "ATTEMPT FORMAT") + '</span></div><h3>' + escapeHtml(event.name) + '</h3><p>' + escapeHtml(event.description) + '</p><button class="button small-button" data-select-event="' + event.id + '">' + (event.id === selectedEventId ? "Selected ✓" : "Choose event") + '</button></article>').join("");
  const entrants = allAthletes().map((item) => '<label class="participant"><input type="checkbox" class="participant-check" value="' + item.id + '"' + (fieldIds.includes(item.id) ? " checked" : "") + '><span>' + escapeHtml(item.name) + '</span></label>').join("");
  const lastMeet = state.events[0];
  pageShell(
    '<div class="section-heading" style="margin-top:0"><div><p class="eyebrow">QUICK MEET BUILDER</p><h2>Set the start list</h2><p>Choose a discipline, select your field and run an official seeded simulation.</p></div><span class="tag">2–16 ATHLETES</span></div>' +
    '<div class="event-grid">' + eventCards + '</div>' +
    '<div class="dashboard-grid"><section class="panel"><div class="panel-head"><h3>Entry list</h3><span class="dim small" id="entry-count">' + fieldIds.length + ' SELECTED</span></div><div class="button-row" style="margin-bottom:10px"><button class="button small-button" data-action="select-all">Select all 16</button><button class="button small-button subtle" data-action="select-favourites">Select event specialists</button><button class="button small-button subtle" data-action="clear-field">Clear field</button></div><div class="participant-list">' + entrants + '</div></section>' +
    '<section class="panel"><div class="panel-head"><h3>Competition conditions</h3><span class="tag">SEEDED ENGINE</span></div><div class="field"><label for="surface-select">TRACK / TAKE-OFF SURFACE</label><select class="control" id="surface-select"><option value="standard"' + (state.settings.surface === "standard" ? " selected" : "") + '>Standard conditions</option><option value="firm"' + (state.settings.surface === "firm" ? " selected" : "") + '>Firm surface</option><option value="soft"' + (state.settings.surface === "soft" ? " selected" : "") + '>Soft surface</option></select></div><div class="field" style="margin-top:11px"><label for="seed-value">RANDOM SEED</label><input class="control" id="seed-value" type="number" value="' + state.nextSeed + '"></div><p class="muted small" style="margin:12px 0">The same event, field, athlete condition and seed reproduce the same official performances.</p><button class="button primary" style="width:100%" data-action="start-meet">Start competition →</button></section></div>' +
    '<div class="section-heading"><div><p class="eyebrow">COMPETITION ARCHIVE</p><h2>Recent official meets</h2></div></div>' +
    (state.events.length ? '<section class="panel"><table class="mini-table"><thead><tr><th>EVENT</th><th>WINNER</th><th>BEST RESULT</th><th>FIELD</th></tr></thead><tbody>' + state.events.slice(0,8).map((meet) => '<tr><td>' + escapeHtml(meet.eventName) + '</td><td>' + escapeHtml(athleteData(meet.winnerId)?.name || "—") + '</td><td>' + escapeHtml(formatPerformance(meet.eventId,meet.results[0])) + '</td><td>' + meet.results.length + '</td></tr>').join("") + '</tbody></table></section>' : '<div class="empty-state">No official meets have been recorded yet. Build the first start list above.</div>')
  );
}

function formatRaceClock(value) {
  const safe = Math.max(0,value || 0);
  return safe.toFixed(2) + "s";
}

function resultsTable(meet) {
  const isRun = meet.kind === "run";
  return '<table class="results-table"><thead><tr><th>POS</th><th>ATHLETE</th><th>' + (isRun ? "OFFICIAL TIME" : "BEST PERFORMANCE") + '</th><th>POINTS</th></tr></thead><tbody>' + meet.results.map((result) => '<tr><td>' + (result.medal ? '<span class="medal">' + (result.medal === "gold" ? "1" : result.medal === "silver" ? "2" : "3") + ' · ' + result.medal.toUpperCase() + '</span>' : result.position) + '</td><td>' + escapeHtml(athleteData(result.athleteId)?.name || "—") + '</td><td>' + escapeHtml(formatPerformance(meet.eventId,result)) + '</td><td>' + result.points + '</td></tr>').join("") + '</tbody></table>';
}

function interviewText(meet, result) {
  const item = athleteData(result.athleteId);
  const rival = athleteData(item.rivalId);
  const rivalResult = meet.results.find((entry) => entry.athleteId === item.rivalId);
  const rivalPhrase = rivalResult ? (result.position < rivalResult.position ? "I finished ahead of " + rival.name + " today." : "I know " + rival.name + " got the better of me this time.") : "I focused on my own performance.";
  if (result.position === 1) {
    return "The work behind this matters as much as the result. " + rivalPhrase + " We'll enjoy the win, then get back to training.";
  }
  if (result.position <= 3) {
    return "A podium is a strong step, but there is more in the tank. " + rivalPhrase + " The next competition is already on my mind.";
  }
  if (result.performance >= 80) {
    return "I didn't reach the podium, but the performance had real quality. " + rivalPhrase + " I can build on that.";
  }
  return "That wasn't the performance I prepared for. " + rivalPhrase + " I'll review it with the coach and move on.";
}

function attemptsMarkup(result, eventId) {
  if (eventId === "longJump") {
    return '<div class="attempt-grid">' + result.attempts.map((attempt) => '<div class="attempt-card"><h4>ATTEMPT ' + attempt.attempt + '</h4><div class="attempt"><span>Mark</span><strong>' + (attempt.foul ? "FOUL" : attempt.mark.toFixed(2) + "cm") + '</strong></div></div>').join("") + '</div>';
  }
  return '<div class="attempt-grid">' + result.attempts.map((attempt,index) => '<div class="attempt-card"><h4>' + attempt.height.toFixed(1) + 'cm · TRY ' + attempt.attempt + '</h4><div class="attempt"><span>Clearance</span><strong>' + (attempt.clear ? "CLEAR" : "MISS") + '</strong></div></div>').join("") + '</div>';
}

function renderBroadcast() {
  const meet = state.events.find((item) => item.id === activeMeetId) || state.events[0];
  if (!meet) { page = "competitions"; return renderCompetitions(); }
  const winner = athleteData(meet.winnerId);
  const isRun = meet.kind === "run";
  const lanes = isRun ? '<div id="race-lanes">' + meet.results.map((result) => '<div class="lane" data-lane="' + result.athleteId + '"><span class="lane-rank">' + result.position + '</span><span class="lane-name">' + escapeHtml(athleteData(result.athleteId)?.name || "Athlete") + '</span><div class="lane-rail"><span class="runner" id="runner-' + result.athleteId + '">IO</span></div><span class="lane-time" id="lane-time-' + result.athleteId + '">0.0cm</span></div>').join("") + '</div>' : "";
  const jumps = !isRun ? '<div class="dashboard-grid"><section class="panel"><div class="panel-head"><h3>Official attempt sheets</h3><span class="tag">ALL ATTEMPTS</span></div>' + meet.results.map((result) => '<div style="margin-bottom:14px"><div class="info-row"><strong>' + escapeHtml(athleteData(result.athleteId)?.name || "Athlete") + '</strong><strong>' + escapeHtml(formatPerformance(meet.eventId,result)) + '</strong></div>' + attemptsMarkup(result,meet.eventId) + '</div>').join("") + '</section><section class="panel"><div class="panel-head"><h3>Final standings</h3></div>' + resultsTable(meet) + '</section></div>' : "";
  const interviews = meet.results.slice(0,3).map((result) => '<div class="news-item"><strong>' + escapeHtml(athleteData(result.athleteId)?.name || "Athlete") + ' · ' + (result.position === 1 ? "WINNER" : result.medal.toUpperCase()) + '</strong><small>“' + escapeHtml(interviewText(meet,result)) + '”</small></div>').join("");
  pageShell(
    '<div class="broadcast-head"><div class="broadcast-title"><p class="eyebrow">OFFICIAL RESULTS · SEASON ' + meet.season + ' DAY ' + meet.day + '</p><h2>' + escapeHtml(meet.eventName) + '</h2><p>' + meet.results.length + ' athletes · Seed ' + meet.seed + ' · ' + escapeHtml(meet.conditions.surface || "standard") + ' conditions</p></div><button class="button small-button" data-action="back-meets">← Competition centre</button></div>' +
    (isRun ? '<section class="race-track"><div class="track-header"><span>LIVE TRACK SIMULATION</span><span id="race-status">READY FOR START</span></div>' + lanes + '</section><div class="race-controls"><strong id="race-clock" class="clock">0.00s</strong><button class="button primary" data-action="play-race">Start broadcast</button><button class="button" data-action="speed-race">Speed 1×</button><button class="button" data-action="replay-race">Replay</button><button class="button" data-action="skip-race">Skip to results</button></div><div id="race-commentary" class="panel small muted">The official split times are locked. Start the broadcast to watch the calculated performances.</div><section id="official-results" class="panel" style="display:none;margin-top:14px"><div class="panel-head"><h3>Official results</h3><span class="tag">CONFIRMED</span></div>' + resultsTable(meet) + '</section>' : jumps) +
    '<div class="dashboard-grid"><section class="panel"><div class="panel-head"><h3>Mixed zone interviews</h3><span class="dim small">RESULT-BASED</span></div><div class="news-list">' + interviews + '</div></section><section class="panel"><div class="panel-head"><h3>Meet summary</h3></div><div class="info-row"><span>Champion</span><strong>' + escapeHtml(winner.name) + '</strong></div><div class="info-row"><span>Club</span><strong>' + escapeHtml(club(winner.clubId).name) + '</strong></div><div class="info-row"><span>Winning performance</span><strong>' + escapeHtml(formatPerformance(meet.eventId,meet.results[0])) + '</strong></div><div class="info-row"><span>Competition points</span><strong>' + meet.results[0].points + '</strong></div><div class="info-row"><span>Records broken</span><strong>' + meet.recordBreaks.length + '</strong></div></section></div>'
  );
  if (isRun) {
    playback = {time:0,speed:1,playing:false,last:0,duration:Math.max(...meet.results.map((result) => result.time))};
    updateRaceFrame(meet);
  }
}

function currentRaceOrder(meet, elapsed) {
  return meet.results.map((result) => ({result,progress:progressAt(result,elapsed)})).sort((a,b) => b.progress - a.progress || a.result.time - b.result.time);
}

function updateRaceFrame(meet) {
  if (!playback) return;
  const order = currentRaceOrder(meet,playback.time);
  const lanes = document.getElementById("race-lanes");
  if (!lanes) return;
  for (let index = 0; index < order.length; index += 1) {
    const item = order[index];
    const id = item.result.athleteId;
    const row = lanes.querySelector('[data-lane="' + id + '"]');
    const runner = document.getElementById("runner-" + id);
    const timeLabel = document.getElementById("lane-time-" + id);
    if (!row || !runner || !timeLabel) continue;
    row.querySelector(".lane-rank").textContent = index + 1;
    runner.style.left = item.progress + "%";
    const finished = playback.time >= item.result.time;
    timeLabel.textContent = finished ? formatRaceClock(item.result.time) : item.progress.toFixed(1) + "cm";
    lanes.appendChild(row);
  }
  document.getElementById("race-clock").textContent = formatRaceClock(playback.time);
  const finished = playback.time >= playback.duration;
  document.getElementById("race-status").textContent = finished ? "OFFICIAL FINISH" : playback.playing ? "RACE IN PROGRESS" : "BROADCAST PAUSED";
  const commentary = document.getElementById("race-commentary");
  if (commentary) commentary.textContent = finished ? "The field is home. The animated race has reached the same split-time results stored in the official standings." : playback.time === 0 ? "Athletes are on their marks. Start the broadcast when ready." : "Live positions are interpolated from each athlete's official segment times.";
  const resultsEl = document.getElementById("official-results");
  if (resultsEl) resultsEl.style.display = finished ? "block" : "none";
}

function stopPlayback() {
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = null;
  if (playback) playback.playing = false;
}

function raceFrame(timestamp) {
  if (!playback || !playback.playing) return;
  if (!playback.last) playback.last = timestamp;
  const delta = Math.min(0.05,(timestamp - playback.last) / 1000);
  playback.last = timestamp;
  playback.time = Math.min(playback.duration,playback.time + delta * playback.speed);
  const meet = state.events.find((item) => item.id === activeMeetId) || state.events[0];
  updateRaceFrame(meet);
  if (playback.time >= playback.duration) {
    playback.playing = false;
    frameId = null;
    return;
  }
  frameId = requestAnimationFrame(raceFrame);
}

function toggleRace() {
  if (!playback) return;
  if (playback.time >= playback.duration) playback.time = 0;
  playback.playing = !playback.playing;
  playback.last = 0;
  const button = document.querySelector('[data-action="play-race"]');
  if (button) button.textContent = playback.playing ? "Pause broadcast" : playback.time > 0 ? "Resume broadcast" : "Start broadcast";
  if (playback.playing) frameId = requestAnimationFrame(raceFrame);
  else if (frameId !== null) cancelAnimationFrame(frameId);
  updateRaceFrame(state.events.find((item) => item.id === activeMeetId) || state.events[0]);
}

function renderClubs() {
  const sorted = [...CLUBS].sort((a,b) => (state.clubPoints[b.id] || 0) - (state.clubPoints[a.id] || 0));
  const cards = sorted.map((team,index) => {
    const members = team.athleteIds.map((id) => athlete(id));
    return '<article class="club-card"><div class="club-banner" style="background:' + team.colour + '"></div><div class="club-body"><div class="panel-head"><span class="tag">RANK ' + (index + 1) + '</span><strong style="color:' + team.colour + ';font-family:Barlow Condensed;font-size:24px">' + escapeHtml(team.short) + '</strong></div><h3>' + escapeHtml(team.name) + '</h3><p>' + escapeHtml(team.description) + '</p><div class="info-row"><span>Home habitat</span><strong>' + escapeHtml(team.habitat) + '</strong></div><div class="info-row"><span>Club points</span><strong>' + (state.clubPoints[team.id] || 0) + '</strong></div><div class="info-row"><span>Motto</span><strong>' + escapeHtml(team.motto) + '</strong></div><div class="club-roster">' + members.map((item) => '<div class="club-athlete"><div class="portrait">' + portraitSVG(item) + '</div><span>' + escapeHtml(item.name) + '</span></div>').join("") + '</div></div></article>';
  }).join("");
  pageShell('<div class="section-heading" style="margin-top:0"><div><p class="eyebrow">FOUR FOUNDING ORGANISATIONS</p><h2>Club championship table</h2><p>Team points are earned from actual meet results, not reputation bonuses.</p></div><span class="tag">4 CLUBS · 4 ATHLETES EACH</span></div><div class="club-grid">' + cards + '</div>');
}

function renderRankings() {
  const sorted = allAthletes().sort((a,b) => b.career.points - a.career.points || b.career.wins - a.career.wins || overviewRating(b) - overviewRating(a));
  const eventId = document.getElementById("ranking-event")?.value || "dash100";
  const eventRows = allAthletes().filter((item) => state.personalBests[item.id]?.[eventId]).sort((a,b) => {
    const av = state.personalBests[a.id][eventId].metric;
    const bv = state.personalBests[b.id][eventId].metric;
    return eventId === "longJump" || eventId === "highJump" ? bv - av : av - bv;
  });
  pageShell('<div class="section-heading" style="margin-top:0"><div><p class="eyebrow">FEDERATION PERFORMANCE LISTS</p><h2>Career points & event rankings</h2><p>Career positions reflect official results. Event lists use recorded personal bests.</p></div></div><section class="panel"><div class="panel-head"><h3>Overall career ranking</h3><span class="tag">CAREER POINTS</span></div><table class="results-table"><thead><tr><th>RANK</th><th>ATHLETE</th><th>CLUB</th><th>POINTS</th><th>WINS</th><th>MEDALS</th></tr></thead><tbody>' + sorted.map((item,index) => '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(item.name) + '</td><td>' + escapeHtml(club(item.clubId).short) + '</td><td>' + item.career.points + '</td><td>' + item.career.wins + '</td><td>' + (item.career.medals.gold + item.career.medals.silver + item.career.medals.bronze) + '</td></tr>').join("") + '</tbody></table></section><section class="panel" style="margin-top:14px"><div class="panel-head"><h3>Event personal-best list</h3><div class="field"><select id="ranking-event" class="control">' + EVENTS.map((event) => '<option value="' + event.id + '"' + (event.id === eventId ? " selected" : "") + '>' + escapeHtml(event.name) + '</option>').join("") + '</select></div></div>' + (eventRows.length ? '<table class="mini-table"><thead><tr><th>RANK</th><th>ATHLETE</th><th>BEST</th></tr></thead><tbody>' + eventRows.map((item,index) => '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(item.name) + '</td><td>' + escapeHtml(formatPerformance(eventId,state.personalBests[item.id][eventId])) + '</td></tr>').join("") + '</tbody></table>' : '<div class="empty-state">No official marks recorded for this event yet.</div>') + '</section>');
}

function renderRecords() {
  const rows = EVENTS.map((event) => {
    const record = state.records[event.id];
    return '<tr><td>' + escapeHtml(event.name) + '</td><td>' + (record ? escapeHtml(athleteData(record.athleteId)?.name || "—") : "Awaiting first mark") + '</td><td>' + (record ? escapeHtml(formatPerformance(event.id,record)) : "—") + '</td><td>' + (record ? 'S' + record.season + ' · D' + record.day : "—") + '</td></tr>';
  }).join("");
  const bestAthletes = allAthletes().sort((a,b) => (b.career.medals.gold - a.career.medals.gold) || (b.career.medals.silver - a.career.medals.silver) || (b.career.medals.bronze - a.career.medals.bronze)).slice(0,8);
  const history = state.recordHistory.length ? '<section class="panel" style="margin-top:14px"><div class="panel-head"><h3>Previous record holders</h3><span class="dim small">RETAINED HISTORY</span></div><table class="mini-table"><thead><tr><th>EVENT</th><th>PREVIOUS HOLDER</th><th>MARK</th><th>REPLACED BY</th></tr></thead><tbody>' + state.recordHistory.map((entry) => '<tr><td>' + escapeHtml(EVENT_NAMES[entry.eventId] || entry.eventId) + '</td><td>' + escapeHtml(athleteData(entry.athleteId)?.name || "—") + '</td><td>' + escapeHtml(formatPerformance(entry.eventId,{metric:entry.metric,time:entry.metric,bestMark:entry.metric,bestHeight:entry.metric})) + '</td><td>' + escapeHtml(athleteData(entry.replacedBy)?.name || "—") + '</td></tr>').join("") + '</tbody></table></section>' : '';
  pageShell('<div class="section-heading" style="margin-top:0"><div><p class="eyebrow">OFFICIAL HISTORICAL ARCHIVE</p><h2>Records are made on the track</h2><p>Records are established and updated only by actual simulated competition results.</p></div><span class="tag">LIVE DATABASE</span></div><section class="panel"><div class="panel-head"><h3>Event records</h3><span class="dim small">BEST VERIFIED RESULT</span></div><table class="results-table"><thead><tr><th>DISCIPLINE</th><th>RECORD HOLDER</th><th>PERFORMANCE</th><th>ESTABLISHED</th></tr></thead><tbody>' + rows + '</tbody></table></section>' + history + '<section class="panel" style="margin-top:14px"><div class="panel-head"><h3>Most decorated athletes</h3></div><table class="mini-table"><thead><tr><th>ATHLETE</th><th>GOLD</th><th>SILVER</th><th>BRONZE</th></tr></thead><tbody>' + bestAthletes.map((item) => '<tr><td>' + escapeHtml(item.name) + '</td><td>' + item.career.medals.gold + '</td><td>' + item.career.medals.silver + '</td><td>' + item.career.medals.bronze + '</td></tr>').join("") + '</tbody></table></section>');
}

function renderNews() {
  pageShell('<div class="section-heading" style="margin-top:0"><div><p class="eyebrow">MICRO-ATHLETICS MEDIA DESK</p><h2>Sports news</h2><p>Headlines are generated from recorded training, competition and season events.</p></div></div>' + (state.news.length ? state.news.map((item) => '<article class="news-card"><small>SEASON ' + item.season + ' · DAY ' + item.day + ' · ' + escapeHtml(item.type.toUpperCase()) + '</small><h3>' + escapeHtml(item.headline) + '</h3><p>' + escapeHtml(item.body) + '</p></article>').join("") : '<div class="empty-state">There are no stories to report yet.</div>'));
}

function renderSettings() {
  pageShell('<div class="section-heading" style="margin-top:0"><div><p class="eyebrow">SAVE FILE MANAGEMENT</p><h2>Your sporting universe, safely stored</h2><p>Career data stays in this browser. Export a copy before clearing browser data.</p></div><span class="tag">SAVE FORMAT V2</span></div><div class="settings-grid"><section class="settings-card"><h3>Export career</h3><p>Download the complete roster development, results, records, news and season history as a JSON save file.</p><button class="button primary" data-action="export-save">Export save file</button></section><section class="settings-card"><h3>Import career</h3><p>Restore a previously exported Insect Olympics V2 save file in this browser.</p><button class="button" data-action="import-save">Choose save file</button></section><section class="settings-card"><h3>Competition conditions</h3><p>Choose the default surface used when building a quick meet.</p><select id="settings-surface" class="control"><option value="standard"' + (state.settings.surface === "standard" ? " selected" : "") + '>Standard surface</option><option value="firm"' + (state.settings.surface === "firm" ? " selected" : "") + '>Firm surface</option><option value="soft"' + (state.settings.surface === "soft" ? " selected" : "") + '>Soft surface</option></select></section><section class="settings-card"><h3>Start a new career</h3><p>This clears the V2 game save in this browser. The earlier V1 save, if present, is kept separately.</p><button class="button danger" data-action="reset-career">Reset career</button></section></div><div class="panel" style="margin-top:14px"><div class="panel-head"><h3>Save integrity</h3><span class="tag">BROWSER LOCAL STORAGE</span></div><div class="info-row"><span>Schema version</span><strong>' + state.schemaVersion + '</strong></div><div class="info-row"><span>Recorded competitions</span><strong>' + state.events.length + '</strong></div><div class="info-row"><span>Training records</span><strong>' + state.trainingHistory.length + '</strong></div><div class="info-row"><span>News entries</span><strong>' + state.news.length + '</strong></div><div class="info-row"><span>Legacy V1 save</span><strong>' + (state.legacyNotice ? "Preserved separately" : "Not detected") + '</strong></div></div>');
}

function render() {
  stopPlayback();
  if (page === "home") return renderHome();
  if (page === "career") return renderCareer();
  if (page === "competitions") return renderCompetitions();
  if (page === "broadcast") return renderBroadcast();
  if (page === "athletes") return renderAthletes();
  if (page === "profile") return renderProfile(selectedAthleteId);
  if (page === "clubs") return renderClubs();
  if (page === "rankings") return renderRankings();
  if (page === "records") return renderRecords();
  if (page === "news") return renderNews();
  if (page === "settings") return renderSettings();
  page = "home";
  return renderHome();
}

function pushNews(headline, body, type) {
  state.news.unshift({headline,body,day:state.day,season:state.season,type:type || "competition"});
  state.news = state.news.slice(0,150);
}

function advanceDay() {
  state.day += 1;
  if (state.day <= 28) return;
  const champion = [...ATHLETES].sort((a,b) => (state.athleteCareer[b.id]?.seasonPoints || 0) - (state.athleteCareer[a.id]?.seasonPoints || 0))[0];
  state.seasonHistory.unshift({season:state.season,championId:champion.id,points:state.athleteCareer[champion.id].seasonPoints || 0,meets:state.events.filter((meet) => meet.season === state.season).length});
  state.seasonHistory = state.seasonHistory.slice(0,20);
  state.season += 1;
  state.day = 1;
  for (const id of Object.keys(state.athleteCareer)) state.athleteCareer[id].seasonPoints = 0;
  for (const id of Object.keys(state.clubPoints)) state.clubPoints[id] = 0;
  pushNews("Season " + (state.season - 1) + " closed",champion.name + " finished top of the career points table. A new season begins with rankings reset for the title race.","season");
}

function trainAthlete(programId) {
  const program = TRAINING[programId];
  const source = athlete(selectedAthleteId);
  if (!program || !source) return;
  const fatigue = source.fatigue;
  const effectiveness = fatigue >= 70 ? 0.32 : fatigue >= 50 ? 0.58 : fatigue >= 30 ? 0.82 : 1;
  const potentialFactor = 0.72 + source.potential / 350;
  const changes = [];
  const bonuses = state.development[source.id] || (state.development[source.id] = {});
  for (const [stat, amount] of Object.entries(program.stats)) {
    const before = source.stats[stat];
    const cap = Math.min(100,source.potential + 6);
    const gain = Math.max(0,Math.min(cap - before,amount * effectiveness * potentialFactor * source.developmentRate));
    if (gain > 0.005) {
      bonuses[stat] = Number(((bonuses[stat] || 0) + gain).toFixed(3));
      changes.push(stat + " +" + gain.toFixed(2));
    }
  }
  state.fatigue[source.id] = Math.min(100,fatigue + program.fatigue);
  state.morale[source.id] = Math.min(100,source.morale + (effectiveness > 0.7 ? 1.5 : 0.3));
  state.athleteCareer[source.id].experience += 2;
  const note = changes.length ? changes.slice(0,3).join(" · ") : "Recovery-limited session";
  state.trainingHistory.unshift({athleteId:source.id,name:program.name,note,day:state.day,season:state.season});
  state.trainingHistory = state.trainingHistory.slice(0,250);
  pushNews(source.name + " completes " + program.name.toLowerCase(),note + ". Current fatigue is " + Math.round(state.fatigue[source.id]) + "%. Training gains were adjusted for fatigue and potential.","training");
  advanceDay();
  saveState();
  render();
  notify(source.name + " completed a training session.");
}

function restAthlete() {
  const source = athlete(selectedAthleteId);
  if (!source) return;
  const reduction = 12 + source.stats.Recovery * 0.17;
  state.fatigue[source.id] = Math.max(0,source.fatigue - reduction);
  state.morale[source.id] = Math.min(100,source.morale + 3);
  state.athleteCareer[source.id].experience += 1;
  state.trainingHistory.unshift({athleteId:source.id,name:"Rest & recovery",note:"Fatigue -" + reduction.toFixed(1) + "%",day:state.day,season:state.season});
  state.trainingHistory = state.trainingHistory.slice(0,250);
  pushNews(source.name + " takes a recovery day","Fatigue reduced by " + reduction.toFixed(1) + "%. Recovery is part of the training cycle.","training");
  advanceDay();
  saveState();
  render();
  notify("Recovery complete. Training load reduced.");
}

function isBetterMark(eventId, candidate, previous) {
  if (!previous) return true;
  return eventId === "longJump" || eventId === "highJump" ? candidate.metric > previous.metric : candidate.metric < previous.metric;
}

function startMeet() {
  const entrants = [...document.querySelectorAll(".participant-check:checked")].map((input) => athlete(input.value)).filter(Boolean);
  if (entrants.length < 2) { notify("Select at least two athletes to start a meet."); return; }
  const seedInput = document.getElementById("seed-value");
  const requestedSeed = Number(seedInput?.value);
  const seed = Number.isFinite(requestedSeed) && requestedSeed >= 0 ? Math.floor(requestedSeed) : state.nextSeed;
  const surface = document.getElementById("surface-select")?.value || state.settings.surface || "standard";
  const meet = simulateEvent(selectedEventId,entrants,seed,{surface});
  const recordBreaks = [];
  meet.season = state.season;
  meet.day = state.day;
  meet.recordBreaks = recordBreaks;
  for (const result of meet.results) {
    const item = athlete(result.athleteId);
    const row = state.athleteCareer[result.athleteId];
    row.starts += 1;
    row.experience += 4;
    row.points += result.points;
    row.seasonPoints = (row.seasonPoints || 0) + result.points;
    if (result.position === 1) row.wins += 1;
    if (result.position <= 3) row.podiums += 1;
    if (result.medal) row.medals[result.medal] += 1;
    state.fatigue[result.athleteId] = Math.min(100,(state.fatigue[result.athleteId] || 0) + (meet.kind === "run" ? 13 : 9));
    const previousPB = state.personalBests[result.athleteId][meet.eventId];
    if (isBetterMark(meet.eventId,result,previousPB)) {
      state.personalBests[result.athleteId][meet.eventId] = {...result};
    }
    const confidenceShift = result.position === 1 ? 4 : result.position <= 3 ? 2 : result.performance < 55 ? -1 : 0.25;
    state.confidence[result.athleteId] = Math.max(35,Math.min(98,(state.confidence[result.athleteId] || 68) + confidenceShift));
    state.morale[result.athleteId] = Math.max(35,Math.min(100,(state.morale[result.athleteId] || 70) + confidenceShift * 0.5));
    if (result.position <= 8) state.clubPoints[item.clubId] = (state.clubPoints[item.clubId] || 0) + result.points;
    const previousRecord = state.records[meet.eventId];
    if (isBetterMark(meet.eventId,result,previousRecord)) {
      if (previousRecord) {
        recordBreaks.push({athleteId:result.athleteId,previousHolderId:previousRecord.athleteId,previousMetric:previousRecord.metric});
        state.recordHistory.unshift({eventId:meet.eventId,athleteId:previousRecord.athleteId,metric:previousRecord.metric,season:previousRecord.season,day:previousRecord.day,replacedBy:result.athleteId,replacedSeason:state.season,replacedDay:state.day});
        state.recordHistory = state.recordHistory.slice(0,100);
      }
      state.records[meet.eventId] = {...result,athleteId:result.athleteId,season:state.season,day:state.day};
    }
  }
  const first = meet.results[0];
  const second = meet.results[1];
  const winner = athleteData(first.athleteId);
  const runnerUp = athleteData(second.athleteId);
  pushNews(winner.name + " wins the " + meet.eventName,formatPerformance(meet.eventId,first) + " secured first place in a field of " + entrants.length + ". " + runnerUp.name + " finished second.","competition");
  if (recordBreaks.length) {
    const latestBreak = recordBreaks[recordBreaks.length - 1];
    const holder = athleteData(latestBreak.athleteId);
    const formerHolder = athleteData(latestBreak.previousHolderId);
    const recordResult = meet.results.find((result) => result.athleteId === latestBreak.athleteId);
    pushNews("A new " + meet.eventName + " record",holder.name + " moved the official mark to " + formatPerformance(meet.eventId,recordResult) + ", replacing " + formerHolder.name + " as record holder. The previous mark is retained in the archive.","record");
  }
  const pair = [first.athleteId,second.athleteId].sort().join("|");
  const closeMargin = meet.kind === "run" ? Math.abs(first.metric - second.metric) / Math.max(first.metric,second.metric) < 0.035 : Math.abs(first.metric - second.metric) < 2.5;
  if (closeMargin) {
    state.rivalries[pair] = (state.rivalries[pair] || 0) + 1;
    if (state.rivalries[pair] === 2 || state.rivalries[pair] === 5) {
      pushNews("A rivalry is taking shape",winner.name + " and " + runnerUp.name + " have produced another close head-to-head result. Their rivalry is now at level " + state.rivalries[pair] + ".","rivalry");
    }
  }
  state.nextSeed = seed + 1;
  state.settings.surface = surface;
  state.events.unshift(meet);
  state.events = state.events.slice(0,250);
  advanceDay();
  activeMeetId = meet.id;
  selectedEventId = meet.eventId;
  page = "broadcast";
  saveState();
  render();
}

function selectEvent(eventId) {
  if (!EVENTS.some((event) => event.id === eventId)) return;
  selectedEventId = eventId;
  const preferred = ATHLETES.filter((item) => item.preferredEvents.includes(eventId)).map((item) => item.id);
  fieldIds = ATHLETES.map((item) => item.id);
  renderCompetitions();
}

function exportSave() {
  const data = JSON.stringify(state,null,2);
  const url = URL.createObjectURL(new Blob([data],{type:"application/json"}));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "insect-olympics-career-v2.json";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  notify("Career save exported.");
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isFiniteInRange(value, minimum = 0, maximum = Number.MAX_SAFE_INTEGER) {
  return Number.isFinite(value) && value >= minimum && value <= maximum;
}

function validateImport(candidate) {
  if (!isRecord(candidate) || candidate.schemaVersion !== 2) return false;
  if (!isRecord(candidate.athleteCareer) || !isRecord(candidate.fatigue) ||
      !isRecord(candidate.morale) || !isRecord(candidate.confidence) ||
      !isRecord(candidate.development) || !isRecord(candidate.personalBests) ||
      !isRecord(candidate.clubPoints) || !isRecord(candidate.records)) return false;
  if (!Array.isArray(candidate.events) || !Array.isArray(candidate.news) ||
      !Array.isArray(candidate.trainingHistory) || !Array.isArray(candidate.seasonHistory) ||
      (candidate.recordHistory !== undefined && !Array.isArray(candidate.recordHistory)) ||
      !isRecord(candidate.rivalries) || !isRecord(candidate.settings)) return false;
  if (!Number.isInteger(candidate.season) || candidate.season < 1 ||
      !Number.isInteger(candidate.day) || candidate.day < 1 || candidate.day > 28) return false;
  if (!ATHLETES.some((item) => item.id === candidate.playerAthleteId)) return false;
  if (!Number.isFinite(candidate.nextSeed)) return false;

  for (const item of ATHLETES) {
    const id = item.id;
    const career = candidate.athleteCareer[id];
    if (!isRecord(career) || !isRecord(career.medals)) return false;
    for (const field of ["starts","wins","podiums","points","experience"]) {
      if (!isFiniteInRange(career[field])) return false;
    }
    if (career.seasonPoints !== undefined && !isFiniteInRange(career.seasonPoints)) return false;
    for (const medal of ["gold","silver","bronze"]) {
      if (!isFiniteInRange(career.medals[medal])) return false;
    }
    if (!isFiniteInRange(candidate.fatigue[id],0,100) ||
        !isFiniteInRange(candidate.morale[id],0,100) ||
        !isFiniteInRange(candidate.confidence[id],0,100)) return false;
    if (!isRecord(candidate.development[id]) || !isRecord(candidate.personalBests[id])) return false;
    for (const [stat,value] of Object.entries(candidate.development[id])) {
      if (!STATS.includes(stat) || !isFiniteInRange(value,0,100)) return false;
    }
    for (const [eventId,result] of Object.entries(candidate.personalBests[id])) {
      if (!EVENTS.some((event) => event.id === eventId) || !isRecord(result) ||
          result.athleteId !== id || !Number.isFinite(result.metric)) return false;
    }
  }

  for (const team of CLUBS) {
    if (!isFiniteInRange(candidate.clubPoints[team.id])) return false;
  }
  for (const meet of candidate.events) {
    if (!isRecord(meet) || !EVENTS.some((event) => event.id === meet.eventId) ||
        !Array.isArray(meet.results) || meet.results.length < 2 || meet.results.length > 16 ||
        !Number.isFinite(meet.seed) || !["run","jump"].includes(meet.kind)) return false;
    const entrants = new Set();
    const eventDefinition = EVENTS.find((event) => event.id === meet.eventId);
    if (eventDefinition.kind !== meet.kind) return false;
    for (const result of meet.results) {
      if (!isRecord(result) || !ATHLETES.some((item) => item.id === result.athleteId) ||
          entrants.has(result.athleteId) || !Number.isInteger(result.position) ||
          !Number.isFinite(result.metric) || !Number.isFinite(result.points)) return false;
      if (meet.kind === "run" && (!Number.isFinite(result.time) || !Array.isArray(result.splitTimes))) return false;
      if (meet.eventId === "longJump" && (!Number.isFinite(result.bestMark) || !Array.isArray(result.attempts))) return false;
      if (meet.eventId === "highJump" && (!Number.isFinite(result.bestHeight) || !Array.isArray(result.attempts))) return false;
      entrants.add(result.athleteId);
    }
  }
  for (const [eventId,record] of Object.entries(candidate.records)) {
    if (!EVENTS.some((event) => event.id === eventId) || !isRecord(record) ||
        !ATHLETES.some((item) => item.id === record.athleteId) || !Number.isFinite(record.metric)) return false;
  }
  if (candidate.news.some((item) => !isRecord(item) || typeof item.headline !== "string" || typeof item.body !== "string")) return false;
  if (candidate.trainingHistory.some((item) => !isRecord(item) ||
      !ATHLETES.some((athlete) => athlete.id === item.athleteId) ||
      typeof item.name !== "string" || typeof item.note !== "string")) return false;
  if (candidate.recordHistory && candidate.recordHistory.some((item) => !isRecord(item) ||
      !EVENTS.some((event) => event.id === item.eventId) ||
      !ATHLETES.some((athlete) => athlete.id === item.athleteId) ||
      !ATHLETES.some((athlete) => athlete.id === item.replacedBy) ||
      !Number.isFinite(item.metric))) return false;
  if (candidate.settings.surface && !["standard","firm","soft"].includes(candidate.settings.surface)) return false;
  return true;
}

function importSave(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const candidate = JSON.parse(String(reader.result));
      if (!validateImport(candidate)) throw new Error("This file is not a valid Insect Olympics V2 save.");
      const defaults = initialState();
      state = {
        ...defaults,...candidate,
        recordHistory:Array.isArray(candidate.recordHistory) ? candidate.recordHistory : [],
        settings:{...defaults.settings,...candidate.settings}
      };
      saveState();
      page = "home";
      render();
      notify("Career save imported successfully.");
    } catch (error) {
      notify(error.message || "The save file could not be imported.");
    }
  };
  reader.onerror = () => notify("The selected save file could not be read.");
  reader.readAsText(file);
}

function resetCareer() {
  if (!window.confirm("Reset this Insect Olympics career? The V2 save will be erased. Your previous V1 save remains untouched.")) return;
  stopPlayback();
  state = initialState();
  saveState();
  page = "home";
  selectedAthleteId = state.playerAthleteId;
  activeMeetId = null;
  render();
  notify("A new Insect Olympics career has started.");
}

document.addEventListener("click",(event) => {
  const nav = event.target.closest("[data-nav]");
  if (nav) {
    event.preventDefault();
    stopPlayback();
    page = nav.dataset.nav;
    render();
    return;
  }
  const athleteButton = event.target.closest("[data-athlete]");
  if (athleteButton) {
    selectedAthleteId = athleteButton.dataset.athlete;
    page = "profile";
    render();
    return;
  }
  const selectEventButton = event.target.closest("[data-select-event]");
  if (selectEventButton) {
    selectEvent(selectEventButton.dataset.selectEvent);
    return;
  }
  const trainingButton = event.target.closest("[data-training]");
  if (trainingButton) {
    trainAthlete(trainingButton.dataset.training);
    return;
  }
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  const action = actionButton.dataset.action;
  if (action === "go-competitions") { page = "competitions"; render(); return; }
  if (action === "go-career") { page = "career"; render(); return; }
  if (action === "back-athletes") { page = "athletes"; render(); return; }
  if (action === "select-career-athlete") {
    state.playerAthleteId = selectedAthleteId;
    saveState();
    page = "career";
    render();
    notify(athleteData(selectedAthleteId).name + " is now your career athlete.");
    return;
  }
  if (action === "back-meets") { stopPlayback(); page = "competitions"; render(); return; }
  if (action === "select-all") { fieldIds = ATHLETES.map((item) => item.id); renderCompetitions(); return; }
  if (action === "clear-field") { fieldIds = []; renderCompetitions(); return; }
  if (action === "select-favourites") {
    fieldIds = ATHLETES.filter((item) => item.preferredEvents.includes(selectedEventId)).map((item) => item.id);
    renderCompetitions();
    return;
  }
  if (action === "start-meet") { startMeet(); return; }
  if (action === "rest") { restAthlete(); return; }
  if (action === "play-race") { toggleRace(); return; }
  if (action === "speed-race" && playback) {
    playback.speed = playback.speed === 1 ? 4 : playback.speed === 4 ? 8 : 1;
    actionButton.textContent = "Speed " + playback.speed + "×";
    return;
  }
  if (action === "replay-race" && playback) {
    stopPlayback();
    playback.time = 0;
    playback.last = 0;
    updateRaceFrame(state.events.find((item) => item.id === activeMeetId) || state.events[0]);
    const playButton = document.querySelector('[data-action="play-race"]');
    if (playButton) playButton.textContent = "Start broadcast";
    return;
  }
  if (action === "skip-race" && playback) {
    stopPlayback();
    playback.time = playback.duration;
    updateRaceFrame(state.events.find((item) => item.id === activeMeetId) || state.events[0]);
    const playButton = document.querySelector('[data-action="play-race"]');
    if (playButton) playButton.textContent = "Replay broadcast";
    return;
  }
  if (action === "export-save") { exportSave(); return; }
  if (action === "import-save") { importInput.click(); return; }
  if (action === "reset-career") { resetCareer(); return; }
});

document.addEventListener("change",(event) => {
  const target = event.target;
  if (target.id === "career-athlete") {
    selectedAthleteId = target.value;
    state.playerAthleteId = target.value;
    saveState();
    renderCareer();
    return;
  }
  if (target.classList.contains("participant-check")) {
    fieldIds = [...document.querySelectorAll(".participant-check:checked")].map((input) => input.value);
    const label = document.getElementById("entry-count");
    if (label) label.textContent = fieldIds.length + " SELECTED";
    return;
  }
  if (target.id === "roster-species") { rosterSpecies = target.value; renderAthletes(); return; }
  if (target.id === "roster-sort") { rosterSort = target.value; renderAthletes(); return; }
  if (target.id === "ranking-event") { renderRankings(); return; }
  if (target.id === "settings-surface") {
    state.settings.surface = target.value;
    saveState();
    notify("Default competition surface updated.");
    return;
  }
  if (target.id === "surface-select") {
    state.settings.surface = target.value;
    saveState();
  }
});

document.addEventListener("input",(event) => {
  if (event.target.id === "roster-search") {
    rosterSearch = event.target.value;
    const query = rosterSearch.toLowerCase();
    let visible = 0;
    document.querySelectorAll("#athlete-grid [data-athlete]").forEach((card) => {
      const item = athleteData(card.dataset.athlete);
      const matches = item.name.toLowerCase().includes(query) || item.species.toLowerCase().includes(query) || item.trait.toLowerCase().includes(query);
      card.style.display = matches && (rosterSpecies === "all" || item.species === rosterSpecies) ? "" : "none";
      if (card.style.display !== "none") visible += 1;
    });
    const count = document.getElementById("roster-count");
    if (count) count.textContent = visible + " athletes found";
  }
});

importInput.addEventListener("change",(event) => {
  const file = event.target.files?.[0];
  if (file) importSave(file);
  importInput.value = "";
});

window.addEventListener("beforeunload",() => {
  stopPlayback();
  saveState();
});

if (state.legacyNotice) {
  console.info("A V1 Insect Olympics save was detected and preserved. The new V2 roster starts separately.");
}
saveState();
render();
