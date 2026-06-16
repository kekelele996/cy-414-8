<template>
  <article class="course-card">
    <div class="course-head">
      <div>
        <span v-if="course.reason" class="reason">{{ course.reason }}</span>
        <h3>{{ course.title }}</h3>
      </div>
      <span class="price">{{ formatPrice(course.price) }}</span>
    </div>

    <p>{{ course.description }}</p>

    <div class="meta-grid">
      <span><Timer :size="16" />{{ course.duration }} 分钟</span>
      <span><Users :size="16" />{{ course.maxCapacity }} 人</span>
      <span><CalendarClock :size="16" />{{ nextSchedule }}</span>
    </div>

    <div class="course-foot">
      <CoachAvatar :coach="course.coach" />
      <el-dropdown
        v-if="course.schedule.length"
        trigger="click"
        @command="handleBook"
        @visible-change="handleDropdownVisibleChange"
      >
        <el-button type="primary" :icon="CalendarPlus" :loading="loadingInfo">
          {{ buttonText }}
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item
              v-for="slot in course.schedule"
              :key="slot"
              :command="slot"
              :class="{ 'is-disabled': !canBookSlot(slot) }"
            >
              <div class="slot-item">
                <span>{{ formatSchedule(slot) }}</span>
                <span v-if="getSlotInfo(slot)?.isFull" class="slot-full">已满</span>
                <span v-else-if="getSlotInfo(slot)?.waitlistCount" class="slot-waitlist">
                  候补 {{ getSlotInfo(slot)?.waitlistCount }}
                </span>
              </div>
              <div v-if="getSlotInfo(slot)?.myPosition" class="slot-my-position">
                我的排位：#{{ getSlotInfo(slot)?.myPosition }}
              </div>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <div v-if="showWaitlistTip" class="waitlist-tip">
      <Info :size="14" />
      <span>该时段已约满，点击可加入候补队列</span>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref, toRef, watch } from 'vue'
import { CalendarClock, CalendarPlus, Timer, Users, Info } from '@lucide/vue'
import type { Course } from '@/types/domain'
import CoachAvatar from './CoachAvatar.vue'
import { formatPrice, formatSchedule } from '@/utils/formatters'
import { useCoachSchedule } from '@/hooks/useCoachSchedule'
import { useBookingStore } from '@/stores/bookingStore'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Messages } from '@/constants/messages'
import type { CourseWaitlistInfo } from '@/types/domain'

const props = defineProps<{
  course: Course
}>()

const emit = defineEmits<{
  book: [course: Course, scheduleTime: string, joinWaitlist?: boolean]
}>()

const courseRef = computed(() => toRef(props, 'course').value)
const { nextSchedule } = useCoachSchedule(courseRef)
const bookingStore = useBookingStore()

const loadingInfo = ref(false)
const slotInfoMap = ref(new Map<string, CourseWaitlistInfo>())
const showWaitlistTip = ref(false)

const buttonText = computed(() => {
  if (loadingInfo.value) return '加载中...'
  return '预约'
})

function getSlotInfo(slot: string): CourseWaitlistInfo | undefined {
  return slotInfoMap.value.get(slot)
}

function canBookSlot(slot: string): boolean {
  const info = getSlotInfo(slot)
  if (!info) return true
  return !info.isFull || info.canJoinWaitlist
}

async function loadSlotInfos() {
  loadingInfo.value = true
  try {
    const infos = await Promise.all(
      props.course.schedule.map(async (slot) => {
        const info = await bookingStore.getWaitlistInfo(props.course.id, slot)
        return { slot, info }
      })
    )
    slotInfoMap.value.clear()
    infos.forEach(({ slot, info }) => {
      if (info) slotInfoMap.value.set(slot, info)
    })
    const hasFullSlot = props.course.schedule.some(
      (slot) => getSlotInfo(slot)?.isFull
    )
    showWaitlistTip.value = hasFullSlot
  } catch {
    slotInfoMap.value.clear()
  } finally {
    loadingInfo.value = false
  }
}

function handleDropdownVisibleChange(visible: boolean) {
  if (visible) {
    loadSlotInfos()
  }
}

async function handleBook(value: string | number | object) {
  const scheduleTime = String(value)
  const info = getSlotInfo(scheduleTime)

  if (info?.isFull && !info.canJoinWaitlist) {
    ElMessage.warning('该时段候补队列已满，请选择其他时段')
    return
  }

  if (info?.isFull && info.canJoinWaitlist) {
    try {
      await ElMessageBox.confirm(
        `${Messages.FRONTEND_COURSE_FULL}\n\n${Messages.FRONTEND_WAITLIST_RULE_CANCEL}\n${Messages.FRONTEND_WAITLIST_RULE_PROMOTE}\n${Messages.FRONTEND_WAITLIST_RULE_MAX}`,
        '加入候补队列',
        {
          confirmButtonText: '加入候补',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
      emit('book', props.course, scheduleTime, true)
    } catch {
      ElMessage.info('已取消操作')
    }
  } else {
    emit('book', props.course, scheduleTime, false)
  }
}

watch(
  () => props.course.id,
  () => {
    slotInfoMap.value.clear()
    showWaitlistTip.value = false
  }
)
</script>

<style scoped>
.course-card {
  display: grid;
  gap: 16px;
  min-width: 0;
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--surface);
}

.course-head,
.course-foot {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  min-width: 0;
}

h3 {
  margin: 4px 0 0;
  color: var(--ink);
  font-size: 20px;
  line-height: 1.25;
}

p {
  min-height: 44px;
  margin: 0;
  color: var(--muted);
  line-height: 1.55;
}

.reason {
  color: var(--accent);
  font-size: 12px;
  font-weight: 800;
}

.price {
  flex: 0 0 auto;
  color: var(--green);
  font-size: 24px;
  font-weight: 900;
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.meta-grid span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--muted);
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.slot-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.slot-full {
  color: #ef4444;
  font-size: 12px;
  font-weight: 700;
}

.slot-waitlist {
  color: #f59e0b;
  font-size: 12px;
  font-weight: 600;
}

.slot-my-position {
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px solid var(--line);
  color: var(--accent);
  font-size: 12px;
}

.is-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.waitlist-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  background: linear-gradient(135deg, #fff7ed, #ffedd5);
  border: 1px solid #fed7aa;
  border-radius: 6px;
  color: #9a3412;
  font-size: 13px;
}

@media (max-width: 680px) {
  .course-head,
  .course-foot {
    align-items: stretch;
    flex-direction: column;
  }

  .meta-grid {
    grid-template-columns: 1fr;
  }
}
</style>
