// Runtime polyfills. MUST be imported before any other code (first import in
// app/_layout.tsx) so the globals exist before libraries reference them.
//
// React Native's Hermes engine has no global `Event` constructor. But
// livekit-client (>=2.15) does `eventOrError instanceof Event` inside its
// reconnect *abort handler*. Without `Event`, every reconnect attempt throws
// "ReferenceError: Property 'Event' doesn't exist", the rejection goes
// uncaught, reconnection never completes, and the call drops on any network
// blip (ping timeout). A minimal spec-shaped Event is enough to make the
// `instanceof` check evaluate instead of throwing.
if (typeof (globalThis as { Event?: unknown }).Event === 'undefined') {
  class Event {
    readonly type: string;
    readonly bubbles: boolean;
    readonly cancelable: boolean;
    readonly timeStamp: number;
    currentTarget: unknown = null;
    target: unknown = null;
    defaultPrevented = false;

    constructor(type: string, options?: { bubbles?: boolean; cancelable?: boolean }) {
      this.type = type;
      this.bubbles = options?.bubbles ?? false;
      this.cancelable = options?.cancelable ?? false;
      this.timeStamp = Date.now();
    }

    preventDefault(): void {
      this.defaultPrevented = true;
    }

    stopPropagation(): void {}
    stopImmediatePropagation(): void {}
  }

  (globalThis as { Event?: unknown }).Event = Event;
}
