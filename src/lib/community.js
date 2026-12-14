// Accommodation search for autofill: real community data when accounts are on,
// otherwise (or when nothing matches yet) the built-in sample list.
import { cloudEnabled } from './supabase.js'
import { searchCommunityCloud } from './cloud.js'
import { searchCommunity } from './communityData.js'

export async function searchPlaces(q) {
  if (q.trim().length < 2) return []
  if (cloudEnabled) {
    try {
      const real = await searchCommunityCloud(q)
      if (real.length) return real
    } catch { /* fall back to samples */ }
  }
  return searchCommunity(q)
}
