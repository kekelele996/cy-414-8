import type { BookingStatusValue } from '../constants/booking'
import type { UserRoleValue } from '../constants/user'

export interface UserDto {
  id: number
  phone: string
  nickname: string
  avatar?: string | null
  role: UserRoleValue
  gender?: string | null
  height?: number | null
  weight?: number | null
  createdAt?: Date
}

export interface CourseDto {
  id: number
  coachId: number
  title: string
  description?: string | null
  duration: number
  price: number
  maxCapacity: number
  schedule: string[]
  status: string
  coach?: UserDto
  waitlistCount?: number
  bookingCount?: number
}

export interface BookingDto {
  id: number
  userId: number
  courseId: number
  scheduleTime: string
  status: BookingStatusValue
  note?: string | null
  waitlistPosition?: number | null
  course?: CourseDto
}

export interface WaitlistDto {
  id: number
  userId: number
  courseId: number
  scheduleTime: string
  position: number
  createdAt: string
  course?: CourseDto
  user?: UserDto
}

export interface CourseWaitlistInfo {
  courseId: number
  scheduleTime: string
  currentBookings: number
  maxCapacity: number
  waitlistCount: number
  myPosition?: number
  isFull: boolean
  canJoinWaitlist: boolean
}

