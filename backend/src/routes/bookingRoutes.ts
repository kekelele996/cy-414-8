import { Router } from 'express'
import { UserRole } from '../constants/user'
import { bookingController } from '../controllers/bookingController'
import { auth } from '../middlewares/auth'
import { bookingRateLimiter, generalRateLimiter } from '../middlewares/rateLimiter'
import { roleCheck } from '../middlewares/roleCheck'
import { asyncHandler } from '../utils/asyncHandler'

export const bookingRoutes = Router()

bookingRoutes.get('/bookings', auth, generalRateLimiter, asyncHandler(bookingController.list))
bookingRoutes.get('/bookings/upcoming', auth, generalRateLimiter, asyncHandler(bookingController.upcoming))
bookingRoutes.get('/bookings/waitlist/info', auth, generalRateLimiter, asyncHandler(bookingController.getWaitlistInfo))
bookingRoutes.get('/bookings/waitlist/my', auth, generalRateLimiter, asyncHandler(bookingController.getMyWaitlist))
bookingRoutes.post('/bookings', auth, roleCheck([UserRole.STUDENT, UserRole.ADMIN]), bookingRateLimiter, asyncHandler(bookingController.create))
bookingRoutes.post('/bookings/waitlist', auth, roleCheck([UserRole.STUDENT, UserRole.ADMIN]), bookingRateLimiter, asyncHandler(bookingController.joinWaitlist))
bookingRoutes.delete('/bookings/waitlist/:id', auth, roleCheck([UserRole.STUDENT, UserRole.ADMIN]), bookingRateLimiter, asyncHandler(bookingController.leaveWaitlist))
bookingRoutes.patch('/bookings/:id/confirm', auth, roleCheck([UserRole.COACH, UserRole.ADMIN]), bookingRateLimiter, asyncHandler(bookingController.confirm))
bookingRoutes.patch('/bookings/:id/complete', auth, roleCheck([UserRole.STUDENT, UserRole.COACH, UserRole.ADMIN]), bookingRateLimiter, asyncHandler(bookingController.complete))
bookingRoutes.patch('/bookings/:id/cancel', auth, roleCheck([UserRole.STUDENT, UserRole.COACH, UserRole.ADMIN]), bookingRateLimiter, asyncHandler(bookingController.cancel))
