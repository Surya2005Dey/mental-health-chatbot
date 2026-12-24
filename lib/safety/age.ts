/** Age in whole years from a "YYYY-MM-DD" date of birth, or null if the date is not real. */
export function ageInYears(dob: string, today: Date = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const birth = new Date(year, month, day)
  if (birth.getFullYear() !== year || birth.getMonth() !== month || birth.getDate() !== day) return null

  let age = today.getFullYear() - year
  if (today.getMonth() < month || (today.getMonth() === month && today.getDate() < day)) age--
  return age >= 0 && age <= 120 ? age : null
}

export function isAdult(dob: string, today: Date = new Date()): boolean {
  const age = ageInYears(dob, today)
  return age !== null && age >= 18
}
