<script setup lang="ts">
import { inject, ref, watch, computed } from 'vue';
import Modal from '../ui/Modal.vue';
import { EditorContextKey, EditorOptionsKey, EditorUiKey } from '../injection';
import range from '../../core/range';

const ctx = inject(EditorContextKey)!;
const optionsRef = inject(EditorOptionsKey)!;
const ui = inject(EditorUiKey)!;

const lang = computed(() => optionsRef.value.langInfo);
const text = ref('');
const url = ref('');
const isNewWindow = ref(true);

const open = computed({
  get: () => ui.dialogs.link,
  set: (v: boolean) => {
    ui.dialogs.link = v;
  },
});

watch(open, (v) => {
  if (!v) return;
  const linkInfo = ctx.invoke('editor.getLinkInfo') as {
    text?: string;
    url?: string;
    isNewWindow?: boolean;
  } | undefined;
  text.value = linkInfo?.text || '';
  url.value = linkInfo?.url || '';
  isNewWindow.value = linkInfo?.isNewWindow ?? optionsRef.value.linkTargetBlank;
  ctx.triggerEvent('dialogShown');
});

function insert() {
  ctx.invoke('editor.restoreRange');
  ctx.invoke('editor.createLink', {
    text: text.value,
    url: url.value,
    isNewWindow: isNewWindow.value,
    range: range.createFromSelection(),
  });
  open.value = false;
}
</script>

<template>
  <Modal v-model="open" :title="lang.link.insert">
    <div class="form-group note-form-group">
      <label>{{ lang.link.textToDisplay }}</label>
      <input v-model="text" class="note-link-text form-control note-form-control" type="text" />
    </div>
    <div class="form-group note-form-group">
      <label>{{ lang.link.url }}</label>
      <input v-model="url" class="note-link-url form-control note-form-control" type="text" />
    </div>
    <div class="checkbox">
      <label>
        <input v-model="isNewWindow" type="checkbox" /> {{ lang.link.openInNewWindow }}
      </label>
    </div>
    <template #footer="{ close }">
      <button type="button" class="btn btn-default note-btn" @click="close()">{{ lang.shortcut.close }}</button>
      <button type="button" class="btn btn-primary note-btn note-btn-primary" :disabled="!url" @click="insert">
        {{ lang.link.insert }}
      </button>
    </template>
  </Modal>
</template>
