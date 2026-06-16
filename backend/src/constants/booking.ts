export const BookingStatus = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  WAITLISTED: 'waitlisted'
} as const

export type BookingStatusValue = (typeof BookingStatus)[keyof typeof BookingStatus]

export const BookingStatusLabel: Record<BookingStatusValue, string> = {
  [BookingStatus.PENDING]: '待确认',
  [BookingStatus.CONFIRMED]: '已确认',
  [BookingStatus.COMPLETED]: '已完成',
  [BookingStatus.CANCELLED]: '已取消',
  [BookingStatus.WAITLISTED]: '候补中'
}

export const BookingStatusTransitions: Record<BookingStatusValue, BookingStatusValue[]> = {
  [BookingStatus.PENDING]: [BookingStatus.CONFIRMED, BookingStatus.CANCELLED, BookingStatus.WAITLISTED],
  [BookingStatus.CONFIRMED]: [BookingStatus.COMPLETED, BookingStatus.CANCELLED],
  [BookingStatus.WAITLISTED]: [BookingStatus.PENDING, BookingStatus.CANCELLED],
  [BookingStatus.COMPLETED]: [],
  [BookingStatus.CANCELLED]: []
}

export const BookingStatusCoachActions = {
  confirm: [BookingStatus.PENDING],
  complete: [BookingStatus.CONFIRMED],
  reject: [BookingStatus.PENDING, BookingStatus.CONFIRMED]
}

export const WaitlistRules = {
  MAX_WAITLIST_PER_COURSE: 10,
  AUTO_PROMOTE_ON_CANCEL: true,
  NOTIFY_ON_PROMOTION: true
} as const

