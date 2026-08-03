import Summernote from './vue/Summernote.vue';
import { defaultOptions, defaultIcons } from './defaults';
import { registerPlugin, unregisterPlugin } from './core/plugins';
import { EditorContext } from './core/EditorContext';
import { enUS } from './i18n/en-US';
import { zhCN } from './i18n/zh-CN';
import dom from './core/dom';
import range from './core/range';
import lists from './core/lists';
import type { App } from 'vue';

import './styles/summernote/ensureFont';
import './styles/summernote-lite.scss';

export {
  Summernote,
  defaultOptions,
  defaultIcons,
  registerPlugin,
  unregisterPlugin,
  EditorContext,
  enUS,
  zhCN,
  dom,
  range,
  lists,
};

export type {
  SummernoteOptions,
  DeepPartial,
  LangInfo,
  LayoutInfo,
  ModuleFactory,
  ModuleInstance,
  SummernoteCallbacks,
  ToolbarDef,
  MarkdownOptions,
} from './types';

export { htmlToMarkdown, markdownToHtml } from './core/markdown/convert';

export default Summernote;

export function install(app: App): void {
  app.component('Summernote', Summernote);
}
