// SAMPLE community data, used until Supabase is added.
// Each entry is the typical (median) of what students entered for a place.
// Names are fictional examples. Later, searchCommunity() will query the
// database instead, and nothing else in the app needs to change.
export const SAMPLE_COMMUNITY = [
  { name: 'Baan Suan Dormitory', location: 'Soi 5, Hua Mak', entries: 18, rentMin: 4500, rentMax: 6000, people: 2, elecRate: 8, elecUsageMin: 220, elecUsageMax: 280, waterRate: 18, waterUsageMin: 10, waterUsageMax: 14 },
  { name: 'Baan Suan Place', location: 'Ramkhamhaeng 24', entries: 6, rentMin: 7000, rentMax: 8500, people: 2, elecRate: 7, elecUsageMin: 200, elecUsageMax: 260, waterRate: 18, waterUsageMin: 10, waterUsageMax: 14 },
  { name: 'Baan Suan Residence', location: 'Bang Kapi', entries: 3, rentMin: 5500, rentMax: 6500, people: 2, elecRate: 8, elecUsageMin: 210, elecUsageMax: 270, waterRate: 20, waterUsageMin: 10, waterUsageMax: 13 },
  { name: 'University Dormitory', location: 'On campus', entries: 41, rentMin: 8000, rentMax: 9000, people: 2, elecRate: 4.5, elecUsageMin: 200, elecUsageMax: 260, waterRate: 18, waterUsageMin: 10, waterUsageMax: 14 },
  { name: 'The Base Condo', location: 'Near BTS, 3 km', entries: 9, rentMin: 9000, rentMax: 10000, people: 2, elecRate: 5, elecUsageMin: 240, elecUsageMax: 300, waterRate: 20, waterUsageMin: 12, waterUsageMax: 16 },
  { name: 'Green Park Apartment', location: '5 km from campus', entries: 12, rentMin: 11000, rentMax: 12000, people: 1, elecRate: 7, elecUsageMin: 250, elecUsageMax: 320, waterRate: 20, waterUsageMin: 10, waterUsageMax: 14 },
  { name: 'Sky Living Mansion', location: 'Lat Phrao 101', entries: 7, rentMin: 5000, rentMax: 5500, people: 1, elecRate: 8, elecUsageMin: 150, elecUsageMax: 210, waterRate: 25, waterUsageMin: 6, waterUsageMax: 9 },
  { name: 'Campus View Residence', location: 'Opposite main gate', entries: 15, rentMin: 6500, rentMax: 7500, people: 2, elecRate: 6, elecUsageMin: 220, elecUsageMax: 280, waterRate: 18, waterUsageMin: 10, waterUsageMax: 14 },
].map((p) => ({ ...p, sample: true }))

// Case-insensitive search by name. Returns up to `limit` matches,
// names that START with the query first.
export function searchCommunity(query, limit = 5) {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  const hits = SAMPLE_COMMUNITY.filter((p) => p.name.toLowerCase().includes(q))
  hits.sort((a, b) => Number(!a.name.toLowerCase().startsWith(q)) - Number(!b.name.toLowerCase().startsWith(q)) || b.entries - a.entries)
  return hits.slice(0, limit)
}
