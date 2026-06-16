import { prisma } from '../config/database'
import { BookingStatus, BookingStatusTransitions, type BookingStatusValue, WaitlistRules } from '../constants/booking'
import { ErrorCodes } from '../constants/errorCodes'
import { Messages } from '../constants/messages'
import { UserRole } from '../constants/user'
import { AppError } from '../utils/AppError'
import { formatBookingStatus } from '../utils/formatters'
import { logger } from '../utils/logger'
import type { z } from 'zod'
import type { bookingCreateSchema, waitlistCreateSchema } from '../models/Booking'
import type { BookingDto, CourseWaitlistInfo, WaitlistDto } from '../types/domain'

function toBookingDto(booking: any): BookingDto {
  return {
    id: booking.id,
    userId: booking.userId,
    courseId: booking.courseId,
    scheduleTime: booking.scheduleTime,
    status: booking.status,
    note: booking.note,
    waitlistPosition: booking.waitlistPosition,
    createdAt: booking.createdAt,
    course: booking.course
      ? {
    id: booking.course.id,
        coachId: booking.course.coachId,
        title: booking.course.title,
          description: booking.course.description,
            duration: booking.course.duration,
              price: Number(booking.course.price),
                maxCapacity: booking.course.maxCapacity,
                  schedule: Array.isArray(booking.course.schedule) ? booking.course.schedule : [],
                    status: booking.course.status,
                    coach: booking.course.coach
            ? {
                        id: booking.course.coach.id,
                        nickname: booking.course.coach.nickname,
                        avatar: booking.course.coach.avatar,
            role: booking.course.coach.role
              }
          : undefined
        }
      : undefined
  }
}

function toWaitlistDto(waitlist: any): WaitlistDto {
  return {
    id: waitlist.id,
    userId: waitlist.userId,
    courseId: waitlist.courseId,
    scheduleTime: waitlist.scheduleTime,
    position: waitlist.position,
    createdAt: waitlist.createdAt,
    course: waitlist.course
      ? {
          id: waitlist.course.id,
          coachId: waitlist.course.coachId,
          title: waitlist.course.title,
          description: waitlist.course.description,
          duration: waitlist.course.duration,
          price: Number(waitlist.course.price),
          maxCapacity: waitlist.course.maxCapacity,
          schedule: Array.isArray(waitlist.course.schedule) ? waitlist.course.schedule : [],
          status: waitlist.course.status,
          coach: waitlist.course.coach
            ? {
                id: waitlist.course.coach.id,
                nickname: waitlist.course.coach.nickname,
                avatar: waitlist.course.coach.avatar,
                role: waitlist.course.coach.role
              }
            : undefined
        }
      : undefined
  }
}

function assertTransition(booking: any, nextStatus: BookingStatusValue, role: string) {
  const from = booking.status as BookingStatusValue
  const allowed = BookingStatusTransitions[from] || []
  if (!allowed.includes(nextStatus)) {
    logger.warn('BOOKING_TRANSITION_DENIED', { id: booking.id, role })
    throw new AppError(
      `Booking[id=${booking.id}] ${formatBookingStatus(from)}->${formatBookingStatus(nextStatus)} failed: status not allowed role=${role}`,
      409,
      ErrorCodes.BOOKING_TRANSITION_INVALID,
      'Booking',
      'status',
      role
    )
  }
}

async function getActiveBookingCount(courseId: number, scheduleTime: Date): Promise<number> {
  return prisma.booking.count({
    where: {
      courseId,
      scheduleTime,
      status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] }
    }
  })
}

async function getWaitlistCount(courseId: number, scheduleTime: Date): Promise<number> {
  return prisma.waitlist.count({
    where: { courseId, scheduleTime }
  })
}

async function getNextWaitlistPosition(courseId: number, scheduleTime: Date): Promise<number> {
  const count = await getWaitlistCount(courseId, scheduleTime)
  return count + 1
}

async function checkExistingBooking(userId: number, courseId: number, scheduleTime: Date): Promise<boolean> {
  const existing = await prisma.booking.findFirst({
    where: {
      userId,
      courseId,
      scheduleTime,
      status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.WAITLISTED] }
    }
  })
  return !!existing
}

async function checkExistingWaitlist(userId: number, courseId: number, scheduleTime: Date): Promise<boolean> {
  const existing = await prisma.waitlist.findFirst({
    where: { userId, courseId, scheduleTime }
  })
  return !!existing
}

async function promoteFirstWaitlist(courseId: number, scheduleTime: Date, role: string): Promise<BookingDto | null> {
  if (!WaitlistRules.AUTO_PROMOTE_ON_CANCEL) return null

  const firstWaitlist = await prisma.waitlist.findFirst({
    where: { courseId, scheduleTime },
    orderBy: { position: 'asc' },
    include: { course: { include: { coach: true } } }
  })

  if (!firstWaitlist) return null

  const promotedBooking = await prisma.$transaction(async (tx) => {
    await tx.waitlist.delete({ where: { id: firstWaitlist.id } })

    const booking = await tx.booking.create({
      data: {
        userId: firstWaitlist.userId,
        courseId: firstWaitlist.courseId,
        scheduleTime: firstWaitlist.scheduleTime,
        status: BookingStatus.PENDING,
        waitlistPosition: null
      },
      include: { course: { include: { coach: true } } }
    })

    await tx.waitlist.updateMany({
      where: { courseId, scheduleTime, position: { gt: firstWaitlist.position } },
      data: { position: { decrement: 1 } }
    })

    return booking
  })

  logger.info('WAITLIST_PROMOTED', {
    waitlistId: firstWaitlist.id,
    bookingId: promotedBooking.id,
    userId: firstWaitlist.userId
  })

  return toBookingDto(promotedBooking)
}

export const bookingService = {
  async list(userId: number, role: string) {
    logger.info('BOOKING_LIST', { userId, role })
    const where = role === UserRole.COACH ? { course: { coachId: userId } } : role === UserRole.ADMIN ? {} : { userId }
    const bookings = await prisma.booking.findMany({
      where,
      include: { course: { include: { coach: true } } },
      orderBy: { scheduleTime: 'asc' }
    })
    return bookings.map(toBookingDto)
  },

  async upcoming(userId: number, role: string) {
    const bookings = await this.list(userId, role)
    return bookings
      .filter((item) =>
        [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.WAITLISTED].includes(item.status)
      )
      .slice(0, 3)
  },

  async getWaitlistInfo(courseId: number, scheduleTimeStr: string, userId?: number): Promise<CourseWaitlistInfo> {
    logger.info('WAITLIST_INFO', { courseId, scheduleTimeStr, userId })
    const scheduleTime = new Date(scheduleTimeStr)
    const course = await prisma.course.findUnique({ where: { id: courseId } })
    if (!course) {
      throw new AppError(
        `Course[id=${courseId}] waitlist info failed: id not found role=${UserRole.STUDENT}`,
        404,
        ErrorCodes.COURSE_NOT_FOUND,
        'Course',
        'id',
        UserRole.STUDENT
      )
    }

    const currentBookings = await getActiveBookingCount(courseId, scheduleTime)
    const waitlistCount = await getWaitlistCount(courseId, scheduleTime)
    const isFull = currentBookings >= course.maxCapacity

    let myPosition: number | undefined
    if (userId) {
      const myWaitlist = await prisma.waitlist.findFirst({
        where: { userId, courseId, scheduleTime }
      })
      myPosition = myWaitlist?.position
    }

    const canJoinWaitlist =
      isFull &&
      waitlistCount < WaitlistRules.MAX_WAITLIST_PER_COURSE &&
      !(userId ? await checkExistingWaitlist(userId, courseId, scheduleTime) : false) &&
      !(userId ? await checkExistingBooking(userId, courseId, scheduleTime) : false)

    return {
      courseId,
      scheduleTime: scheduleTimeStr,
      currentBookings,
      maxCapacity: course.maxCapacity,
      waitlistCount,
      myPosition,
      isFull,
      canJoinWaitlist
    }
  },

  async getMyWaitlist(userId: number): Promise<WaitlistDto[]> {
    logger.info('MY_WAITLIST', { userId })
    const waitlists = await prisma.waitlist.findMany({
      where: { userId },
      include: { course: { include: { coach: true } } },
      orderBy: { createdAt: 'desc' }
    })
    return waitlists.map(toWaitlistDto)
  },

  async create(userId: number, payload: z.infer<typeof bookingCreateSchema>) {
    logger.info('BOOKING_CREATE_START', { courseId: payload.courseId, joinWaitlist: payload.joinWaitlist })
    const course = await prisma.course.findUnique({ where: { id: payload.courseId } })
    if (!course) {
      logger.warn('BOOKING_CREATE_FAILED', { courseId: payload.courseId })
      throw new AppError(
        `Booking[course_id=${payload.courseId}] create failed: Course[id] missing role=${UserRole.STUDENT}`,
        404,
        ErrorCodes.COURSE_NOT_FOUND,
        'Booking',
        'course_id',
        UserRole.STUDENT
      )
    }

    const scheduleTime = new Date(payload.scheduleTime)
    const existingBooking = await checkExistingBooking(userId, payload.courseId, scheduleTime)
    if (existingBooking) {
      throw new AppError(
        `Booking[user_id=${userId}] create failed: ${Messages.BOOKING_ALREADY_EXISTS} role=${UserRole.STUDENT}`,
        409,
        ErrorCodes.BOOKING_ALREADY_EXISTS,
        'Booking',
        'course_id',
        UserRole.STUDENT
      )
    }

    const currentBookings = await getActiveBookingCount(payload.courseId, scheduleTime)
    const isFull = currentBookings >= course.maxCapacity

    if (isFull && !payload.joinWaitlist) {
      throw new AppError(
        `Booking[course_id=${payload.courseId}] create failed: ${Messages.COURSE_FULL} role=${UserRole.STUDENT}`,
        409,
        ErrorCodes.COURSE_FULL,
        'Booking',
        'course_id',
        UserRole.STUDENT
      )
    }

    if (isFull && payload.joinWaitlist) {
      return this.joinWaitlist(userId, {
        courseId: payload.courseId,
        scheduleTime: payload.scheduleTime
      })
    }

    const booking = await prisma.booking.create({
      data: {
        userId,
        courseId: payload.courseId,
        scheduleTime,
        status: BookingStatus.PENDING,
        note: payload.note,
        waitlistPosition: null
      },
      include: { course: { include: { coach: true } } }
    })

    logger.info('BOOKING_CREATE_SUCCESS', { id: booking.id })
    return { ...toBookingDto(booking), promoted: false }
  },

  async joinWaitlist(userId: number, payload: z.infer<typeof waitlistCreateSchema>) {
    logger.info('WAITLIST_JOIN_START', { courseId: payload.courseId })
    const course = await prisma.course.findUnique({ where: { id: payload.courseId } })
    if (!course) {
      throw new AppError(
        `Waitlist[course_id=${payload.courseId}] join failed: Course[id] missing role=${UserRole.STUDENT}`,
        404,
        ErrorCodes.COURSE_NOT_FOUND,
        'Waitlist',
        'course_id',
        UserRole.STUDENT
      )
    }

    const scheduleTime = new Date(payload.scheduleTime)
    const existingBooking = await checkExistingBooking(userId, payload.courseId, scheduleTime)
    if (existingBooking) {
      throw new AppError(
        `Waitlist[user_id=${userId}] join failed: ${Messages.BOOKING_ALREADY_EXISTS} role=${UserRole.STUDENT}`,
        409,
        ErrorCodes.BOOKING_ALREADY_EXISTS,
        'Waitlist',
        'user_id',
        UserRole.STUDENT
      )
    }

    const existingWaitlist = await checkExistingWaitlist(userId, payload.courseId, scheduleTime)
    if (existingWaitlist) {
      throw new AppError(
        `Waitlist[user_id=${userId}] join failed: ${Messages.WAITLIST_ALREADY_JOINED} role=${UserRole.STUDENT}`,
        409,
        ErrorCodes.WAITLIST_ALREADY_JOINED,
        'Waitlist',
        'user_id',
        UserRole.STUDENT
      )
    }

    const waitlistCount = await getWaitlistCount(payload.courseId, scheduleTime)
    if (waitlistCount >= WaitlistRules.MAX_WAITLIST_PER_COURSE) {
      throw new AppError(
        `Waitlist[course_id=${payload.courseId}] join failed: ${Messages.WAITLIST_FULL} role=${UserRole.STUDENT}`,
        409,
        ErrorCodes.WAITLIST_FULL,
        'Waitlist',
        'course_id',
        UserRole.STUDENT
      )
    }

    const position = await getNextWaitlistPosition(payload.courseId, scheduleTime)

    const waitlist = await prisma.waitlist.create({
      data: {
        userId,
        courseId: payload.courseId,
        scheduleTime,
        position
      },
      include: { course: { include: { coach: true } } }
    })

    logger.info('WAITLIST_JOIN_SUCCESS', { id: waitlist.id, position })

    const booking = await prisma.booking.create({
      data: {
        userId,
        courseId: payload.courseId,
        scheduleTime,
        status: BookingStatus.WAITLISTED,
        waitlistPosition: position
      },
      include: { course: { include: { coach: true } } }
    })

    logger.info('BOOKING_WAITLISTED_SUCCESS', { id: booking.id, position })

    return { ...toBookingDto(booking), waitlistId: waitlist.id, joinedWaitlist: true }
  },

  async leaveWaitlist(userId: number, waitlistId: number, role: string) {
    logger.info('WAITLIST_LEAVE_START', { waitlistId, userId })
    const waitlist = await prisma.waitlist.findUnique({ where: { id: waitlistId } })
    if (!waitlist) {
      throw new AppError(
        `Waitlist[id=${waitlistId}] leave failed: id not found role=${role}`,
        404,
        ErrorCodes.WAITLIST_NOT_FOUND,
        'Waitlist',
        'id',
        role
      )
    }

    if (role === UserRole.STUDENT && waitlist.userId !== userId) {
      throw new AppError(
        `Waitlist[id=${waitlistId}] leave failed: user_id not match role=${role}`,
        403,
        ErrorCodes.WAITLIST_NOT_FOUND,
        'Waitlist',
        'user_id',
        role
      )
    }

    const courseId = waitlist.courseId
    const scheduleTime = waitlist.scheduleTime
    const position = waitlist.position

    await prisma.$transaction(async (tx) => {
      await tx.waitlist.delete({ where: { id: waitlistId } })

      await tx.waitlist.updateMany({
        where: { courseId, scheduleTime, position: { gt: position } },
        data: { position: { decrement: 1 } }
      })

      await tx.booking.updateMany({
        where: {
          userId: waitlist.userId,
          courseId,
          scheduleTime,
          status: BookingStatus.WAITLISTED
        },
        data: {
          status: BookingStatus.CANCELLED,
          waitlistPosition: null
        }
      })
    })

    logger.info('WAITLIST_LEAVE_SUCCESS', { waitlistId })
    return { success: true, message: Messages.WAITLIST_LEFT }
  },

  async confirm(id: number, coachId: number, role: string) {
    logger.info('BOOKING_CONFIRM_START', { id })
    const booking = await prisma.booking.findUnique({ where: { id }, include: { course: true } })
    if (!booking) {
      throw new AppError(
        `Booking[id=${id}] confirm failed: id not found role=${role}`,
        404,
        ErrorCodes.BOOKING_NOT_FOUND,
        'Booking',
        'id',
        role
      )
    }
    if (role === UserRole.COACH && booking.course.coachId !== coachId) {
      throw new AppError(
        `Booking[id=${id}] confirm failed: coach not match role=${role}`,
        403,
        ErrorCodes.COURSE_COACH_REQUIRED,
        'Booking',
        'course.coach_id',
        role
      )
    }
    assertTransition(booking, BookingStatus.CONFIRMED, role)
    const updated = await prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CONFIRMED, waitlistPosition: null },
      include: { course: { include: { coach: true } } }
    })
    logger.info('BOOKING_CONFIRM_SUCCESS', { id })
    return toBookingDto(updated)
  },

  async complete(id: number, userId: number, role: string) {
    logger.info('BOOKING_COMPLETE_START', { id })
    const booking = await prisma.booking.findUnique({ where: { id }, include: { course: true } })
    if (!booking) {
      throw new AppError(
        `Booking[id=${id}] complete failed: id not found role=${role}`,
        404,
        ErrorCodes.BOOKING_NOT_FOUND,
        'Booking',
        'id',
        role
      )
    }
    if (role === UserRole.STUDENT && booking.userId !== userId) {
      throw new AppError(
        `Booking[id=${id}] complete failed: user_id not match role=${role}`,
        403,
        ErrorCodes.BOOKING_NOT_FOUND,
        'Booking',
        'user_id',
        role
      )
    }
    assertTransition(booking, BookingStatus.COMPLETED, role)
    const updated = await prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.COMPLETED, waitlistPosition: null },
      include: { course: { include: { coach: true } } }
    })
    logger.info('BOOKING_COMPLETE_SUCCESS', { id })
    return toBookingDto(updated)
  },

  async cancel(id: number, userId: number, role: string) {
    logger.info('BOOKING_CANCEL_START', { id })
    const booking = await prisma.booking.findUnique({ where: { id }, include: { course: true } })
    if (!booking) {
      throw new AppError(
        `Booking[id=${id}] cancel failed: id not found role=${role}`,
        404,
        ErrorCodes.BOOKING_NOT_FOUND,
        'Booking',
        'id',
        role
      )
    }

    const owner = role === UserRole.STUDENT && booking.userId === userId
    const coach = role === UserRole.COACH && booking.course.coachId === userId
    const admin = role === UserRole.ADMIN

    if (!owner && !coach && !admin) {
      throw new AppError(
        `Booking[id=${id}] cancel failed: owner/coach not match role=${role}`,
        403,
        ErrorCodes.BOOKING_NOT_FOUND,
        'Booking',
        'user_id',
        role
      )
    }

    if (booking.status === BookingStatus.WAITLISTED) {
      const waitlist = await prisma.waitlist.findFirst({
        where: {
          userId: booking.userId,
          courseId: booking.courseId,
          scheduleTime: booking.scheduleTime
        }
      })
      if (waitlist) {
        await this.leaveWaitlist(booking.userId, waitlist.id, role)
      }
    }

    assertTransition(booking, BookingStatus.CANCELLED, role)
    const updated = await prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED, waitlistPosition: null },
      include: { course: { include: { coach: true } } }
    })

    logger.info('BOOKING_CANCEL_SUCCESS', { id })

    const promotedBooking = await promoteFirstWaitlist(booking.courseId, booking.scheduleTime, role)

    return {
      ...toBookingDto(updated),
      promoted: promotedBooking
        ? {
            userId: promotedBooking.userId,
            bookingId: promotedBooking.id
          }
        : null
    }
  }
}
