<template>
  <div class="section-band">
    <section class="grid-4">
      <div class="metric-tile">
        <span>待确认</span>
        <strong>{{ stats.pending }}</strong>
      </div>
      <div class="metric-tile">
        <span>已确认</span>
        <strong>{{ stats.confirmed }}</strong>
      </div>
      <div class="metric-tile">
        <span>已完成</span>
        <strong>{{ stats.completed }}</strong>
      </div>
      <div class="metric-tile waitlist-tile">
        <span>候补中</span>
        <strong>{{ stats.waitlisted }}</strong>
      </div>
    </section>

    <section class="panel waitlist-rules-panel">
      <div class="rules-header">
        <Info :size="20" class="info-icon" />
        <span>候补排队规则</span>
      </div>
      <div class="rules-content">
        <p><strong>取消规则：</strong>学员取消后自动通知候补首位学员递补</p>
        <p><strong>递补规则：</strong>系统自动将首位候补转为待确认预约</p>
        <p><strong>容量规则：</strong>每个时段最多可候补10人</p>
      </div>
    </section>

    <section v-if="bookingStore.list.length" class="list-stack">
      <article v-for="booking in bookingStore.list" :key="booking.id" class="booking-row">
        <div>
          <h3>{{ booking.course?.title || `课程 #${booking.courseId}` }}</h3>
          <p>{{ formatDateTime(booking.scheduleTime) }} · {{ booking.note || '无备注' }}</p>
          <p v-if="booking.status === BookingStatus.WAITLISTED && booking.waitlistPosition" class="waitlist-position">
            <Clock :size="14" />
            当前候补排位：第 <strong>{{ booking.waitlistPosition }}</strong> 位
          </p>
        </div>
        <div class="status-wrapper">
          <BookingStatusBadge :status="booking.status" />
          <span v-if="booking.status === BookingStatus.WAITLISTED" class="waitlist-badge">
            #{{ booking.waitlistPosition }}
          </span>
        </div>
        <div class="toolbar">
          <el-tooltip content="取消预约" placement="top">
            <el-button
              v-if="canCancel(booking.status)"
              :icon="XCircle"
              circle
              @click="bookingStore.setStatus(booking.id, BookingStatus.CANCELLED)"
            />
          </el-tooltip>
          <el-tooltip content="完成打卡" placement="top">
            <el-button
              v-if="canComplete(booking.status)"
              type="primary"
              :icon="CheckCircle2"
              circle
              @click="bookingStore.setStatus(booking.id, BookingStatus.COMPLETED)"
            />
          </el-tooltip>
          <el-tooltip content="退出候补" placement="top">
            <el-button
              v-if="booking.status === BookingStatus.WAITLISTED"
              type="warning"
              :icon="LogOut"
              circle
              @click="handleLeaveWaitlist(booking)"
            />
          </el-tooltip>
        </div>
      </article>
    </section>
    <EmptyState v-else title="还没有预约" description="预约课程后会在这里跟踪确认和打卡状态" />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { CheckCircle2, XCircle, Clock, Info, LogOut } from '@lucide/vue'
import BookingStatusBadge from '@/components/common/BookingStatusBadge.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import {
  BookingActionVisibleMatrix,
  BookingStatus,
  type BookingStatusValue
} from '@/constants/booking'
import { Messages } from '@/constants/messages'
import { useBookingStats } from '@/hooks/useBookingStats'
import { useBookingStore } from '@/stores/bookingStore'
import { formatDateTime } from '@/utils/dateFormat'
import type { Booking } from '@/types/domain'

const bookingStore = useBookingStore()
const { stats } = useBookingStats()

const canCancel = (status: BookingStatusValue) => BookingActionVisibleMatrix[status].includes('cancel')
const canComplete = (status: BookingStatusValue) =>
  BookingActionVisibleMatrix[status].includes('complete')

async function handleLeaveWaitlist(booking: Booking) {
  try {
    await ElMessageBox.confirm('确定要退出该课程的候补队列吗？', '退出候补', {
      confirmButtonText: '确定退出',
      cancelButtonText: '再想想',
      type: 'warning'
    })

    const waitlistItem = bookingStore.waitlist.find(
      (w) => w.courseId === booking.courseId && w.scheduleTime === booking.scheduleTime
    )
    if (waitlistItem) {
      await bookingStore.leaveWaitlist(waitlistItem.id)
    } else {
      await bookingStore.setStatus(booking.id, BookingStatus.CANCELLED)
    }
    await bookingStore.loadBookings()
  } catch {
    ElMessage.info('已取消操作')
  }
}

onMounted(async () => {
  await Promise.all([bookingStore.loadBookings(), bookingStore.loadMyWaitlist()])
})
</script>

<style scoped>
.grid-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.waitlist-tile {
  background: linear-gradient(135deg, #fff7ed, #ffedd5);
  border: 1px solid #fed7aa;
}

.waitlist-tile strong {
  color: #c2410c;
}

.waitlist-rules-panel {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 16px 20px;
  margin-top: 16px;
}

.rules-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  color: var(--ink);
  margin-bottom: 12px;
}

.info-icon {
  color: var(--accent);
}

.rules-content {
  display: grid;
  gap: 8px;
}

.rules-content p {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
}

.rules-content strong {
  color: var(--ink);
}

.waitlist-position {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  color: #c2410c;
  font-size: 13px;
}

.waitlist-position strong {
  color: #9a3412;
}

.status-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
}

.waitlist-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  height: 24px;
  padding: 0 8px;
  background: linear-gradient(135deg, #ffedd5, #fed7aa);
  color: #9a3412;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 700;
}

@media (max-width: 720px) {
  .grid-4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
