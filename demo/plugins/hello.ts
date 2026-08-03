import type { ModuleInstance } from '../../src/types';

/** Example plugin verifying registerPlugin extension point. */
export default class HelloPlugin implements ModuleInstance {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(private context: any) {}

  shouldInitialize() {
    return true;
  }

  initialize() {
    this.context.memo('button.hello', () => {
      console.log('Hello plugin ready');
    });
    this.context.triggerEvent('hello.init');
  }

  destroy() {}
}
