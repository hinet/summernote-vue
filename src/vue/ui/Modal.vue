<script setup lang="ts">
import { watch, onBeforeUnmount } from 'vue';

const props = defineProps<{
  modelValue: boolean;
  title: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  show: [];
}>();

function close() {
  emit('update:modelValue', false);
}

watch(
  () => props.modelValue,
  (v) => {
    document.body.style.overflow = v ? 'hidden' : '';
    if (v) emit('show');
  },
);

onBeforeUnmount(() => {
  document.body.style.overflow = '';
});
</script>

<template>
  <Teleport to="body">
    <div v-if="modelValue" class="note-modal open" role="dialog" aria-modal="true" @keydown.esc="close">
      <div class="note-modal-backdrop" @click="close" />
      <div class="note-modal-content">
        <div class="note-modal-header">
          <h4 class="note-modal-title">{{ title }}</h4>
          <button type="button" class="close" aria-label="Close" @click="close">&times;</button>
        </div>
        <div class="note-modal-body">
          <slot />
        </div>
        <div class="note-modal-footer">
          <slot name="footer" :close="close" />
        </div>
      </div>
    </div>
  </Teleport>
</template>
