import { BookingStatusLabel } from './booking'
import { UserRoleLabel } from './user'

export const Messages = {
  USER_LOGIN_SUCCESS: 'User[phone] login success',
  USER_LOGIN_FAILED: 'User[phone] login failed: password_hash not match',
  USER_PROFILE_UPDATED: 'User[id] profile updated and dashboard refreshed',
  COURSE_CREATED: `Course[id] created by ${UserRoleLabel.coach}`,
  COURSE_LIST_EMPTY: 'Course[list] empty: show training discovery message',
  COURSE_FULL: 'Course[id] schedule_time full: max_capacity reached',
  BOOKING_CREATED: `Booking[id] status=${BookingStatusLabel.pending} created`,
  BOOKING_CONFIRMED: `Booking[id] status=${BookingStatusLabel.confirmed} confirmed by coach`,
  BOOKING_COMPLETED: `Booking[id] status=${BookingStatusLabel.completed} completed`,
  BOOKING_CANCELLED: `Booking[id] status=${BookingStatusLabel.cancelled} cancelled`,
  BOOKING_WAITLISTED: `Booking[id] status=${BookingStatusLabel.waitlisted} added to waitlist at position`,
  BOOKING_PROMOTED: `Booking[id] promoted from waitlist to ${BookingStatusLabel.pending}`,
  BOOKING_ALREADY_EXISTS: 'Booking[user_id] already exists for this course and schedule_time',
  WAITLIST_JOINED: 'Waitlist[id] joined for course[id] schedule_time at position',
  WAITLIST_LEFT: 'Waitlist[id] removed from course[id] schedule_time',
  WAITLIST_PROMOTED: 'Waitlist[id] promoted to booking for user[id]',
  WAITLIST_FULL: 'Waitlist[course_id] schedule_time is full: max waitlist capacity reached',
  WAITLIST_ALREADY_JOINED: 'Waitlist[user_id] already joined for this course and schedule_time',
  BODY_METRIC_CREATED: 'BodyMetric[id] created and bmi recalculated',
  BODY_METRIC_TREND_EMPTY: 'BodyMetric[trend] empty: show first-record prompt',
  FRONTEND_TOAST_BOOKING_CREATED: '预约已提交，等待教练确认',
  FRONTEND_TOAST_BOOKING_CANCELLED: '预约已取消',
  FRONTEND_TOAST_BOOKING_WAITLISTED: '已加入候补队列，当前排位',
  FRONTEND_TOAST_BOOKING_PROMOTED: '候补成功，已自动转为待确认预约',
  FRONTEND_TOAST_WAITLIST_LEFT: '已退出候补队列',
  FRONTEND_TOAST_PROFILE_SAVED: '资料已保存',
  WAITLIST_RULE_CANCEL_NOTIFY: '取消规则：学员取消后自动通知候补首位学员递补',
  WAITLIST_RULE_AUTO_PROMOTE: '递补规则：系统自动将首位候补转为待确认预约',
  WAITLIST_RULE_MAX: '候补规则：每个时段最多可候补10人',
  BACKEND_RETURN_OK: 'FitPro request handled'
} as const

