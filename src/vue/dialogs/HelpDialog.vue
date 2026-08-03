<script setup lang="ts">
import { inject, computed } from 'vue';
import Modal from '../ui/Modal.vue';
import { EditorOptionsKey, EditorUiKey } from '../injection';
import env from '../../core/env';

const optionsRef = inject(EditorOptionsKey)!;
const ui = inject(EditorUiKey)!;
const lang = computed(() => optionsRef.value.langInfo);

const open = computed({
  get: () => ui.dialogs.help,
  set: (v: boolean) => {
    ui.dialogs.help = v;
  },
});

const shortcuts = computed(() => {
  const map = env.isMac ? optionsRef.value.keyMap.mac : optionsRef.value.keyMap.pc;
  return Object.entries(map).map(([key, cmd]) => ({
    key,
    label: lang.value.help[cmd] || cmd,
  }));
});
</script>

<template>
  <Modal v-model="open" :title="lang.options.help">
    <div v-for="item in shortcuts" :key="item.key" class="help-list-item">
      <label><kbd>{{ item.key }}</kbd></label>
      <span>{{ item.label }}</span>
    </div>
    <template #footer>
      <p class="text-center" style="width: 100%; margin: 0; text-align: center">
        <a href="https://summernote.org/" target="_blank" rel="noopener noreferrer">Summernote</a>
        ·
        <a href="https://github.com/summernote/summernote" target="_blank" rel="noopener noreferrer">Project</a>
        ·
        <a href="https://github.com/summernote/summernote/issues" target="_blank" rel="noopener noreferrer">Issues</a>
      </p>
    </template>
  </Modal>
</template>
