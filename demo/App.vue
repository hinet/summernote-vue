<script setup lang="ts">
import { ref, computed } from 'vue';
import { Summernote } from 'summernote-vue3';
import type { SummernoteOptions } from 'summernote-vue3';

const html = ref('<p>Hello <b>Summernote Vue</b>!</p>');
const lang = ref('en-US');
const airMode = ref(false);
const editorRef = ref<InstanceType<typeof Summernote> | null>(null);

const options = computed<Partial<SummernoteOptions>>(() => ({
  height: 280,
  focus: true,
  placeholder: 'Write something...',
  airMode: airMode.value,
}));

function toggleAir() {
  airMode.value = !airMode.value;
}

function toggleLang() {
  lang.value = lang.value === 'en-US' ? 'zh-CN' : 'en-US';
}

function onImageUpload(files: File[]) {
  // Demo: insert as data URLs
  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || '');
      if (src) editorRef.value?.invoke('editor.insertImage', src, file.name);
    };
    reader.readAsDataURL(file);
  });
}

function insertSample() {
  editorRef.value?.invoke('editor.pasteHTML', '<p>Inserted via <code>invoke</code></p>');
}
</script>

<template>
  <div class="demo">
    <header>
      <h1>summernote-vue3</h1>
      <p>Vue 3 + TypeScript rewrite of Summernote</p>
      <div class="actions">
        <button type="button" @click="toggleLang">Lang: {{ lang }}</button>
        <button type="button" @click="toggleAir">Air mode: {{ airMode }}</button>
        <button type="button" @click="insertSample">Insert via API</button>
      </div>
    </header>

    <Summernote
      :key="`${lang}-${airMode}`"
      ref="editorRef"
      v-model="html"
      :lang="lang"
      :options="options"
      @image-upload="onImageUpload"
    />

    <section class="preview">
      <h2>v-model output</h2>
      <pre>{{ html }}</pre>
    </section>
  </div>
</template>

<style>
html,
body {
  margin: 0;
  font-family: sans-serif;
  background: #f5f5f5;
  color: #333;
}

.demo {
  max-width: 960px;
  margin: 0 auto;
  padding: 32px 20px 64px;
}

header h1 {
  margin: 0 0 8px;
  font-size: 1.75rem;
}

header p {
  margin: 0 0 16px;
  color: #777;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 20px;
}

.actions button {
  border: 1px solid #dae0e5;
  background: #fff;
  border-radius: 3px;
  padding: 6px 12px;
  cursor: pointer;
  font-size: 14px;
}

.actions button:hover {
  background: #ebebeb;
}

.preview {
  margin-top: 28px;
}

.preview h2 {
  font-size: 1rem;
  margin: 0 0 8px;
}

.preview pre {
  background: #222;
  color: #ccc;
  padding: 16px;
  overflow: auto;
  font-size: 13px;
  border-radius: 4px;
  margin: 0;
}
</style>
