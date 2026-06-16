<template>
  <div class="section-band">
    <section class="panel profile-panel">
      <AvatarUploader v-model="form.avatar" :nickname="form.nickname" />

      <el-form label-position="top" class="profile-form">
        <el-form-item label="昵称">
          <el-input v-model="form.nickname" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" disabled />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role" disabled>
            <el-option
              v-for="(label, value) in UserRoleLabel"
              :key="value"
              :label="label"
              :value="value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="性别">
          <el-input v-model="form.gender" />
        </el-form-item>
        <el-form-item label="身高 cm">
          <el-input-number v-model="form.height" :min="120" :max="230" />
        </el-form-item>
        <el-form-item label="体重 kg">
          <el-input-number v-model="form.weight" :min="30" :max="200" :step="0.1" />
        </el-form-item>
      </el-form>

      <div class="toolbar">
        <el-button type="primary" :icon="Save" @click="save">保存资料</el-button>
        <el-button :icon="LogIn" @click="auth.login()">演示登录</el-button>
      </div>
    </section>

    <section v-if="waitlistBookings.length > 0" class="panel waitlist-section">
      <div class="section-header">
        <Clock :size="20" class="section-icon" />
        <h3>我的候补队列</h3>
        <el-tag type="warning" effect="plain">{{ waitlistBookings.length }} 个候补中</el-tag>
      </div>

      <div class="waitlist-list">
        <div v-for="booking in waitlistBookings" :key="booking.id" class="waitlist-item">
          <div class="waitlist-info">
            <h4>{{ booking.course?.title || `课程 #${booking.courseId}` }}</h4>
            <p>{{ formatDateTime(booking.scheduleTime) }}</p>
          </div>
          <div class="waitlist-position-badge">
            <span class="position-label">候补排位</span>
            <span class="position-number">#{{ booking.waitlistPosition }}</span>
          </div>
          <el-button
            type="warning"
            :icon="LogOut"
            size="small"
            @click="handleLeaveWaitlist(booking)"
          >
            退出候补
          </el-button>
        </div>
      </div>

      <div class="waitlist-rules-mini">
        <Info :size="14" />
        <span>{{ Messages.FRONTEND_WAITLIST_RULE_CANCEL }}</span>
      </div>
    </section>

    <section v-if="upcomingBookings.length > 0" class="panel upcoming-section">
      <div class="section-header">
        <CalendarCheck :size="20" class="section-icon" />
        <h3>即将开始</h3>
      </div>
      <div class="upcoming-list">
        <div v-for="booking in upcomingBookings" :key="booking.id" class="upcoming-item">
          <BookingStatusBadge :status="booking.status" />
          <span>{{ booking.course?.title || `课程 #${booking.courseId}` }}</span>
          <span class="upcoming-time">{{ formatDateTime(booking.scheduleTime) }}</span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { reactive, watchEffect, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { LogIn, Save, Clock, Info, LogOut, CalendarCheck } from '@lucide/vue'
import AvatarUploader from '@/components/common/AvatarUploader.vue'
import BookingStatusBadge from '@/components/common/BookingStatusBadge.vue'
import { UserRoleLabel } from '@/constants/user'
import { BookingStatus } from '@/constants/booking'
import { Messages } from '@/constants/messages'
import { useAuthStore } from '@/stores/authStore'
import { useBookingStore } from '@/stores/bookingStore'
import { userApi } from '@/api/user'
import { formatDateTime } from '@/utils/dateFormat'
import type { Booking } from '@/types/domain'

const auth = useAuthStore()
const bookingStore = useBookingStore()

const form = reactive({
  nickname: '',
  phone: '',
  avatar: '',
  role: auth.role,
  gender: '',
  height: 168,
  weight: 58
})

const waitlistBookings = computed(() =>
  bookingStore.list.filter((item) => item.status === BookingStatus.WAITLISTED)
)

const upcomingBookings = computed(() =>
  bookingStore.list
    .filter((item) => [BookingStatus.PENDING, BookingStatus.CONFIRMED].includes(item.status))
    .slice(0, 3)
)

watchEffect(() => {
  if (!auth.user) return
  form.nickname = auth.user.nickname
  form.phone = auth.user.phone
  form.avatar = auth.user.avatar || ''
  form.role = auth.user.role
  form.gender = auth.user.gender || ''
  form.height = auth.user.height || 168
  form.weight = auth.user.weight || 58
})

async function save() {
  try {
    auth.user = await userApi.updateMe(form)
  } catch {
    if (auth.user) {
      auth.user = { ...auth.user, ...form }
    }
  }
  ElMessage.success('个人资料已保存')
}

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
.profile-panel {
  display: grid;
  gap: 24px;
  max-width: 900px;
}

.profile-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 18px;
}

.waitlist-section,
.upcoming-section {
  margin-top: 24px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 20px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.section-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}

.section-icon {
  color: var(--accent);
}

.waitlist-list {
  display: grid;
  gap: 12px;
}

.waitlist-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: linear-gradient(135deg, #fff7ed, #ffedd5);
  border: 1px solid #fed7aa;
  border-radius: 8px;
}

.waitlist-info {
  flex: 1;
  min-width: 0;
}

.waitlist-info h4 {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
}

.waitlist-info p {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
}

.waitlist-position-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 16px;
  background: white;
  border-radius: 8px;
  border: 1px solid #fed7aa;
}

.position-label {
  font-size: 12px;
  color: var(--muted);
}

.position-number {
  font-size: 24px;
  font-weight: 800;
  color: #c2410c;
}

.waitlist-rules-mini {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 13px;
}

.upcoming-list {
  display: grid;
  gap: 10px;
}

.upcoming-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: var(--bg);
  border-radius: 6px;
}

.upcoming-item span:not(.upcoming-time) {
  flex: 1;
  font-weight: 500;
  color: var(--ink);
}

.upcoming-time {
  color: var(--muted);
  font-size: 14px;
}

@media (max-width: 620px) {
  .profile-form {
    grid-template-columns: 1fr;
  }

  .waitlist-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .upcoming-item {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
