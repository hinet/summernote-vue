<script setup lang="ts">
import { inject, computed } from 'vue';
import { EditorContextKey, EditorOptionsKey, EditorUiKey } from '../injection';
import NoteButton from '../ui/NoteButton.vue';
import NoteIcon from '../ui/NoteIcon.vue';

const ctx = inject(EditorContextKey)!;
const optionsRef = inject(EditorOptionsKey)!;
const ui = inject(EditorUiKey)!;

const lang = computed(() => optionsRef.value.langInfo);
const icons = computed(() => optionsRef.value.icons);
const pop = computed(() => ui.popovers);

function invoke(cmd: string, value?: unknown) {
  ctx.invoke(cmd, value);
  hide();
}

function hide() {
  ui.popovers.link = false;
  ui.popovers.image = false;
  ui.popovers.table = false;
  ui.popovers.air = false;
}

function openLinkDialog() {
  hide();
  ctx.invoke('editor.saveRange');
  ui.dialogs.link = true;
}

const style = computed(() => ({
  display: pop.value.link || pop.value.image || pop.value.table || pop.value.air ? 'block' : 'none',
  left: `${pop.value.x}px`,
  top: `${pop.value.y}px`,
}));
</script>

<template>
  <div class="note-popover bottom" :style="style">
    <div class="note-popover-arrow" />
    <div class="note-popover-content">
      <!-- link -->
      <div v-if="pop.link" class="note-btn-group">
        <NoteButton :tooltip="lang.link.edit" @click="openLinkDialog">
          <NoteIcon name="link" :icons="icons" />
        </NoteButton>
        <NoteButton :tooltip="lang.link.unlink" @click="invoke('editor.unlink')">
          <NoteIcon name="unlink" :icons="icons" />
        </NoteButton>
      </div>

      <!-- image -->
      <div v-if="pop.image" class="note-btn-group">
        <NoteButton :tooltip="lang.image.resizeFull" @click="invoke('editor.resize', '1')">
          100%
        </NoteButton>
        <NoteButton :tooltip="lang.image.resizeHalf" @click="invoke('editor.resize', '0.5')">
          50%
        </NoteButton>
        <NoteButton :tooltip="lang.image.resizeQuarter" @click="invoke('editor.resize', '0.25')">
          25%
        </NoteButton>
        <NoteButton :tooltip="lang.image.floatLeft" @click="invoke('editor.floatMe', 'left')">
          <NoteIcon name="floatLeft" :icons="icons" />
        </NoteButton>
        <NoteButton :tooltip="lang.image.floatRight" @click="invoke('editor.floatMe', 'right')">
          <NoteIcon name="floatRight" :icons="icons" />
        </NoteButton>
        <NoteButton :tooltip="lang.image.floatNone" @click="invoke('editor.floatMe', 'none')">
          <NoteIcon name="rollback" :icons="icons" />
        </NoteButton>
        <NoteButton :tooltip="lang.image.remove" @click="invoke('editor.removeMedia')">
          <NoteIcon name="trash" :icons="icons" />
        </NoteButton>
      </div>

      <!-- table -->
      <div v-if="pop.table" class="note-btn-group">
        <NoteButton :tooltip="lang.table.addRowAbove" @click="invoke('editor.addRow', 'top')">
          <NoteIcon name="rowAbove" :icons="icons" />
        </NoteButton>
        <NoteButton :tooltip="lang.table.addRowBelow" @click="invoke('editor.addRow', 'bottom')">
          <NoteIcon name="rowBelow" :icons="icons" />
        </NoteButton>
        <NoteButton :tooltip="lang.table.addColLeft" @click="invoke('editor.addCol', 'left')">
          <NoteIcon name="colBefore" :icons="icons" />
        </NoteButton>
        <NoteButton :tooltip="lang.table.addColRight" @click="invoke('editor.addCol', 'right')">
          <NoteIcon name="colAfter" :icons="icons" />
        </NoteButton>
        <NoteButton :tooltip="lang.table.delRow" @click="invoke('editor.deleteRow')">
          <NoteIcon name="rowRemove" :icons="icons" />
        </NoteButton>
        <NoteButton :tooltip="lang.table.delCol" @click="invoke('editor.deleteCol')">
          <NoteIcon name="colRemove" :icons="icons" />
        </NoteButton>
        <NoteButton :tooltip="lang.table.delTable" @click="invoke('editor.deleteTable')">
          <NoteIcon name="trash" :icons="icons" />
        </NoteButton>
      </div>

      <!-- air -->
      <div v-if="pop.air" class="note-btn-group">
        <NoteButton @click="invoke('editor.bold')"><NoteIcon name="bold" :icons="icons" /></NoteButton>
        <NoteButton @click="invoke('editor.underline')"><NoteIcon name="underline" :icons="icons" /></NoteButton>
        <NoteButton @click="invoke('editor.removeFormat')"><NoteIcon name="eraser" :icons="icons" /></NoteButton>
        <NoteButton @click="invoke('editor.insertUnorderedList')"><NoteIcon name="unorderedlist" :icons="icons" /></NoteButton>
        <NoteButton @click="openLinkDialog"><NoteIcon name="link" :icons="icons" /></NoteButton>
      </div>
    </div>
  </div>
</template>
