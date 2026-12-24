import assert from "node:assert/strict"
import { test } from "node:test"
import type { MoodEntry } from "../utils/constants.ts"
import { calculateMoodStreak } from "../utils/moodHelpers.ts"

// Times are given in India time, so the tests read the same on a machine anywhere.
const MIDNIGHT = Date.parse("2026-12-24T00:00:00+05:30")
const at = (daysAgo: number, hour: number) => new Date(MIDNIGHT - daysAgo * 86_400_000 + hour * 3_600_000)
const today = at(0, 18)
const entry = (daysAgo: number, mood_score: number, hour = 12) =>
  ({ created_at: at(daysAgo, hour).toISOString(), mood_score }) as MoodEntry

test("an ordinary day is not called a good one", () => {
  assert.equal(calculateMoodStreak([entry(0, 3)], today).type, "neutral")
  assert.equal(calculateMoodStreak([entry(0, 4)], today).type, "positive")
})

test("two logs on one day are one day", () => {
  assert.equal(calculateMoodStreak([entry(0, 4, 9), entry(0, 5, 17)], today).days, 1)
})

test("a hard day does not break the streak", () => {
  assert.deepEqual(calculateMoodStreak([entry(0, 1), entry(1, 5), entry(2, 2)], today), { days: 3, type: "negative" })
})

test("a missed day ends it, but today can still be empty", () => {
  assert.equal(calculateMoodStreak([entry(1, 4), entry(2, 4)], today).days, 2)
  assert.equal(calculateMoodStreak([entry(2, 4), entry(3, 4)], today).days, 0)
})
