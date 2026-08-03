# summernote-vue3

Vue 3 + TypeScript rewrite of [Summernote](https://summernote.org) as a standalone component library.

- No jQuery
- No Bootstrap runtime dependency
- Lite-style UI with `note-*` class names
- `v-model` HTML binding + `invoke` API

## Install

```bash
npm install summernote-vue3 vue
```

```ts
import { createApp } from 'vue';
import { Summernote } from 'summernote-vue3';
import 'summernote-vue3/style.css';

createApp({
  components: { Summernote },
}).mount('#app');
```

## Usage

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Summernote } from 'summernote-vue3';
import 'summernote-vue3/style.css';

const html = ref('<p>Hello</p>');
</script>

<template>
  <Summernote
    v-model="html"
    lang="zh-CN"
    :options="{ height: 300, placeholder: 'Write...' }"
    @image-upload="(files) => console.log(files)"
  />
</template>
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `string` | `''` | HTML content (`v-model`) |
| `options` | `DeepPartial<SummernoteOptions>` | defaults | Toolbar, popover, keymap, etc. |
| `lang` | `string` | `'en-US'` | Built-in: `en-US`, `zh-CN` |
| `disabled` | `boolean` | `false` | Disable editing |
| `placeholder` | `string` | â€?| Placeholder text |

## Events

Mapped from classic Summernote callbacks:

`init`, `change`, `focus`, `blur`, `enter`, `keydown`, `keyup`, `paste`, `scroll`, `imageUpload`, `imageUploadError`, `imageLinkInsert`, `changeCodeview`, `dialogShown`, `disable`, `destroy`

## Exposed API

```ts
const editor = ref();
editor.value.code();                 // get HTML
editor.value.code('<p>Hi</p>');      // set HTML
editor.value.invoke('editor.bold');
editor.value.focus();
editor.value.reset();
editor.value.enable();
editor.value.disable();
```

## Options vs classic Summernote

Most options from classic `$.summernote` are supported (`toolbar`, `popover`, `airMode`, `height`, `keyMap`, `fontNames`, `colors`, `historyLimit`, codeview filters, etc.).

Differences:

| Classic jQuery | summernote-vue3 |
| --- | --- |
| `$('#el').summernote(opts)` | `<Summernote v-model :options />` |
| `$('#el').summernote('code')` | `ref.code()` / `v-model` |
| `$('#el').summernote('bold')` | `ref.invoke('editor.bold')` |
| `callbacks.onChange` | `@change` / `v-model` |
| `$.summernote.plugins` | `registerPlugin(name, factory)` |
| bs3/bs4/bs5 skins | lite skin only |

## Plugins

```ts
import { registerPlugin } from 'summernote-vue3';

registerPlugin('hello', class Hello {
  constructor(private context: any) {}
  shouldInitialize() { return true; }
  initialize() {
    this.context.memo('button.hello', () => {
      // custom button factory if needed
    });
  }
  destroy() {}
});
```

## Development

```bash
npm install
npm run dev      # demo at http://localhost:5173
npm run build    # library build
npm test
```

Legacy jQuery source is kept under `legacy/` for reference.

## License

MIT
