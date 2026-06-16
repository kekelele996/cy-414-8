<template>
  <div class="waitlist-rules-tip">
    <div class="rules-header" @click="toggleExpand">
      <Info :size="18" class="info-icon" />
      <span class="title">候补排队规则</span>
      <ChevronDown :size="18" class="expand-icon" :class="{ 'is-expanded': expanded }" />
    </div>
    <transition name="expand">
      <div v-if="expanded" class="rules-content">
        <div class="rule-item">
          <div class="rule-icon cancel-icon">
            <XCircle :size="16" />
          </div>
          <div class="rule-text">
            <strong>取消递补</strong>
            <p>{{ Messages.WAITLIST_RULE_CANCEL_NOTIFY }}</p>
          </div>
        </div>
        <div class="rule-item">
          <div class="rule-icon promote-icon">
            <ArrowUpCircle :size="16" />
          </div>
          <div class="rule-text">
            <strong>自动递补</strong>
            <p>{{ Messages.WAITLIST_RULE_AUTO_PROMOTE }}</p>
          </div>
        </div>
        <div class="rule-item">
          <div class="rule-icon capacity-icon">
            <Users :size="16" />
          </div>
          <div class="rule-text">
            <strong>容量限制</strong>
            <p>{{ Messages.WAITLIST_RULE_MAX }}</p>
          </div>
        </div>
        <div v-if="waitlistInfo" class="waitlist-status">
          <div class="status-item">
            <span>当前预约</span>
            <strong :class="{ 'is-full': waitlistInfo.isFull }">
              {{ waitlistInfo.currentBookings }}/{{ waitlistInfo.maxCapacity }}
            </strong>
          </div>
          <div class="status-item">
            <span>候补人数</span>
            <strong>{{ waitlistInfo.waitlistCount }}</strong>
          </div>
          <div v-if="waitlistInfo.myPosition" class="status-item my-position">
            <span>我的排位</span>
            <strong class="position-highlight">#{{ waitlistInfo.myPosition }}</strong>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Info, ChevronDown, XCircle, ArrowUpCircle, Users } from '@lucide/vue'
import { Messages } from '@/constants/messages'
import type { CourseWaitlistInfo } from '@/types/domain'

defineProps<{
  waitlistInfo?: CourseWaitlistInfo | null
  defaultExpanded?: boolean
}>()

const expanded = ref(false)

function toggleExpand() {
  expanded.value = !expanded.value
}
</script>

<style scoped>
.waitlist-rules-tip {
  background: linear-gradient(135deg, #fff7ed, #ffedd5);
  border: 1px solid #fed7aa;
  border-radius: 8px;
  overflow: hidden;
}

.rules-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  cursor: pointer;
  user-select: none;
}

.info-icon {
  color: #c2410c;
  flex-shrink: 0;
}

.title {
  flex: 1;
  font-weight: 700;
  color: #9a3412;
}

.expand-icon {
  color: #c2410c;
  transition: transform 0.2s ease;
  flex-shrink: 0;
}

.expand-icon.is-expanded {
  transform: rotate(180deg);
}

.rules-content {
  padding: 0 16px 16px;
  border-top: 1px solid #fed7aa;
}

.rule-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 12px;
}

.rule-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 2px;
}

.cancel-icon {
  background: #fef2f2;
  color: #ef4444;
}

.promote-icon {
  background: #dcfce7;
  color: #22c55e;
}

.capacity-icon {
  background: #dbeafe;
  color: #3b82f6;
}

.rule-text strong {
  display: block;
  color: #9a3412;
  font-size: 14px;
  margin-bottom: 2px;
}

.rule-text p {
  margin: 0;
  color: #78350f;
  font-size: 13px;
  line-height: 1.5;
}

.waitlist-status {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px dashed #fed7aa;
}

.status-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px;
  background: white;
  border-radius: 6px;
}

.status-item span {
  font-size: 12px;
  color: #78350f;
}

.status-item strong {
  font-size: 18px;
  color: #9a3412;
}

.status-item strong.is-full {
  color: #ef4444;
}

.my-position strong.position-highlight {
  color: #c2410c;
  font-size: 22px;
}

.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}

.expand-enter-to,
.expand-leave-from {
  opacity: 1;
  max-height: 500px;
}

@media (max-width: 480px) {
  .waitlist-status {
    grid-template-columns: 1fr;
  }
}
</style>
