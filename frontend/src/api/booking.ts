import { request } from '@/utils/request'
import type { Booking, CourseWaitlistInfo, WaitlistItem } from '@/types/domain'

export const bookingApi = {
  list() {
    return request.get<unknown, Booking[]>('/bookings')
  },
  upcoming() {
    return request.get<unknown, Booking[]>('/bookings/upcoming')
  },
  getWaitlistInfo(params: { courseId: number; scheduleTime: string }) {
    return request.get<unknown, CourseWaitlistInfo>('/bookings/waitlist/info', { params })
  },
  getMyWaitlist() {
    return request.get<unknown, WaitlistItem[]>('/bookings/waitlist/my')
  },
  create(payload: { courseId: number; scheduleTime: string; note?: string; joinWaitlist?: boolean }) {
    return request.post<unknown, Booking>('/bookings', payload)
  },
  joinWaitlist(payload: { courseId: number; scheduleTime: string }) {
    return request.post<unknown, Booking>('/bookings/waitlist', payload)
  },
  leaveWaitlist(id: number) {
    return request.delete<unknown, { success: boolean; message: string }>(`/bookings/waitlist/${id}`)
  },
  confirm(id: number) {
    return request.patch<unknown, Booking>(`/bookings/${id}/confirm`)
  },
  complete(id: number) {
    return request.patch<unknown, Booking>(`/bookings/${id}/complete`)
  },
  cancel(id: number) {
    return request.patch<unknown, Booking>(`/bookings/${id}/cancel`)
  }
}

