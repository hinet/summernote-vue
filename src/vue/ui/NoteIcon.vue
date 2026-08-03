<script setup lang="ts">
import { computed } from 'vue';
import { defaultIcons } from '../../defaults';

/**
 * Mirrors original Summernote `ui.icon(className)`:
 *   <i class="note-icon-bold"/>
 * Glyphs come from the summernote icon font (::before + @font-face).
 */
const props = defineProps<{
  name: string;
  icons?: Record<string, string>;
}>();

const iconClass = computed(() => {
  if (props.name.startsWith('note-icon-') || props.name.includes(' ')) {
    return props.name;
  }
  const map = props.icons ?? defaultIcons;
  return map[props.name] ?? `note-icon-${props.name}`;
});
</script>

<template>
  <i :class="iconClass" aria-hidden="true" />
</template>
