<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';

/** Original Summernote table dimension picker (em-based overlay). */
const props = defineProps<{
  maxCol: number;
  maxRow: number;
}>();

const emit = defineEmits<{
  pick: [dim: string];
}>();

const PX_PER_EM = 18;
const catcherEl = ref<HTMLElement | null>(null);
const hoverCol = ref(1);
const hoverRow = ref(1);

const catcherStyle = computed(() => ({
  width: `${props.maxCol}em`,
  height: `${props.maxRow}em`,
}));

const highlightedStyle = computed(() => ({
  width: `${hoverCol.value}em`,
  height: `${hoverRow.value}em`,
}));

const unhighlightedStyle = computed(() => {
  const c = hoverCol.value;
  const r = hoverRow.value;
  return {
    width: `${c > 3 && c < props.maxCol ? c + 1 : 5}em`,
    height: `${r > 3 && r < props.maxRow ? r + 1 : 5}em`,
  };
});

function posFromEvent(event: MouseEvent) {
  const target = event.currentTarget as HTMLElement;
  let x = event.offsetX;
  let y = event.offsetY;
  // Firefox may not set offsetX/Y reliably on all targets
  if (x === undefined || y === undefined) {
    const rect = target.getBoundingClientRect();
    x = event.clientX - rect.left;
    y = event.clientY - rect.top;
  }
  return {
    c: Math.min(props.maxCol, Math.ceil(x / PX_PER_EM) || 1),
    r: Math.min(props.maxRow, Math.ceil(y / PX_PER_EM) || 1),
  };
}

function onMove(event: MouseEvent) {
  const dim = posFromEvent(event);
  hoverCol.value = dim.c;
  hoverRow.value = dim.r;
}

function onPick(event: MouseEvent) {
  event.preventDefault();
  event.stopPropagation();
  const dim = posFromEvent(event);
  hoverCol.value = dim.c;
  hoverRow.value = dim.r;
  // Original format: "{col}x{row}"
  emit('pick', `${dim.c}x${dim.r}`);
}

onMounted(() => {
  // Match original default data-value="1x1"
  hoverCol.value = 1;
  hoverRow.value = 1;
});
</script>

<template>
  <div class="note-dimension-picker">
    <div
      ref="catcherEl"
      class="note-dimension-picker-mousecatcher"
      :style="catcherStyle"
      data-event="insertTable"
      :data-value="`${hoverCol}x${hoverRow}`"
      @mousemove="onMove"
      @mouseup="onPick"
    />
    <div class="note-dimension-picker-highlighted" :style="highlightedStyle" />
    <div class="note-dimension-picker-unhighlighted" :style="unhighlightedStyle" />
  </div>
  <div class="note-dimension-display">{{ hoverCol }} x {{ hoverRow }}</div>
</template>
