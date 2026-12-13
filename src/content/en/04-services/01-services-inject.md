# Services and inject()

When several components need the **same data** or the **same logic** (cart, logged-in user, API calls), you don't pass that data through 5 levels of inputs. You put it in a **service**, and Angular provides it to whoever asks: that's **dependency injection** (DI).

```ts
import { Injectable, signal, computed } from '@angular/core';

@Injectable({ providedIn: 'root' })   // one single instance for the whole application
export class CartService {
  private readonly _items = signal<string[]>([]);
  readonly items = this._items.asReadonly();          // exposed read-only
  readonly count = computed(() => this._items().length);

  add(item: string) {
    this._items.update((list) => [...list, item]);
  }
}
```

You get it with `inject()`:

```ts
import { Component, inject } from '@angular/core';

@Component({
  selector: 'app-header',
  template: `🛒 {{ cart.count() }}`,
})
export class Header {
  protected readonly cart = inject(CartService);
}
```

Every component that injects `CartService` gets **the same instance**: when one adds an item, the header counter updates.

### Key points

- **`providedIn: 'root'`**: global singleton, created on first request. If nobody injects it, it's removed from the bundle (*tree-shaking*).
- **`inject()`** is called in an **injection context**: a field initializer or the constructor. Not in a method called later.
- A service can itself inject other services.
- The old `constructor(private cart: CartService) {}` syntax still works, but `inject()` is the recommended way.

### The "private state, public read" pattern

In the example, `_items` is private and `items` is exposed read-only (`asReadonly()`). Components **read** the state but can only **modify** it through the service's methods (`add`, `remove`…). All the update logic stays in one place, which makes debugging easier.

=== quiz ===

? What does `@Injectable({ providedIn: 'root' })` mean?
- [ ] The service is recreated for every component
- [x] A single instance is shared across the whole application
- [ ] The service is only available in the root component
- [ ] The service is loaded at startup even if unused
> `root` = root injector: a singleton, created on first request (and dropped from the bundle if never used).

? Where can you call `inject(MyService)`?
- [x] In a class field initializer
- [x] In the constructor
- [ ] In a method called on click
- [ ] In a `setTimeout`
> `inject()` must be called while the class is being created, in an injection context.

? Why expose `items = this._items.asReadonly()` rather than the writable signal?
- [ ] For better performance
- [x] So that only the service's methods can modify the state
- [ ] Because a writable signal can't be read in a template
> You keep control over changes: they all go through the service's API.

=== exercise: Shared notifications ===

1. Create a `NotificationService` (`providedIn: 'root'`):
   - a **private** signal holding a list of `{ id: number; text: string }`
   - `notifications`: the list, **read-only**
   - `count`: a computed (number of notifications)
   - `push(text)`: adds a notification (`id` auto-incremented starting at 1)
   - `dismiss(id)`: removes the notification
2. `Bell` injects the service and displays `<span class="count">3</span>`.
3. `Composer` has an `<input>` and a `.send` button: on click, the field's value is sent through `push`, then the field is cleared. Nothing is sent if the field is empty.
4. `NotificationList` displays one `<li>` per notification, with a `.dismiss` button.
5. `App` displays all three components: they share the same service instance.

=== starter ===

```ts
import { Component, Injectable, inject, signal, computed } from '@angular/core';

type Notification = { id: number; text: string };

export class NotificationService {
}

@Component({
  selector: 'app-bell',
  template: `🔔 <span class="count">0</span>`,
})
export class Bell {}

@Component({
  selector: 'app-composer',
  template: `<input #box placeholder="Message" /> <button class="send">Send</button>`,
})
export class Composer {}

@Component({
  selector: 'app-notification-list',
  template: `<ul></ul>`,
})
export class NotificationList {}

@Component({
  selector: 'app-root',
  imports: [Bell, Composer, NotificationList],
  template: `
    <app-bell />
    <app-composer />
    <app-notification-list />
  `,
})
export class App {}
```

=== solution ===

```ts
import { Component, Injectable, inject, signal, computed } from '@angular/core';

type Notification = { id: number; text: string };

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  private readonly _notifications = signal<Notification[]>([]);
  readonly notifications = this._notifications.asReadonly();
  readonly count = computed(() => this._notifications().length);

  push(text: string) {
    this._notifications.update((list) => [...list, { id: this.nextId++, text }]);
  }

  dismiss(id: number) {
    this._notifications.update((list) => list.filter((n) => n.id !== id));
  }
}

@Component({
  selector: 'app-bell',
  template: `🔔 <span class="count">{{ service.count() }}</span>`,
})
export class Bell {
  protected readonly service = inject(NotificationService);
}

@Component({
  selector: 'app-composer',
  template: `<input #box placeholder="Message" /> <button class="send" (click)="send(box)">Send</button>`,
})
export class Composer {
  private readonly service = inject(NotificationService);

  send(box: HTMLInputElement) {
    const text = box.value.trim();
    if (!text) return;
    this.service.push(text);
    box.value = '';
  }
}

@Component({
  selector: 'app-notification-list',
  template: `
    <ul>
      @for (n of service.notifications(); track n.id) {
        <li>{{ n.text }} <button class="dismiss" (click)="service.dismiss(n.id)">✕</button></li>
      }
    </ul>
  `,
})
export class NotificationList {
  protected readonly service = inject(NotificationService);
}

@Component({
  selector: 'app-root',
  imports: [Bell, Composer, NotificationList],
  template: `
    <app-bell />
    <app-composer />
    <app-notification-list />
  `,
})
export class App {}
```

=== tests ===

```js
async ({ test, expect, mount, mod, lib }) => {
  test('NotificationService is injectable as a root singleton', async () => {
    const h = await mount(mod.App);
    const a = h.get(mod.NotificationService);
    const b = h.get(mod.NotificationService);
    expect(a).toBeInstanceOf(mod.NotificationService);
    expect(a === b).toBe(true);
  });
  test('push / dismiss / count', async () => {
    const h = await mount(mod.App);
    const s = h.get(mod.NotificationService);
    s.push('A');
    s.push('B');
    expect(s.notifications()).toEqual([{ id: 1, text: 'A' }, { id: 2, text: 'B' }]);
    expect(s.count()).toBe(2);
    s.dismiss(1);
    expect(s.notifications()).toEqual([{ id: 2, text: 'B' }]);
  });
  test('notifications is read-only', async () => {
    const h = await mount(mod.App);
    const s = h.get(mod.NotificationService);
    expect(typeof s.notifications).toBe('function');
    expect(s.notifications.set).toBe(undefined);
  });
  test('Sending a message updates the bell and the list', async () => {
    const h = await mount(mod.App);
    await h.type('app-composer input', 'Hello');
    await h.click('.send');
    await h.type('app-composer input', 'World');
    await h.click('.send');
    expect(h.text('.count')).toBe('2');
    expect(h.texts('li').map((t) => t.replace('✕', '').trim())).toEqual(['Hello', 'World']);
    expect(h.q('app-composer input').value).toBe('');
  });
  test('An empty message is not sent', async () => {
    const h = await mount(mod.App);
    await h.click('.send');
    expect(h.text('.count')).toBe('0');
  });
  test('The ✕ button removes the notification', async () => {
    const h = await mount(mod.App);
    h.get(mod.NotificationService).push('X');
    await h.stable();
    await h.click('.dismiss');
    expect(h.qa('li')).toHaveLength(0);
    expect(h.text('.count')).toBe('0');
  });
}
```

=== preview: App ===

=== hints ===
- `@Injectable({ providedIn: 'root' })` above the service class.
- `readonly notifications = this._notifications.asReadonly();`
- In `Composer`, pass the `#box` reference to your method: `(click)="send(box)"`.
