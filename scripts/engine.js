import { STATS, EVENT_NAMES } from "./data.js";

export const POINTS_BY_PLACE = [10, 8, 6, 5, 4, 3, 2, 1];

export const EVENTS = [
  {id:"dash100", name:"100cm Dash", category:"Sprint", kind:"run", distance:100, segments:20, baseSpeed:12.6, speedScale:0.078, fatigue:0.045, weights:{Acceleration:0.22,"Top Speed":0.24,"Reaction Time":0.17,Technique:0.08,Coordination:0.07,Stamina:0.08,Focus:0.06,Composure:0.08},description:"A pure acceleration and speed test over one straight."},
  {id:"dash200", name:"200cm Dash", category:"Sprint", kind:"run", distance:200, segments:20, baseSpeed:11.9, speedScale:0.075, fatigue:0.13, weights:{Acceleration:0.14,"Top Speed":0.22,"Reaction Time":0.09,Stamina:0.13,Endurance:0.09,Agility:0.08,Technique:0.10,Focus:0.07,Composure:0.08},description:"Speed, curve control and the ability to hold form."},
  {id:"run400", name:"400cm Endurance Run", category:"Distance", kind:"run", distance:400, segments:24, baseSpeed:10.3, speedScale:0.069, fatigue:0.32, weights:{Stamina:0.19,Endurance:0.28,"Top Speed":0.10,Acceleration:0.05,Technique:0.08,Focus:0.08,Composure:0.11,Adaptability:0.04,Recovery:0.07},description:"A pacing test where stamina, endurance and composure take over."},
  {id:"hurdles", name:"Hurdle Sprint", category:"Technical", kind:"run", distance:100, segments:20, baseSpeed:11.6, speedScale:0.072, fatigue:0.09, hurdles:4, weights:{"Top Speed":0.16,Agility:0.16,Coordination:0.16,Technique:0.20,Balance:0.12,Acceleration:0.08,Focus:0.06,Composure:0.06},description:"Sprint speed meets rhythm, precision and balance."},
  {id:"longJump", name:"Long Jump", category:"Jumping", kind:"jump", discipline:"distance", weights:{"Jump Power":0.28,Strength:0.15,"Top Speed":0.17,Coordination:0.13,Technique:0.14,Balance:0.08,Focus:0.05},description:"Three take-offs. The longest legal mark wins."},
  {id:"highJump", name:"High Jump", category:"Jumping", kind:"jump", discipline:"height", weights:{"Jump Power":0.25,Strength:0.08,Coordination:0.16,Technique:0.19,Balance:0.13,Composure:0.10,Focus:0.06,Adaptability:0.03},description:"Clear rising bars through technique and nerve."}
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function makeRng(seed) {
  let value = seed >>> 0;
  return function random() {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(...parts) {
  const text = parts.join("|");
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function validateAthlete(athlete) {
  if (!athlete || typeof athlete.id !== "string" || !athlete.baseStats) return false;
  const keys = Object.keys(athlete.baseStats);
  return keys.length === 15 && STATS.every((key) => {
    const value = athlete.baseStats[key];
    return Number.isFinite(value) && value >= 0 && value <= 100;
  });
}

export function eventSkill(athlete, eventId) {
  const event = EVENTS.find((item) => item.id === eventId);
  if (!event) throw new Error("Unknown event: " + eventId);
  let total = 0;
  let weight = 0;
  for (const [stat, amount] of Object.entries(event.weights)) {
    total += (athlete.stats?.[stat] ?? athlete.baseStats[stat] ?? 0) * amount;
    weight += amount;
  }
  return weight ? total / weight : 0;
}

function adjustedSkill(athlete, event, conditions = {}) {
  const base = eventSkill(athlete, event.id);
  const fatigue = clamp(athlete.fatigue ?? 0, 0, 100);
  const morale = clamp(athlete.morale ?? 70, 0, 100);
  const confidence = clamp(athlete.confidence ?? 68, 0, 100);
  const experience = Math.min(2, Math.max(0, (athlete.experience ?? 0) * 0.08));
  const traits = [athlete.trait, athlete.secondTrait];
  let traitBonus = 0;
  if (traits.includes("Natural Talent")) traitBonus += 0.55;
  if (traits.includes("Technical Specialist") && (event.id === "hurdles" || event.kind === "jump")) traitBonus += 1.15;
  if (traits.includes("Big Occasion Performer") && conditions.majorFinal) traitBonus += 1.65;
  const fatigueCost = traits.includes("Mentally Tough") ? 0.058 : 0.065;
  return clamp(base - fatigue * fatigueCost + (morale - 70) * 0.035 + (confidence - 68) * 0.025 + experience + traitBonus, 1, 100);
}

function simulateRun(event, athlete, seed, conditions = {}) {
  const random = makeRng(hashSeed(seed, athlete.id, event.id));
  const skill = adjustedSkill(athlete, event, conditions);
  const consistency = athlete.stats?.Consistency ?? athlete.baseStats.Consistency ?? 70;
  const traits = [athlete.trait, athlete.secondTrait];
  const consistencyFactor = traits.includes("Consistent Performer") ? 0.72 : traits.includes("Unpredictable") ? 1.55 : 1;
  const focus = athlete.stats?.Focus ?? athlete.baseStats.Focus ?? 70;
  const endurance = athlete.stats?.Endurance ?? athlete.baseStats.Endurance ?? 70;
  const stamina = athlete.stats?.Stamina ?? athlete.baseStats.Stamina ?? 70;
  const composure = athlete.stats?.Composure ?? athlete.baseStats.Composure ?? 70;
  const reaction = athlete.stats?.["Reaction Time"] ?? athlete.baseStats["Reaction Time"] ?? 70;
  const technique = athlete.stats?.Technique ?? athlete.baseStats.Technique ?? 70;
  const adaptation = athlete.stats?.Adaptability ?? athlete.baseStats.Adaptability ?? 70;
  const surface = conditions.surface === "soft" ? 0.965 : conditions.surface === "firm" ? 1.012 : 1;
  const temperature = conditions.temperature === "cool" ? 1.008 : conditions.temperature === "warm" ? 0.992 : 1;
  const reactionTime = Math.max(0.055, 0.275 - reaction * 0.00185 + (random() - 0.5) * 0.055);
  let elapsed = reactionTime;
  const splitTimes = [0, reactionTime];
  let previousSpeed = 0;
  for (let segment = 1; segment <= event.segments; segment += 1) {
    const progress = segment / event.segments;
    const launch = (0.73 + 0.27 * (1 - Math.exp(-progress * 5.4))) *
      (traits.includes("Fast Starter") && progress <= 0.2 ? 1.018 : 1) *
      (traits.includes("Explosive Finisher") && progress >= 0.78 ? 1.012 : 1);
    const fatigueResistance = 1 - event.fatigue * (1 - endurance / 100) * Math.pow(progress, 1.45);
    const staminaResistance = 1 - event.fatigue * 0.38 * (1 - stamina / 100) * progress;
    const lateDrive = event.id === "run400" ? 1 + Math.max(0, progress - 0.72) * (stamina + composure * 0.4 - 68) * 0.0009 : 1;
    const hurdle = event.hurdles && [5, 9, 13, 17].includes(segment)
      ? 1 - (0.012 + (100 - technique) * 0.00036) * (1.12 - (athlete.stats?.Balance ?? athlete.baseStats.Balance) / 280)
      : 1;
    const noise = 1 + (random() - 0.5) * (0.008 + (100 - consistency) * 0.00072) * consistencyFactor;
    const lapse = random() < (100 - focus) * 0.00023 ? 0.94 : 1;
    const courseHandling = 1 + (adaptation - 70) * 0.00012;
    let speed = (event.baseSpeed + skill * event.speedScale) * launch * fatigueResistance * staminaResistance * lateDrive * hurdle * noise * lapse * courseHandling * surface * temperature;
    speed = Math.max(3.5, speed);
    const distancePerSegment = event.distance / event.segments;
    let split = distancePerSegment / speed;
    if (previousSpeed && split < 0.001) split = 0.001;
    elapsed += split;
    splitTimes.push(elapsed);
    previousSpeed = speed;
  }
  const time = elapsed;
  const performance = clamp(Math.round(100 - Math.max(0, time - event.distance / 20) * (event.distance < 150 ? 2.9 : event.distance < 300 ? 1.4 : 0.68)), 1, 99);
  return {
    athleteId: athlete.id,
    kind: "run",
    distance: event.distance,
    splitTimes,
    time: Number(time.toFixed(4)),
    metric: Number(time.toFixed(4)),
    performance,
    eventSkill: Number(skill.toFixed(2))
  };
}

function simulateLongJump(event, athlete, seed, conditions = {}) {
  const random = makeRng(hashSeed(seed, athlete.id, event.id));
  const skill = adjustedSkill(athlete, event, conditions);
  const technique = athlete.stats?.Technique ?? athlete.baseStats.Technique;
  const coordination = athlete.stats?.Coordination ?? athlete.baseStats.Coordination;
  const balance = athlete.stats?.Balance ?? athlete.baseStats.Balance;
  const attempts = [];
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const technicalTrait = [athlete.trait, athlete.secondTrait].includes("Technical Specialist") ? 0.008 : 0;
    const foulChance = clamp(0.018 + (100 - technique) * 0.00075 + (100 - balance) * 0.00025 - technicalTrait, 0.01, 0.12);
    const foul = random() < foulChance;
    const takeoffQuality = 0.94 + coordination * 0.00055 + (random() - 0.5) * 0.11;
    const mark = Math.max(0, 23 + skill * 0.52 + takeoffQuality * 5 + (random() - 0.5) * 5.2);
    attempts.push({attempt, mark:foul ? null : Number(mark.toFixed(2)), foul});
  }
  const legal = attempts.filter((item) => !item.foul);
  const bestMark = legal.length ? Math.max(...legal.map((item) => item.mark)) : 0;
  return {
    athleteId: athlete.id,
    kind: "jump",
    discipline: "distance",
    attempts,
    bestMark: Number(bestMark.toFixed(2)),
    metric: Number(bestMark.toFixed(2)),
    performance: clamp(Math.round(bestMark * 1.18), 1, 99),
    eventSkill: Number(skill.toFixed(2))
  };
}

function simulateHighJump(event, athlete, seed, conditions = {}) {
  const random = makeRng(hashSeed(seed, athlete.id, event.id));
  const skill = adjustedSkill(athlete, event, conditions);
  const technique = athlete.stats?.Technique ?? athlete.baseStats.Technique;
  const composure = athlete.stats?.Composure ?? athlete.baseStats.Composure;
  const focus = athlete.stats?.Focus ?? athlete.baseStats.Focus;
  const startHeight = 37 + skill * 0.19;
  const attempts = [];
  let bestHeight = 0;
  let consecutiveMisses = 0;
  for (let bar = 0; bar < 15 && consecutiveMisses < 3; bar += 1) {
    const height = Number((startHeight + bar * 2.15).toFixed(1));
    const difficulty = bar * 0.067;
    let cleared = false;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const pressure = Math.max(0, bar - 2) * 0.004 * (100 - composure) / 25;
      const chance = clamp(0.91 - difficulty + (technique - 70) * 0.0036 + (focus - 70) * 0.0015 - pressure, 0.08, 0.97);
      const success = random() < chance;
      attempts.push({height, attempt, clear:success});
      if (success) {
        cleared = true;
        bestHeight = height;
        break;
      }
    }
    consecutiveMisses = cleared ? 0 : consecutiveMisses + 1;
  }
  return {
    athleteId: athlete.id,
    kind: "jump",
    discipline: "height",
    attempts,
    bestHeight: Number(bestHeight.toFixed(1)),
    metric: Number(bestHeight.toFixed(1)),
    performance: clamp(Math.round(bestHeight * 1.35), 1, 99),
    eventSkill: Number(skill.toFixed(2))
  };
}

export function simulateEvent(eventId, athletes, seed, conditions = {}) {
  const event = EVENTS.find((item) => item.id === eventId);
  if (!event) throw new Error("Unknown event: " + eventId);
  if (!Array.isArray(athletes) || athletes.length < 2) throw new Error("A meet needs at least two athletes.");
  const results = athletes.map((athlete) => {
    if (!athlete || !athlete.id || !athlete.baseStats) throw new Error("Invalid athlete in competition field.");
    if (event.kind === "run") return simulateRun(event, athlete, seed, conditions);
    if (event.id === "longJump") return simulateLongJump(event, athlete, seed, conditions);
    return simulateHighJump(event, athlete, seed, conditions);
  });
  results.sort((a, b) => event.kind === "run" ? a.metric - b.metric : b.metric - a.metric);
  results.forEach((result, index) => {
    result.position = index + 1;
    result.points = POINTS_BY_PLACE[index] ?? 0;
    result.medal = index === 0 ? "gold" : index === 1 ? "silver" : index === 2 ? "bronze" : null;
  });
  return {
    id: eventId + "-" + seed,
    eventId,
    eventName: event.name,
    seed,
    kind: event.kind,
    distance: event.distance ?? null,
    conditions: {...conditions},
    results,
    winnerId: results[0].athleteId,
    createdAt: new Date().toISOString()
  };
}

export function getEvent(eventId) {
  return EVENTS.find((event) => event.id === eventId) ?? null;
}

export function getMetricLabel(eventId) {
  const event = getEvent(eventId);
  if (!event) return "Performance";
  if (event.id === "longJump") return "Best mark";
  if (event.id === "highJump") return "Best height";
  return "Time";
}

export function formatPerformance(eventId, result) {
  if (!result) return "—";
  if (eventId === "longJump") return result.bestMark.toFixed(2) + "cm";
  if (eventId === "highJump") return result.bestHeight.toFixed(1) + "cm";
  return result.time.toFixed(2) + "s";
}

export function progressAt(result, elapsed) {
  if (!result || result.kind !== "run" || !result.splitTimes) return 0;
  const splits = result.splitTimes;
  if (elapsed <= splits[1]) return 0;
  if (elapsed >= result.time) return 100;
  let index = 1;
  while (index < splits.length - 1 && elapsed >= splits[index + 1]) index += 1;
  const start = splits[index];
  const end = splits[index + 1];
  const fraction = end === start ? 1 : (elapsed - start) / (end - start);
  const completedSegments = index - 1;
  const segmentFraction = completedSegments + fraction;
  return Math.max(0, Math.min(100, segmentFraction / (splits.length - 2) * 100));
}

export function validateRoster(roster) {
  return Array.isArray(roster) && roster.length === 16 &&
    roster.every(validateAthlete) &&
    new Set(roster.map((athlete) => athlete.id)).size === 16;
}
