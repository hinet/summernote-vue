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
  url.value = linkInfo?.url || 'http://';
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
    <div class="note-form-group">
      <label class="note-form-label">{{ lang.link.textToDisplay }}</label>
      <input v-model="text" class="note-link-text note-input" type="text" />
    </div>
    <div class="note-form-group">
      <label class="note-form-label">{{ lang.link.url }}</label>
      <input v-model="url" class="note-link-url note-input" type="text" />
    </div>
    <div v-if="!optionsRef.disableLinkTarget" class="checkbox">
      <label>
        <input v-model="isNewWindow" type="checkbox" />
        {{ lang.link.openInNewWindow }}
      </label>
    </div>
    <template #footer="{ close }">
      <button type="button" class="note-btn" @click="close()">{{ lang.shortcut.close }}</button>
      <button
        type="button"
        class="note-btn note-btn-primary note-link-btn"
        :disabled="!url"
        @click="insert"
      >
        {{ lang.link.insert }}
      </button>
    </template>
  </Modal>
</template>
