import type { ModuleFactory } from '../types';

export const pluginRegistry: Record<string, ModuleFactory> = {};

export function registerPlugin(name: string, factory: ModuleFactory): void {
  pluginRegistry[name] = factory;
}

export function unregisterPlugin(name: string): void {
  delete pluginRegistry[name];
}
