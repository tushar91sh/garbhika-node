import { assert } from '../utils/validation.js'
import { MIN } from './policy.js'

// Each minute in the occupied interval maps to a unique index entry. MongoDB
// claims the entire interval with the booking write, including on standalone MongoDB.
export function reservedMinutes(startAt, endAt, bufferMin) {
  const first = Math.floor(+startAt / MIN)
  const end = Math.ceil(+endAt / MIN) + bufferMin
  return Array.from({ length: end - first }, (_, offset) => first + offset)
}

export function slotWriteError(error) {
  if (error.code === 11000 && (error.keyPattern?.reservedMinutes || error.keyPattern?.timeSlot ||
    /booking_minutes|expertKey_1_dateKey_1_timeSlot_1/.test(error.message))) {
    assert(false, 'That time was just booked. Choose another available slot.', 409)
  }
  throw error
}
