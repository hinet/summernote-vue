<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps<{
  menuClass?: string;
}>();

const open = ref(false);
const root = ref<HTMLElement | null>(null);

function toggle(e?: Event) {
  e?.preventDefault();
  e?.stopPropagation();
  open.value = !open.value;
}

function close() {
  open.value = false;
}

function onDocClick(e: MouseEvent) {
  if (!root.value?.contains(e.target as Node)) close();
}

onMounted(() => document.addEventListener('click', onDocClick));
onBeforeUnmount(() => document.removeEventListener('click', onDocClick));

defineExpose({ close, open, toggle });
</script>

<template>
  <div ref="root" class="note-btn-group" :class="{ open }">
    <slot name="trigger" :toggle="toggle" :open="open" />
    <div v-show="open" class="note-dropdown-menu" :class="props.menuClass" role="list">
      <slot :close="close" :open="open" />
    </div>
  </div>
</template>
