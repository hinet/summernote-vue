<script setup lang="ts">
import { inject, computed, ref } from 'vue';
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
const altView = computed(() => ui.codeview || ui.markdown);

const recentForeColor = ref(options.value.colorButton.foreColor);
const recentBackColor = ref(options.value.colorButton.backColor);

const recentColorStyle = computed(() => ({
  backgroundColor: recentBackColor.value,
  color: recentForeColor.value,
}));

const invertedKeyMap = computed(() => {
  const map = options.value.keyMap[env.isMac ? 'mac' : 'pc'] || {};
  const inverted: Record<string, string> = {};
  Object.keys(map).forEach((key) => {
    inverted[map[key]] = key;
  });
  return inverted;
});

function representShortcut(editorMethod: string) {
  if (!options.value.shortcuts) return '';
  let shortcut = invertedKeyMap.value[editorMethod];
  if (!shortcut) return '';
  if (env.isMac) {
    shortcut = shortcut.replace('CMD', '⌘').replace('SHIFT', '⇧');
  }
  shortcut = shortcut
    .replace('BACKSLASH', '\\')
    .replace('SLASH', '/')
    .replace('LEFTBRACKET', '[')
    .replace('RIGHTBRACKET', ']');
  return ` (${shortcut})`;
}

function applyRecentColor() {
  invoke('editor.color', {
    foreColor: recentForeColor.value,
    backColor: recentBackColor.value,
  });
}

function onForeColor(color: string) {
  recentForeColor.value = color;
  invoke('editor.foreColor', color);
}

function onBackColor(color: string) {
  recentBackColor.value = color;
  invoke('editor.color', { backColor: color });
}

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
    ui.markdown = !!ctx.invoke('markdown.isActivated');
    return;
  }
  if (name === 'markdown') {
    ctx.invoke('markdown.toggle');
    ui.markdown = !!ctx.invoke('markdown.isActivated');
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
  const map: Record<string, { label: string; shortcut?: string }> = {
    bold: { label: lang.value.font.bold, shortcut: 'bold' },
    italic: { label: lang.value.font.italic, shortcut: 'italic' },
    underline: { label: lang.value.font.underline, shortcut: 'underline' },
    strikethrough: { label: lang.value.font.strikethrough, shortcut: 'strikethrough' },
    clear: { label: lang.value.font.clear, shortcut: 'removeFormat' },
    ul: { label: lang.value.lists.unordered, shortcut: 'insertUnorderedList' },
    ol: { label: lang.value.lists.ordered, shortcut: 'insertOrderedList' },
    link: { label: lang.value.link.link, shortcut: 'linkDialog.show' },
    picture: { label: lang.value.image.image },
    video: { label: lang.value.video.video },
    table: { label: lang.value.table.table },
    fullscreen: { label: lang.value.options.fullscreen },
    codeview: { label: lang.value.options.codeview },
    markdown: { label: lang.value.options.markdown },
    help: { label: lang.value.options.help },
    undo: { label: lang.value.history.undo, shortcut: 'undo' },
    redo: { label: lang.value.history.redo, shortcut: 'redo' },
    hr: { label: lang.value.hr.insert, shortcut: 'insertHorizontalRule' },
  };
  const item = map[name];
  if (!item) return name;
  return item.label + (item.shortcut ? representShortcut(item.shortcut) : '');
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
    markdown: 'markdown',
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

function onTablePick(dim: string, close?: () => void) {
  invoke('editor.insertTable', dim);
  close?.();
}
</script>

<template>
  <template v-for="(group, gi) in options.toolbar" :key="gi">
    <div class="note-btn-group">
      <template v-for="btn in group[1]" :key="btn">
        <Dropdown v-if="btn === 'style'" class="note-style" menu-class="dropdown-style">
          <template #trigger="{ toggle }">
            <NoteButton :tooltip="lang.style.style" :disabled="altView" @click="toggle">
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

        <Dropdown v-else-if="btn === 'fontname'" menu-class="dropdown-fontname">
          <template #trigger="{ toggle }">
            <NoteButton :tooltip="lang.font.name" :disabled="altView" @click="toggle">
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

        <Dropdown v-else-if="btn === 'fontsize'" menu-class="dropdown-fontsize">
          <template #trigger="{ toggle }">
            <NoteButton :tooltip="lang.font.size" :disabled="altView" @click="toggle">
              <span class="note-current-fontsize">{{ currentStyle['font-size'] || '12' }}</span>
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

          <Dropdown v-else-if="btn === 'color'" class="note-color note-color-all">
            <template #trigger="{ toggle }">
              <NoteButton
                class="note-current-color-button"
                :tooltip="lang.color.recent"
                :disabled="altView"
                @click="applyRecentColor"
              >
                <NoteIcon
                  name="font"
                  :icons="icons"
                  class="note-recent-color"
                  :style="recentColorStyle"
                />
              </NoteButton>
              <NoteButton class="dropdown-toggle" :tooltip="lang.color.more" :disabled="altView" @click="toggle">
                <NoteIcon name="caret" :icons="icons" />
              </NoteButton>
            </template>
            <div class="note-holder" @click.stop>
              <div class="note-palette">
                <div class="note-palette-title">{{ lang.color.background }}</div>
                <ColorPalette
                  :colors="options.colors"
                  :colors-name="options.colorsName"
                  @select="onBackColor"
                />
              </div>
              <div class="note-palette">
                <div class="note-palette-title">{{ lang.color.foreground }}</div>
                <ColorPalette
                  :colors="options.colors"
                  :colors-name="options.colorsName"
                  @select="onForeColor"
                />
              </div>
            </div>
          </Dropdown>

          <Dropdown v-else-if="btn === 'paragraph'" class="note-para">
            <template #trigger="{ toggle }">
              <NoteButton
                class="dropdown-toggle"
                :tooltip="lang.paragraph.paragraph"
                :disabled="altView"
                @click="toggle"
              >
                <NoteIcon name="alignLeft" :icons="icons" />
                <NoteIcon name="caret" :icons="icons" />
              </NoteButton>
            </template>
            <div class="note-btn-group note-align" @click.stop>
              <NoteButton
                :tooltip="lang.paragraph.left + representShortcut('justifyLeft')"
                @click="invoke('editor.justifyLeft')"
              >
                <NoteIcon name="alignLeft" :icons="icons" />
              </NoteButton>
              <NoteButton
                :tooltip="lang.paragraph.center + representShortcut('justifyCenter')"
                @click="invoke('editor.justifyCenter')"
              >
                <NoteIcon name="alignCenter" :icons="icons" />
              </NoteButton>
              <NoteButton
                :tooltip="lang.paragraph.right + representShortcut('justifyRight')"
                @click="invoke('editor.justifyRight')"
              >
                <NoteIcon name="alignRight" :icons="icons" />
              </NoteButton>
              <NoteButton
                :tooltip="lang.paragraph.justify + representShortcut('justifyFull')"
                @click="invoke('editor.justifyFull')"
              >
                <NoteIcon name="alignJustify" :icons="icons" />
              </NoteButton>
            </div>
            <div class="note-btn-group note-list" @click.stop>
              <NoteButton
                :tooltip="lang.paragraph.outdent + representShortcut('outdent')"
                @click="invoke('editor.outdent')"
              >
                <NoteIcon name="outdent" :icons="icons" />
              </NoteButton>
              <NoteButton
                :tooltip="lang.paragraph.indent + representShortcut('indent')"
                @click="invoke('editor.indent')"
              >
                <NoteIcon name="indent" :icons="icons" />
              </NoteButton>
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

          <Dropdown v-else-if="btn === 'table'" menu-class="note-table">
            <template #trigger="{ toggle }">
              <NoteButton :tooltip="lang.table.table" :disabled="altView" @click="toggle">
                <NoteIcon name="table" :icons="icons" />
                <NoteIcon name="caret" :icons="icons" />
              </NoteButton>
            </template>
            <template #default="{ close }">
              <TablePicker
                :max-col="options.insertTableMaxSize.col"
                :max-row="options.insertTableMaxSize.row"
                @pick="(dim) => onTablePick(dim, close)"
              />
            </template>
          </Dropdown>

          <NoteButton
            v-else
            :class="{
              'btn-fullscreen': btn === 'fullscreen',
              'btn-codeview': btn === 'codeview',
              'btn-markdown': btn === 'markdown',
              'note-codeview-keep':
                btn === 'fullscreen' || btn === 'codeview' || btn === 'markdown' || btn === 'help',
            }"
            :tooltip="tooltipFor(btn)"
            :disabled="
              altView &&
              btn !== 'fullscreen' &&
              btn !== 'codeview' &&
              btn !== 'markdown' &&
              btn !== 'help'
            "
            :active="
              btn === 'fullscreen'
                ? ui.fullscreen
                : btn === 'codeview'
                  ? ui.codeview
                  : btn === 'markdown'
                    ? ui.markdown
                    : ['bold', 'italic', 'underline', 'strikethrough', 'superscript', 'subscript'].includes(btn)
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
</template>
