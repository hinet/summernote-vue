<script setup lang="ts">
defineProps<{
  active?: boolean;
  disabled?: boolean;
  tooltip?: string;
  ariaLabel?: string;
}>();

defineEmits<{
  click: [event: MouseEvent];
}>();
</script>

<template>
  <button
    type="button"
    class="note-btn"
    :class="{ active }"
    :disabled="disabled"
    :title="tooltip"
    :aria-label="ariaLabel || tooltip"
    tabindex="-1"
    @click="$emit('click', $event)"
  >
    <slot />
  </button>
</template>
