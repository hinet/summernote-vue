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
    <table class="note-modal-table">
      <tbody>
        <tr v-for="item in shortcuts" :key="item.key">
          <td><kbd>{{ item.key }}</kbd></td>
          <td>{{ item.label }}</td>
        </tr>
      </tbody>
    </table>
    <template #footer="{ close }">
      <button type="button" class="btn btn-default note-btn" @click="close()">{{ lang.shortcut.close }}</button>
    </template>
  </Modal>
</template>
