<script setup lang="ts">
import { ref } from 'vue';
import { Summernote } from 'summernote-vue3';
import type { SummernoteOptions } from 'summernote-vue3';

const html = ref('<p>Hello <b>Summernote Vue</b>!</p>');
const lang = ref('en-US');
const airMode = ref(false);
const editorRef = ref<InstanceType<typeof Summernote> | null>(null);

const options = ref<Partial<SummernoteOptions>>({
  height: 280,
  focus: true,
  placeholder: 'Write something...',
});

function toggleAir() {
  airMode.value = !airMode.value;
  options.value = { ...options.value, airMode: airMode.value };
}

function toggleLang() {
  lang.value = lang.value === 'en-US' ? 'zh-CN' : 'en-US';
}

function onImageUpload(files: File[]) {
  console.log('imageUpload', files);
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
      ref="editorRef"
      v-model="html"
      :lang="lang"
      :options="options"
      @image-upload="onImageUpload"
      @change="(v) => console.log('change', v.length)"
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
  font-family: Georgia, 'Times New Roman', serif;
  background: #f3f0ea;
  color: #1c1a17;
}

.demo {
  max-width: 960px;
  margin: 0 auto;
  padding: 32px 20px 64px;
}

header h1 {
  margin: 0 0 8px;
  font-size: 2rem;
}

header p {
  margin: 0 0 16px;
  opacity: 0.75;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 20px;
}

.actions button {
  border: 1px solid #b7aea2;
  background: #fff;
  padding: 8px 12px;
  cursor: pointer;
}

.preview {
  margin-top: 28px;
}

.preview pre {
  background: #1c1a17;
  color: #f3f0ea;
  padding: 16px;
  overflow: auto;
  font-size: 13px;
}
</style>
