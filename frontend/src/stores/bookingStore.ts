import { defineStore } from 'pinia'
import { ElMessage } from 'element-plus'
import { bookingApi } from '@/api/booking'
import { BookingStatus, type BookingStatusValue } from '@/constants/booking'
import { Messages } from '@/constants/messages'
import type { Booking, CourseWaitlistInfo, WaitlistItem } from '@/types/domain'
import { useCourseStore } from './courseStore'

const makeDemoBookings = (): Booking[] => {
  const courses = useCourseStore().list
  return [
    {
      id: 1,
      userId: 1,
      courseId: 1,
      scheduleTime: '2026-06-16T08:00:00+08:00',
      status: BookingStatus.CONFIRMED,
      note: '关注深蹲发力',
      course: courses[0]
    },
    {
      id: 2,
      userId: 1,
      courseId: 2,
      scheduleTime: '2026-06-19T19:30:00+08:00',
      status: BookingStatus.PENDING,
      note: '想做体态评估',
      course: courses[1]
    }
  ]
}

const activeBookingStatuses: BookingStatusValue[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.WAITLISTED
]

export const useBookingStore = defineStore('bookings', {
  state: () => ({
    list: [] as Booking[],
    upcoming: [] as Booking[],
    waitlist: [] as WaitlistItem[],
    waitlistInfoMap: new Map<string, CourseWaitlistInfo>()
  }),
  actions: {
    ensureDemo() {
      if (!this.list.length) this.list = makeDemoBookings()
      if (!this.upcoming.length)
        this.upcoming = this.list.filter((item) => activeBookingStatuses.includes(item.status))
    },
    async loadBookings() {
      try {
        this.list = await bookingApi.list()
      } catch {
        this.list = makeDemoBookings()
      }
      this.upcoming = this.list.filter((item) => activeBookingStatuses.includes(item.status))
    },
    async loadUpcoming() {
      try {
        this.upcoming = await bookingApi.upcoming()
      } catch {
        this.ensureDemo()
      }
    },
    async loadMyWaitlist() {
      try {
        this.waitlist = await bookingApi.getMyWaitlist()
      } catch {
        this.waitlist = []
      }
    },
    async getWaitlistInfo(courseId: number, scheduleTime: string): Promise<CourseWaitlistInfo | null> {
      const key = `${courseId}-${scheduleTime}`
      if (this.waitlistInfoMap.has(key)) {
        return this.waitlistInfoMap.get(key)!
      }
      try {
        const info = await bookingApi.getWaitlistInfo({ courseId, scheduleTime })
        this.waitlistInfoMap.set(key, info)
        return info
      } catch {
        return null
      }
    },
    async create(courseId: number, scheduleTime: string, note?: string, joinWaitlist?: boolean) {
      try {
        const result = (await bookingApi.create({
          courseId,
          scheduleTime,
          note,
          joinWaitlist
        })) as any
        this.list.unshift(result)
        if (result.joinedWaitlist) {
          ElMessage.success(`${Messages.FRONTEND_TOAST_BOOKING_WAITLISTED}：第 ${result.waitlistPosition} 位`)
        } else {
          ElMessage.success(Messages.FRONTEND_BOOKING_CREATED)
        }
      } catch (error: any) {
        if (error?.response?.data?.code === 'COURSE_FULL') {
          ElMessage.warning(Messages.FRONTEND_COURSE_FULL)
        } else {
          const course = useCourseStore().list.find((item) => item.id === courseId)
          this.list.unshift({
            id: Date.now(),
            userId: 1,
            courseId,
            scheduleTime,
            status: BookingStatus.PENDING,
            course
          })
          ElMessage.success(Messages.FRONTEND_BOOKING_CREATED)
        }
        throw error
      }
      this.upcoming = this.list.filter((item) => activeBookingStatuses.includes(item.status))
    },
    async joinWaitlist(courseId: number, scheduleTime: string) {
      try {
        const result = (await bookingApi.joinWaitlist({ courseId, scheduleTime })) as any
        this.list.unshift(result)
        ElMessage.success(`${Messages.FRONTEND_TOAST_BOOKING_WAITLISTED}：第 ${result.waitlistPosition} 位`)
      } catch (error: any) {
        ElMessage.error(error?.response?.data?.message || '加入候补失败')
        throw error
      }
      this.upcoming = this.list.filter((item) => activeBookingStatuses.includes(item.status))
    },
    async leaveWaitlist(waitlistId: number) {
      try {
        await bookingApi.leaveWaitlist(waitlistId)
        this.waitlist = this.waitlist.filter((item) => item.id !== waitlistId)
        ElMessage.success(Messages.FRONTEND_TOAST_WAITLIST_LEFT)
      } catch (error: any) {
        ElMessage.error(error?.response?.data?.message || '退出候补失败')
        throw error
      }
    },
    async setStatus(id: number, status: BookingStatusValue) {
      try {
        if (status === BookingStatus.CANCELLED) {
          const result = (await bookingApi.cancel(id)) as any
          if (result.promoted) {
            ElMessage.info(Messages.FRONTEND_BOOKING_PROMOTED)
          }
        }
        if (status === BookingStatus.COMPLETED) await bookingApi.complete(id)
        if (status === BookingStatus.CONFIRMED) await bookingApi.confirm(id)
      } catch {
        const target = this.list.find((item) => item.id === id)
        if (target) target.status = status
      }
      this.list = this.list.map((item) => (item.id === id ? { ...item, status } : item))
      this.upcoming = this.list.filter((item) => activeBookingStatuses.includes(item.status))
    }
  }
})
