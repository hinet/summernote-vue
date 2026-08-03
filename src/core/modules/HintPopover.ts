// @ts-nocheck
/**
 * Minimal hint popover module — shows word hints when options.hint is configured.
 */
export default class HintPopover {
  constructor(context) {
    this.context = context;
    this.options = context.options;
    this.hint = this.options.hint;
  }

  shouldInitialize() {
    return !!this.hint;
  }

  initialize() {
    // Hint matching is available for plugins; UI can subscribe to triggerEvent('hint.show')
  }

  destroy() {}
}
