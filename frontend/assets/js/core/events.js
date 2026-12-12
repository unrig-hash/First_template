/**
 * @file core/events.js
 * Tiny publish/subscribe bus. Features announce changes ("cart:changed") and the UI reacts,
 * so modules never need to import each other just to refresh the screen.
 */
const listeners = {};
/** Subscribe to an event. */
export const subscribe = (name, fn) => (listeners[name] ||= []).push(fn);
/** Announce an event with optional data. */
export const emit = (name, data) => (listeners[name] || []).forEach((fn) => fn(data));
