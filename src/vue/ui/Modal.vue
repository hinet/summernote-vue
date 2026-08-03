<script setup lang="ts">
import { watch, onBeforeUnmount } from 'vue';
import NoteIcon from './NoteIcon.vue';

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
  <!--
    Match original ModalUI: backdrop is a body-level sibling under the modal
    (z-index 1040), modal itself is 1050 — nesting backdrop inside modal with
    z-index 1040 covers .note-modal-content (z-index 1).
  -->
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="note-modal-backdrop open"
      @click="close"
    />
    <div
      v-if="modelValue"
      class="note-modal open"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      @keydown.esc="close"
    >
      <div class="note-modal-content">
        <div class="note-modal-header">
          <h4 class="note-modal-title">{{ title }}</h4>
          <button type="button" class="close" aria-label="Close" @click="close">
            <NoteIcon name="close" />
          </button>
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
