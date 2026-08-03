<script setup lang="ts">
import { inject, ref, onMounted, onBeforeUnmount } from 'vue';
import { EditorContextKey } from '../injection';

const ctx = inject(EditorContextKey)!;
const visible = ref(false);
const style = ref<Record<string, string>>({});
let target: HTMLElement | null = null;

function update(el: HTMLElement) {
  target = el;
  const rect = el.getBoundingClientRect();
  const editor = ctx.layoutInfo.editor.getBoundingClientRect();
  style.value = {
    display: 'block',
    left: `${rect.left - editor.left + ctx.layoutInfo.editor.scrollLeft}px`,
    top: `${rect.top - editor.top + ctx.layoutInfo.editor.scrollTop}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  };
  visible.value = true;
  ctx.invoke('editor.saveTarget', el);
}

function hide() {
  visible.value = false;
  target = null;
}

function onMouseDown(e: MouseEvent) {
  const t = e.target as HTMLElement;
  if (t && t.nodeName === 'IMG' && ctx.layoutInfo.editable.contains(t)) {
    update(t);
  } else if (!(e.target as HTMLElement).closest?.('.note-control-selection')) {
    hide();
  }
}

function onSizing(e: MouseEvent) {
  if (!target) return;
  e.preventDefault();
  e.stopPropagation();
  const startX = e.clientX;
  const startW = target.clientWidth;
  const ratio = target.clientHeight / target.clientWidth;

  const onMove = (ev: MouseEvent) => {
    if (!target) return;
    const w = startW + (ev.clientX - startX);
    target.style.width = `${Math.max(20, w)}px`;
    target.style.height = `${Math.max(20, w * ratio)}px`;
    update(target);
  };
  const onUp = () => {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
    ctx.invoke('editor.afterCommand');
  };
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
}

onMounted(() => {
  ctx.layoutInfo?.editable?.addEventListener('mousedown', onMouseDown);
});
onBeforeUnmount(() => {
  ctx.layoutInfo?.editable?.removeEventListener('mousedown', onMouseDown);
});
</script>

<template>
  <div class="note-handle">
    <div v-show="visible" class="note-control-selection" :style="style">
      <div class="note-control-selection-bg" />
      <div class="note-control-handle note-control-se note-control-sizing" @mousedown="onSizing" />
      <div class="note-control-selection-info" />
    </div>
  </div>
</template>
