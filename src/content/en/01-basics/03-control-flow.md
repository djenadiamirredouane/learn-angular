# Control flow: @if, @for, @switch

To display things conditionally or repeat elements, Angular has a syntax built into templates: **blocks** starting with `@`. It replaces the old `*ngIf` / `*ngFor` directives and needs **no import**.

### @if / @else

```html
@if (user) {
  <p>Welcome {{ user.name }}</p>
} @else if (isLoading) {
  <p>Loading…</p>
} @else {
  <button>Sign in</button>
}
```

You can capture the condition's result with `as`: `@if (user.address; as addr) { {{ addr.city }} }`.

### @for

```html
<ul>
  @for (todo of todos; track todo.id; let i = $index, last = $last) {
    <li>{{ i + 1 }}. {{ todo.title }} @if (!last) { , }</li>
  } @empty {
    <li>Nothing to do 🎉</li>
  }
</ul>
```

- **`track` is mandatory**. It tells Angular how to recognize an item from one render to the next, so it only recreates the DOM elements that changed. Use a unique identifier (`todo.id`). For a list of stable primitives, `track $index` or `track item` are fine.
- Available variables: `$index`, `$first`, `$last`, `$even`, `$odd`, `$count`.
- **`@empty`** is shown when the collection is empty.

### @switch

```html
@switch (status) {
  @case ('draft')     { <span>Draft</span> }
  @case ('published') { <span>Published</span> }
  @default            { <span>Unknown</span> }
}
```

No "fall-through" like in JavaScript: only one `@case` is rendered, no `break` needed.

### @let

To avoid repeating an expression, `@let` declares a variable local to the template:

```html
@let total = price * quantity;
<p>Total: {{ total }} €</p>
```

> 💡 Filtering a list inside the template (`@for (t of todos.filter(...))`) works, but the computation runs again on every render. It's better to do it in the class. With signals, it will be a `computed`.

=== quiz ===

? Why is `track` mandatory in `@for`?
- [ ] To sort the list
- [x] So Angular can identify each item and only recreate the DOM that changed
- [ ] To be able to use `$index`
- [ ] So that `@empty` works
> With a good tracking key, adding an item at the top of the list doesn't recreate all the other DOM nodes.

? Which block is shown when a `@for` collection is empty?
- [ ] `@else`
- [x] `@empty`
- [ ] `@default`
- [ ] `@none`
> `@empty` directly follows the `@for` block.

? What's the best `track` choice for a list of `{ id, name }` objects coming from an API?
- [ ] `track $index`
- [x] `track item.id`
- [ ] `track item`
- [ ] `track item.name`
> A unique, stable identifier is the ideal key. `$index` changes as soon as an item is inserted or removed, and the same object can be recreated on each API call.

? What must you import in the component to use `@if` and `@for`?
- [ ] `CommonModule`
- [ ] `NgIf` and `NgFor`
- [x] Nothing, it's built into the template compiler
> Control flow is part of the template syntax. `NgIf`/`NgFor` are the old approach.

=== exercise: Filtered todo list ===

`TodoList` receives a list of `todos` (already provided) and a `filter` property that is `'all'`, `'active'` or `'done'`.

1. Write the `visible()` method, which returns the todos according to the filter: all of them, the unfinished ones (`done: false`) or the finished ones.
2. In the template, display a `<ul>` with one `<li>` per visible todo, formatted as: `1. Buy bread` (number = position in the **displayed** list, starting at 1).
3. Add the class `done` to the `<li>` of finished todos.
4. If no todo is visible, display `<p class="empty">No tasks</p>` instead.
5. The three buttons `.f-all`, `.f-active`, `.f-done` change the filter on click.

=== starter ===

```ts
import { Component } from '@angular/core';

type Todo = { id: number; title: string; done: boolean };
type Filter = 'all' | 'active' | 'done';

@Component({
  selector: 'app-todo-list',
  template: `
    <nav>
      <button class="f-all">All</button>
      <button class="f-active">To do</button>
      <button class="f-done">Done</button>
    </nav>
    <!-- list here -->
  `,
  styles: `li.done { text-decoration: line-through; opacity: .6; }`,
})
export class TodoList {
  filter: Filter = 'all';
  todos: Todo[] = [
    { id: 1, title: 'Buy bread', done: false },
    { id: 2, title: 'Learn @for', done: true },
    { id: 3, title: 'Water the plants', done: false },
  ];

  visible(): Todo[] {
    return [];
  }
}
```

=== solution ===

```ts
import { Component } from '@angular/core';

type Todo = { id: number; title: string; done: boolean };
type Filter = 'all' | 'active' | 'done';

@Component({
  selector: 'app-todo-list',
  template: `
    <nav>
      <button class="f-all" (click)="filter = 'all'">All</button>
      <button class="f-active" (click)="filter = 'active'">To do</button>
      <button class="f-done" (click)="filter = 'done'">Done</button>
    </nav>
    @let list = visible();
    @if (list.length) {
      <ul>
        @for (todo of list; track todo.id; let i = $index) {
          <li [class.done]="todo.done">{{ i + 1 }}. {{ todo.title }}</li>
        }
      </ul>
    } @else {
      <p class="empty">No tasks</p>
    }
  `,
  styles: `li.done { text-decoration: line-through; opacity: .6; }`,
})
export class TodoList {
  filter: Filter = 'all';
  todos: Todo[] = [
    { id: 1, title: 'Buy bread', done: false },
    { id: 2, title: 'Learn @for', done: true },
    { id: 3, title: 'Water the plants', done: false },
  ];

  visible(): Todo[] {
    if (this.filter === 'active') return this.todos.filter((t) => !t.done);
    if (this.filter === 'done') return this.todos.filter((t) => t.done);
    return this.todos;
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('Shows all todos, numbered', async () => {
    const h = await mount(mod.TodoList);
    expect(h.texts('li')).toEqual(['1. Buy bread', '2. Learn @for', '3. Water the plants']);
  });
  test('"done" class on finished todos only', async () => {
    const h = await mount(mod.TodoList);
    expect(h.qa('li').map((li) => li.classList.contains('done'))).toEqual([false, true, false]);
  });
  test('visible() respects the filter', async () => {
    const h = await mount(mod.TodoList);
    h.instance.filter = 'done';
    expect(h.instance.visible().map((t) => t.id)).toEqual([2]);
    h.instance.filter = 'active';
    expect(h.instance.visible().map((t) => t.id)).toEqual([1, 3]);
  });
  test('The "To do" button filters and renumbers', async () => {
    const h = await mount(mod.TodoList);
    await h.click('.f-active');
    expect(h.texts('li')).toEqual(['1. Buy bread', '2. Water the plants']);
    await h.click('.f-all');
    expect(h.qa('li')).toHaveLength(3);
  });
  test('"No tasks" message when nothing is visible', async () => {
    const h = await mount(mod.TodoList);
    expect(h.q('.empty')).toBeNull();
    h.instance.todos = h.instance.todos.map((t) => ({ ...t, done: false }));
    await h.click('.f-done');
    expect(h.qa('li')).toHaveLength(0);
    expect(h.text('.empty')).toBe('No tasks');
  });
}
```

=== preview: TodoList ===

=== hints ===
- `@for (todo of visible(); track todo.id; let i = $index) { … }`
- A `<p>` doesn't belong inside a `<ul>`: wrap the list in `@if (…) { <ul>…</ul> } @else { <p>…</p> }`, with `@let` to compute `visible()` only once.
- In an event binding you can assign directly: `(click)="filter = 'done'"`.
- `this.todos.filter(t => !t.done)` for active todos.
