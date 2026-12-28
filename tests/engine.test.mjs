import test from "node:test";
import assert from "node:assert/strict";
import { ATHLETES, STATS, CLUBS } from "../scripts/data.js";
import { EVENTS, simulateEvent, validateAthlete, validateRoster, progressAt } from "../scripts/engine.js";

test("the roster contains exactly 16 unique athletes", () => {
  assert.equal(ATHLETES.length, 16);
  assert.equal(new Set(ATHLETES.map((athlete) => athlete.id)).size, 16);
  assert.equal(validateRoster(ATHLETES), true);
});

test("each athlete has exactly the required 15 attributes in range", () => {
  assert.equal(STATS.length, 15);
  for (const athlete of ATHLETES) {
    assert.equal(Object.keys(athlete.baseStats).length, 15);
    assert.equal(validateAthlete(athlete), true);
    for (const stat of STATS) {
      assert.ok(athlete.baseStats[stat] >= 0 && athlete.baseStats[stat] <= 100);
    }
  }
});

test("four clubs each begin with four athletes", () => {
  assert.equal(CLUBS.length, 4);
  for (const club of CLUBS) assert.equal(club.athleteIds.length, 4);
});

test("all six events return a valid ranked field", () => {
  for (const event of EVENTS) {
    const result = simulateEvent(event.id, ATHLETES, 48291);
    assert.equal(result.results.length, 16);
    assert.equal(result.winnerId, result.results[0].athleteId);
    assert.deepEqual(result.results.map((item) => item.position), Array.from({length:16}, (_, i) => i + 1));
    assert.equal(new Set(result.results.map((item) => item.athleteId)).size, 16);
    if (event.kind === "run") {
      assert.ok(result.results.every((item) => item.time > 0 && item.splitTimes.length > 3));
    } else {
      assert.ok(result.results.every((item) => item.attempts.length >= 3));
    }
  }
});

test("the same seed and field reproduce the same meet", () => {
  const first = simulateEvent("dash100", ATHLETES, 123456);
  const second = simulateEvent("dash100", ATHLETES, 123456);
  assert.deepEqual(
    first.results.map((item) => [item.athleteId, item.metric, item.splitTimes]),
    second.results.map((item) => [item.athleteId, item.metric, item.splitTimes])
  );
});

test("animation progress is derived from official split times", () => {
  const meet = simulateEvent("dash100", ATHLETES, 91);
  const winner = meet.results[0];
  assert.equal(progressAt(winner, winner.time), 100);
  assert.equal(progressAt(winner, 0), 0);
  assert.ok(progressAt(winner, winner.time / 2) > 0);
  assert.ok(progressAt(winner, winner.time / 2) < 100);
});

test("event disciplines use distinct performance formats", () => {
  const dash = simulateEvent("dash100", ATHLETES, 77).results[0];
  const jump = simulateEvent("longJump", ATHLETES, 77).results[0];
  const high = simulateEvent("highJump", ATHLETES, 77).results[0];
  assert.ok(Number.isFinite(dash.time));
  assert.ok(Number.isFinite(jump.bestMark));
  assert.ok(Number.isFinite(high.bestHeight));
  assert.notEqual(dash.metric, jump.metric);
});
