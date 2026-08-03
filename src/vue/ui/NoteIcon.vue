<script setup lang="ts">
import { computed } from 'vue';
import { getIconSvg } from './icons';

const props = defineProps<{
  name: string;
  icons?: Record<string, string>;
}>();

const svgHtml = computed(() => getIconSvg(props.name, props.icons));
</script>

<template>
  <span
    class="note-icon"
    aria-hidden="true"
    focusable="false"
    v-html="svgHtml"
  />
</template>
