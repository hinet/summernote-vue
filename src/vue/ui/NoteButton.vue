<script setup lang="ts">
import { ref, computed, inject, nextTick, onBeforeUnmount, useAttrs } from 'vue';
import { EditorOptionsKey } from '../injection';

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  active?: boolean;
  disabled?: boolean;
  tooltip?: string;
  ariaLabel?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
}>();

const emit = defineEmits<{
  click: [event: MouseEvent];
}>();

const attrs = useAttrs();
const optionsRef = inject(EditorOptionsKey, null);
const btnEl = ref<HTMLButtonElement | null>(null);
const tipEl = ref<HTMLElement | null>(null);
const visible = ref(false);
const placed = ref(false);
const pos = ref({ top: 0, left: 0 });
let hideTimer: ReturnType<typeof setTimeout> | null = null;

const placement = computed(() => props.placement || 'bottom');

const tooltipEnabled = computed(() => {
  if (!props.tooltip) return false;
  if (!optionsRef) return true;
  return !!optionsRef.value.tooltip;
});

function clearHideTimer() {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
}

function updatePosition() {
  if (!btnEl.value || !tipEl.value) return;
  const rect = btnEl.value.getBoundingClientRect();
  const tw = tipEl.value.offsetWidth;
  const th = tipEl.value.offsetHeight;
  const p = placement.value;

  if (p === 'bottom') {
    pos.value = {
      top: rect.bottom,
      left: rect.left + rect.width / 2 - tw / 2,
    };
  } else if (p === 'top') {
    pos.value = {
      top: rect.top - th,
      left: rect.left + rect.width / 2 - tw / 2,
    };
  } else if (p === 'left') {
    pos.value = {
      top: rect.top + rect.height / 2 - th / 2,
      left: rect.left - tw,
    };
  } else {
    pos.value = {
      top: rect.top + rect.height / 2 - th / 2,
      left: rect.right,
    };
  }
  placed.value = true;
}

async function show() {
  if (!tooltipEnabled.value || props.disabled) return;
  clearHideTimer();
  visible.value = true;
  placed.value = false;
  await nextTick();
  updatePosition();
}

function hide() {
  placed.value = false;
  visible.value = false;
  clearHideTimer();
  hideTimer = setTimeout(() => {
    hideTimer = null;
  }, 200);
}

function onClick(e: MouseEvent) {
  hide();
  emit('click', e);
}

onBeforeUnmount(() => {
  clearHideTimer();
  visible.value = false;
});
</script>

<template>
  <button
    ref="btnEl"
    type="button"
    class="note-btn"
    :class="[{ active }, attrs.class]"
    :disabled="disabled"
    :aria-label="ariaLabel || tooltip"
    tabindex="-1"
    v-bind="{ ...attrs, class: undefined }"
    @mouseenter="show"
    @mouseleave="hide"
    @focus="show"
    @blur="hide"
    @click="onClick"
  >
    <slot />
  </button>

  <Teleport to="body">
    <div
      v-if="visible && tooltipEnabled"
      ref="tipEl"
      class="note-tooltip"
      :class="[placement, { in: placed }]"
      role="tooltip"
      :style="{
        position: 'fixed',
        top: `${pos.top}px`,
        left: `${pos.left}px`,
        pointerEvents: 'none',
      }"
    >
      <div class="note-tooltip-arrow" />
      <div class="note-tooltip-content">{{ tooltip }}</div>
    </div>
  </Teleport>
</template>
