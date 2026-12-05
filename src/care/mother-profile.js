import { Mother } from './models.js'
import { assert, safeUser } from '../utils/validation.js'

const completionMessage = 'Complete your profile before booking a session.'
const isMotherAccount = user => ['mother', 'user'].includes(user?.role)
const hasSavedProfile = user => isMotherAccount(user) && user.profile?.completed === true
const consentFilter = user => ({
  user: user.id,
  'consents.terms': true,
  'consents.privacy': true,
})

export async function requireMotherBookingProfile(user) {
  assert(hasSavedProfile(user), completionMessage, 403)
  const profile = await Mother.findOne(consentFilter(user))
  assert(profile, completionMessage, 403)
  return profile
}

export async function sessionUser(user) {
  const account = safeUser(user)
  if (!isMotherAccount(user)) return account
  const bookingProfileComplete = hasSavedProfile(user) && Boolean(await Mother.exists(consentFilter(user)))
  return { ...account, bookingProfileComplete }
}
