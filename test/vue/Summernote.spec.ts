import { describe, it, expect } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { nextTick } from 'vue';
import Summernote from '../../src/vue/Summernote.vue';

describe('Summernote.vue', () => {
  it('renders editor and binds v-model', async () => {
    const wrapper = mount(Summernote, {
      props: {
        modelValue: '<p>Hello</p>',
        options: { height: 120 },
      },
      attachTo: document.body,
    });

    await flushPromises();
    await nextTick();
    await nextTick();

    expect(wrapper.find('.note-editor').exists()).toBe(true);
    expect(wrapper.find('.note-editable').exists()).toBe(true);
    expect(wrapper.find('.note-toolbar').exists()).toBe(true);

    const editable = wrapper.find('.note-editable').element as HTMLElement;
    expect(editable.innerHTML).toContain('Hello');

    const exposed = wrapper.vm as unknown as {
      code: (html?: string) => string | void;
      invoke: (ns: string, ...args: unknown[]) => unknown;
    };
    exposed.code('<p>World</p>');
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.flat()).toContain('<p>World</p>');

    wrapper.unmount();
  });
});
