<script setup lang="ts">
import { inject, ref, watch, computed } from 'vue';
import Modal from '../ui/Modal.vue';
import { EditorContextKey, EditorOptionsKey, EditorUiKey } from '../injection';

const ctx = inject(EditorContextKey)!;
const optionsRef = inject(EditorOptionsKey)!;
const ui = inject(EditorUiKey)!;

const lang = computed(() => optionsRef.value.langInfo);
const url = ref('');
const fileInput = ref<HTMLInputElement | null>(null);

const open = computed({
  get: () => ui.dialogs.image,
  set: (v: boolean) => {
    ui.dialogs.image = v;
  },
});

watch(open, (v) => {
  if (v) {
    url.value = '';
    if (fileInput.value) fileInput.value.value = '';
    ctx.triggerEvent('dialogShown');
  }
});

function insertUrl() {
  ctx.invoke('editor.restoreRange');
  ctx.invoke('editor.insertImage', url.value);
  open.value = false;
}

function onFiles(e: Event) {
  const files = Array.from((e.target as HTMLInputElement).files || []);
  if (!files.length) return;
  ctx.invoke('editor.restoreRange');
  ctx.invoke('editor.insertImagesOrCallback', files);
  open.value = false;
}
</script>

<template>
  <Modal v-model="open" :title="lang.image.insert">
    <div class="form-group note-form-group note-group-select-from-files">
      <label>{{ lang.image.selectFromFiles }}</label>
      <input
        ref="fileInput"
        class="note-image-input form-control note-form-control"
        type="file"
        :accept="optionsRef.acceptImageFileTypes"
        multiple
        @change="onFiles"
      />
    </div>
    <div class="form-group note-form-group">
      <label>{{ lang.image.url }}</label>
      <input v-model="url" class="note-image-url form-control note-form-control" type="text" />
    </div>
    <template #footer="{ close }">
      <button type="button" class="btn btn-default note-btn" @click="close()">{{ lang.shortcut.close }}</button>
      <button type="button" class="btn btn-primary note-btn note-btn-primary" :disabled="!url" @click="insertUrl">
        {{ lang.image.insert }}
      </button>
    </template>
  </Modal>
</template>
