<script setup lang="ts">
import { inject, computed } from 'vue';
import { EditorContextKey, EditorOptionsKey, EditorUiKey } from '../injection';
import NoteButton from '../ui/NoteButton.vue';
import NoteIcon from '../ui/NoteIcon.vue';
import Dropdown from '../ui/Dropdown.vue';
import ColorPalette from '../ui/ColorPalette.vue';
import TablePicker from '../ui/TablePicker.vue';
import env from '../../core/env';

const ctx = inject(EditorContextKey)!;
const optionsRef = inject(EditorOptionsKey)!;
const ui = inject(EditorUiKey)!;

const options = computed(() => optionsRef.value);
const lang = computed(() => options.value.langInfo);
const icons = computed(() => options.value.icons);
const currentStyle = computed(() => ui.currentStyle as Record<string, unknown>);

function invoke(cmd: string, value?: unknown) {
  ctx.invoke(cmd, value);
  updateStyle();
}

function updateStyle() {
  const style = ctx.invoke('editor.currentStyle') as Record<string, unknown> | undefined;
  if (style) Object.assign(ui.currentStyle, style);
}

function isActive(styleName: string) {
  return !!currentStyle.value?.[styleName];
}

function openDialog(name: 'link' | 'image' | 'video' | 'help') {
  ctx.invoke('editor.saveRange');
  ui.dialogs[name] = true;
}

function styleLabel(tag: string | { title: string; tag: string }) {
  if (typeof tag === 'string') return lang.value.style[tag] || tag;
  return tag.title;
}

function styleValue(tag: string | { title: string; tag: string; value?: string }) {
  if (typeof tag === 'string') return tag;
  return tag.value || tag.tag;
}

const fontNames = computed(() =>
  options.value.fontNames.filter(
    (name) => options.value.fontNamesIgnoreCheck.includes(name) || env.isFontInstalled(name),
  ),
);

function runSimple(name: string) {
  if (name === 'link') return openDialog('link');
  if (name === 'picture') return openDialog('image');
  if (name === 'video') return openDialog('video');
  if (name === 'help') return openDialog('help');
  if (name === 'fullscreen') {
    ctx.invoke('fullscreen.toggle');
    ui.fullscreen = !!ctx.invoke('fullscreen.isFullscreen');
    return;
  }
  if (name === 'codeview') {
    ctx.invoke('codeview.toggle');
    ui.codeview = !!ctx.invoke('codeview.isActivated');
    return;
  }
  const map: Record<string, string> = {
    bold: 'bold',
    italic: 'italic',
    underline: 'underline',
    strikethrough: 'strikethrough',
    superscript: 'superscript',
    subscript: 'subscript',
    clear: 'removeFormat',
    ul: 'insertUnorderedList',
    ol: 'insertOrderedList',
    hr: 'insertHorizontalRule',
    undo: 'undo',
    redo: 'redo',
  };
  if (map[name]) invoke(`editor.${map[name]}`);
}

function tooltipFor(name: string) {
  const map: Record<string, string> = {
    bold: lang.value.font.bold,
    italic: lang.value.font.italic,
    underline: lang.value.font.underline,
    strikethrough: lang.value.font.strikethrough,
    clear: lang.value.font.clear,
    ul: lang.value.lists.unordered,
    ol: lang.value.lists.ordered,
    link: lang.value.link.link,
    picture: lang.value.image.image,
    video: lang.value.video.video,
    table: lang.value.table.table,
    fullscreen: lang.value.options.fullscreen,
    codeview: lang.value.options.codeview,
    help: lang.value.options.help,
    undo: lang.value.history.undo,
    redo: lang.value.history.redo,
    hr: lang.value.hr.insert,
  };
  return map[name] || name;
}

function iconFor(name: string) {
  const map: Record<string, string> = {
    bold: 'bold',
    italic: 'italic',
    underline: 'underline',
    strikethrough: 'strikethrough',
    clear: 'eraser',
    ul: 'unorderedlist',
    ol: 'orderedlist',
    link: 'link',
    picture: 'picture',
    video: 'video',
    table: 'table',
    fullscreen: 'arrowsAlt',
    codeview: 'code',
    help: 'question',
    undo: 'undo',
    redo: 'redo',
    hr: 'minus',
    style: 'magic',
    fontname: 'font',
    color: 'font',
    paragraph: 'alignLeft',
  };
  return map[name] || name;
}

function onStylePick(tag: string | { title: string; tag: string; value?: string }, close: () => void) {
  invoke('editor.formatBlock', styleValue(tag));
  close();
}

function onFontPick(name: string, close: () => void) {
  invoke('editor.fontName', name);
  close();
}

function onSizePick(size: string, close: () => void) {
  invoke('editor.fontSize', size);
  close();
}

function onHeightPick(h: string, close: () => void) {
  invoke('editor.lineHeight', h);
  close();
}

function onTablePick(dim: string) {
  invoke('editor.insertTable', dim);
}
</script>

<template>
  <div class="note-toolbar" role="toolbar" @mousedown.prevent>
    <template v-for="(group, gi) in options.toolbar" :key="gi">
      <div class="note-btn-group">
        <template v-for="btn in group[1]" :key="btn">
          <Dropdown v-if="btn === 'style'">
            <template #trigger="{ toggle }">
              <NoteButton :tooltip="lang.style.style" @click="toggle">
                <NoteIcon :name="iconFor('style')" :icons="icons" />
                <NoteIcon name="caret" :icons="icons" />
              </NoteButton>
            </template>
            <template #default="{ close }">
              <a
                v-for="tag in options.styleTags"
                :key="styleValue(tag)"
                class="note-dropdown-item"
                href="#"
                role="listitem"
                @click.prevent="onStylePick(tag, close)"
              >
                {{ styleLabel(tag) }}
              </a>
            </template>
          </Dropdown>

          <Dropdown v-else-if="btn === 'fontname'">
            <template #trigger="{ toggle }">
              <NoteButton :tooltip="lang.font.name" @click="toggle">
                <span class="note-current-fontname">{{ currentStyle['font-family'] || 'Font' }}</span>
                <NoteIcon name="caret" :icons="icons" />
              </NoteButton>
            </template>
            <template #default="{ close }">
              <a
                v-for="name in fontNames"
                :key="name"
                class="note-dropdown-item"
                href="#"
                :style="{ fontFamily: name }"
                @click.prevent="onFontPick(name, close)"
              >
                {{ name }}
              </a>
            </template>
          </Dropdown>

          <Dropdown v-else-if="btn === 'fontsize'">
            <template #trigger="{ toggle }">
              <NoteButton :tooltip="lang.font.size" @click="toggle">
                <span>{{ currentStyle['font-size'] || '12' }}</span>
                <NoteIcon name="caret" :icons="icons" />
              </NoteButton>
            </template>
            <template #default="{ close }">
              <a
                v-for="size in options.fontSizes"
                :key="size"
                class="note-dropdown-item"
                href="#"
                @click.prevent="onSizePick(size, close)"
              >
                {{ size }}
              </a>
            </template>
          </Dropdown>

          <Dropdown v-else-if="btn === 'color'">
            <template #trigger="{ toggle }">
              <NoteButton :tooltip="lang.color.foreground" @click="toggle">
                <NoteIcon name="font" :icons="icons" />
                <NoteIcon name="caret" :icons="icons" />
              </NoteButton>
            </template>
            <div class="note-palette" @click.stop>
              <div class="note-palette-title">{{ lang.color.foreground }}</div>
              <ColorPalette
                :colors="options.colors"
                :colors-name="options.colorsName"
                @select="(c) => invoke('editor.foreColor', c)"
              />
              <div class="note-palette-title">{{ lang.color.background }}</div>
              <ColorPalette
                :colors="options.colors"
                :colors-name="options.colorsName"
                @select="(c) => invoke('editor.color', { backColor: c })"
              />
            </div>
          </Dropdown>

          <Dropdown v-else-if="btn === 'paragraph'">
            <template #trigger="{ toggle }">
              <NoteButton :tooltip="lang.paragraph.paragraph" @click="toggle">
                <NoteIcon name="alignLeft" :icons="icons" />
                <NoteIcon name="caret" :icons="icons" />
              </NoteButton>
            </template>
            <div class="note-align" @click.stop>
              <div class="note-btn-group">
                <NoteButton :tooltip="lang.paragraph.left" @click="invoke('editor.justifyLeft')">
                  <NoteIcon name="alignLeft" :icons="icons" />
                </NoteButton>
                <NoteButton :tooltip="lang.paragraph.center" @click="invoke('editor.justifyCenter')">
                  <NoteIcon name="alignCenter" :icons="icons" />
                </NoteButton>
                <NoteButton :tooltip="lang.paragraph.right" @click="invoke('editor.justifyRight')">
                  <NoteIcon name="alignRight" :icons="icons" />
                </NoteButton>
                <NoteButton :tooltip="lang.paragraph.justify" @click="invoke('editor.justifyFull')">
                  <NoteIcon name="alignJustify" :icons="icons" />
                </NoteButton>
              </div>
              <div class="note-btn-group">
                <NoteButton :tooltip="lang.paragraph.outdent" @click="invoke('editor.outdent')">
                  <NoteIcon name="outdent" :icons="icons" />
                </NoteButton>
                <NoteButton :tooltip="lang.paragraph.indent" @click="invoke('editor.indent')">
                  <NoteIcon name="indent" :icons="icons" />
                </NoteButton>
              </div>
            </div>
          </Dropdown>

          <Dropdown v-else-if="btn === 'height'">
            <template #trigger="{ toggle }">
              <NoteButton :tooltip="lang.font.height" @click="toggle">
                <NoteIcon name="textHeight" :icons="icons" />
                <NoteIcon name="caret" :icons="icons" />
              </NoteButton>
            </template>
            <template #default="{ close }">
              <a
                v-for="h in options.lineHeights"
                :key="h"
                class="note-dropdown-item"
                href="#"
                @click.prevent="onHeightPick(h, close)"
              >
                {{ h }}
              </a>
            </template>
          </Dropdown>

          <Dropdown v-else-if="btn === 'table'">
            <template #trigger="{ toggle }">
              <NoteButton :tooltip="lang.table.table" @click="toggle">
                <NoteIcon name="table" :icons="icons" />
                <NoteIcon name="caret" :icons="icons" />
              </NoteButton>
            </template>
            <TablePicker
              :max-col="options.insertTableMaxSize.col"
              :max-row="options.insertTableMaxSize.row"
              @pick="onTablePick"
            />
          </Dropdown>

          <NoteButton
            v-else
            :tooltip="tooltipFor(btn)"
            :active="
              ['bold', 'italic', 'underline', 'strikethrough', 'superscript', 'subscript'].includes(btn)
                ? isActive(btn)
                : false
            "
            @click="runSimple(btn)"
          >
            <NoteIcon :name="iconFor(btn)" :icons="icons" />
          </NoteButton>
        </template>
      </div>
    </template>
  </div>
</template>
