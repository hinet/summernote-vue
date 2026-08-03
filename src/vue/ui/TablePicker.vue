<script setup lang="ts">
import { ref, computed } from 'vue';

const props = defineProps<{
  maxCol: number;
  maxRow: number;
}>();

const emit = defineEmits<{
  pick: [dim: string];
}>();

const hoverCol = ref(0);
const hoverRow = ref(0);

const cells = computed(() => {
  const rows = [];
  for (let r = 1; r <= props.maxRow; r++) {
    const cols = [];
    for (let c = 1; c <= props.maxCol; c++) {
      cols.push({ r, c, active: r <= hoverRow.value && c <= hoverCol.value });
    }
    rows.push(cols);
  }
  return rows;
});

function onEnter(c: number, r: number) {
  hoverCol.value = c;
  hoverRow.value = r;
}

function pick() {
  if (hoverCol.value && hoverRow.value) {
    emit('pick', `${hoverRow.value}x${hoverCol.value}`);
  }
}
</script>

<template>
  <div class="note-dimension-picker" @mouseleave="hoverCol = 0; hoverRow = 0">
    <div class="note-dimension-picker-mousecatcher" @click="pick">
      <div v-for="(row, ri) in cells" :key="ri" class="note-dimension-picker-row">
        <div
          v-for="cell in row"
          :key="`${cell.r}-${cell.c}`"
          class="note-dimension-picker-unhighlighted"
          :class="{ 'note-dimension-picker-highlighted': cell.active }"
          @mouseenter="onEnter(cell.c, cell.r)"
        />
      </div>
    </div>
    <div class="note-dimension-display">{{ hoverRow }} x {{ hoverCol }}</div>
  </div>
</template>
