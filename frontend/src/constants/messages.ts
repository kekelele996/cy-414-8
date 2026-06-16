import { BookingStatusLabel } from './booking'
import { UserRoleLabel } from './user'

export const Messages = {
  FRONTEND_BOOKING_CREATED: `预约已提交，当前为${BookingStatusLabel.pending}`,
  FRONTEND_BOOKING_CANCELLED: `预约已更新为${BookingStatusLabel.cancelled}`,
  FRONTEND_BOOKING_WAITLISTED: `已加入候补队列，当前为${BookingStatusLabel.waitlisted}`,
  FRONTEND_BOOKING_PROMOTED: '候补成功，已自动转为待确认预约',
  FRONTEND_WAITLIST_LEFT: '已退出候补队列',
  FRONTEND_PROFILE_SAVED: `资料已保存，角色文案来自 ${UserRoleLabel.student}/${UserRoleLabel.coach}`,
  FRONTEND_EMPTY_COURSE: '暂无符合条件的课程',
  FRONTEND_COURSE_FULL: '该时段已约满，可加入候补队列',
  FRONTEND_WAITLIST_POSITION: '当前候补排位：第 {position} 位',
  FRONTEND_WAITLIST_RULE_CANCEL: '取消规则：学员取消后自动通知候补首位学员递补',
  FRONTEND_WAITLIST_RULE_PROMOTE: '递补规则：系统自动将首位候补转为待确认预约',
  FRONTEND_WAITLIST_RULE_MAX: '候补规则：每个时段最多可候补10人',
  FRONTEND_TOAST_BOOKING_WAITLISTED: '已加入候补队列，当前排位',
  FRONTEND_TOAST_BOOKING_PROMOTED: '候补成功，已自动转为待确认预约',
  FRONTEND_TOAST_WAITLIST_LEFT: '已退出候补队列',
  BACKEND_RETURN_OK: 'FitPro request handled',
  LOG_BOOKING_STATUS_CHANGED: `Booking status text: ${BookingStatusLabel.pending}/${BookingStatusLabel.confirmed}/${BookingStatusLabel.completed}/${BookingStatusLabel.cancelled}/${BookingStatusLabel.waitlisted}`
} as const

