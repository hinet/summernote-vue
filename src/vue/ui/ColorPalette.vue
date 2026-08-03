<script setup lang="ts">
defineProps<{
  colors: string[][];
  colorsName: string[][];
}>();

const emit = defineEmits<{
  select: [color: string];
}>();
</script>

<template>
  <div class="note-color-palette">
    <div v-for="(row, ri) in colors" :key="ri" class="note-color-row">
      <button
        v-for="(color, ci) in row"
        :key="ci"
        type="button"
        class="note-color-btn"
        :style="{ backgroundColor: color }"
        :title="colorsName[ri]?.[ci] || color"
        :data-value="color"
        @click="emit('select', color)"
      />
    </div>
  </div>
</template>
