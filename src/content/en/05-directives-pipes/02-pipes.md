# Pipes

A **pipe** transforms a value **for display**, right in the template, with the `|` operator:

```html
<p>{{ user.name | uppercase }}</p>
<p>{{ price | currency: 'EUR' }}</p>            <!-- €1,234.50 (depending on locale) -->
<p>{{ createdAt | date: 'MM/dd/yyyy' }}</p>
<p>{{ ratio | percent: '1.0-1' }}</p>
<pre>{{ debugObject | json }}</pre>
<p>{{ title | slice: 0 : 20 | uppercase }}</p>   <!-- pipes can be chained -->
```

Built-in pipes (`DatePipe`, `CurrencyPipe`, `UpperCasePipe`, `JsonPipe`, `AsyncPipe`…) come from `@angular/common`. Like components, they must be added to the component's **`imports`**.

### Creating your own pipe

```ts
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'initials' })
export class InitialsPipe implements PipeTransform {
  transform(fullName: string, max = 2): string {
    return fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, max)
      .map((p) => p[0].toUpperCase())
      .join('');
  }
}
```

```html
{{ 'ada king lovelace' | initials }}       → AK
{{ 'ada king lovelace' | initials: 3 }}    → AKL
```

The first parameter of `transform` is the value on the left of the `|`. The next ones are the arguments passed after the `:`.

### Pure by default

A pipe is **pure**: Angular only re-runs `transform` if **the input value or an argument changes** (compared by reference). It's very fast, but the same rule as with signals applies: **mutating** an array doesn't re-run a pure pipe. Create a new array.

### Pipe or computed?

- **Pipe**: **reusable** formatting across several templates (dates, amounts, truncation…).
- **computed**: logic specific to **one** component (filtering *its* list, computing *its* total).

=== quiz ===

? How do you pass two arguments to a `truncate` pipe?
- [ ] `{{ text | truncate(20, '…') }}`
- [x] `{{ text | truncate: 20 : '…' }}`
- [ ] `{{ text | truncate: [20, '…'] }}`
> Arguments are separated by `:`.

? A pure pipe receives an array that you modify with `push`. What happens?
- [ ] The pipe re-runs
- [x] The pipe doesn't re-run because the array reference didn't change
- [ ] An error is thrown
> A pure pipe compares its inputs by reference. You need to produce a new array.

? What do you need to use `{{ d | date }}` in a standalone component?
- [x] Add `DatePipe` to the component's `imports`
- [ ] Nothing, pipes are global
- [ ] Import `BrowserModule`
> Each component declares the pipes it uses.

=== exercise: "truncate" and "timeAgo" pipes ===

1. Create `TruncatePipe` (name: `truncate`):
   - `transform(value: string, max = 20, suffix = '…')`
   - if the text is longer than `max` characters, return the first `max` characters (**without trailing space**, using `trimEnd()`) followed by `suffix`. Otherwise return the text unchanged.
2. Create `TimeAgoPipe` (name: `timeAgo`) taking a date (`Date`) and a reference date `now` (defaults to `new Date()`), returning:
   - `just now` if less than 60 seconds
   - `X min ago` if less than an hour
   - `X h ago` if less than 24 h
   - `X d ago` otherwise (X rounded down)
3. In `PostList`, display for each post: an `<h3>` with the title truncated to **25** characters, and a `<small>` with `timeAgo` (passing `now` as argument).

=== starter ===

```ts
import { Component, Pipe, PipeTransform } from '@angular/core';

export class TruncatePipe {
}

export class TimeAgoPipe {
}

@Component({
  selector: 'app-post-list',
  template: `
    @for (post of posts; track post.title) {
      <article>
        <h3>{{ post.title }}</h3>
        <small>{{ post.date }}</small>
      </article>
    }
  `,
})
export class PostList {
  now = new Date('2026-01-10T12:00:00');
  posts = [
    { title: 'Signals explained simply at last', date: new Date('2026-01-10T11:59:30') },
    { title: 'Pipes', date: new Date('2026-01-10T11:15:00') },
    { title: 'Everything about dependency injection', date: new Date('2026-01-07T09:00:00') },
  ];
}
```

=== solution ===

```ts
import { Component, Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'truncate' })
export class TruncatePipe implements PipeTransform {
  transform(value: string, max = 20, suffix = '…'): string {
    return value.length > max ? value.slice(0, max).trimEnd() + suffix : value;
  }
}

@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(date: Date, now: Date = new Date()): string {
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    return `${Math.floor(hours / 24)} d ago`;
  }
}

@Component({
  selector: 'app-post-list',
  imports: [TruncatePipe, TimeAgoPipe],
  template: `
    @for (post of posts; track post.title) {
      <article>
        <h3>{{ post.title | truncate: 25 }}</h3>
        <small>{{ post.date | timeAgo: now }}</small>
      </article>
    }
  `,
})
export class PostList {
  now = new Date('2026-01-10T12:00:00');
  posts = [
    { title: 'Signals explained simply at last', date: new Date('2026-01-10T11:59:30') },
    { title: 'Pipes', date: new Date('2026-01-10T11:15:00') },
    { title: 'Everything about dependency injection', date: new Date('2026-01-07T09:00:00') },
  ];
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('truncate: short text unchanged', () => {
    const p = new mod.TruncatePipe();
    expect(p.transform('Short')).toBe('Short');
    expect(p.transform('12345', 5)).toBe('12345');
  });
  test('truncate: cuts, removes trailing space, adds the suffix', () => {
    const p = new mod.TruncatePipe();
    expect(p.transform('Hello wonderful world', 6)).toBe('Hello…');
    expect(p.transform('abcdefghij', 4, '...')).toBe('abcd...');
    expect(p.transform('a'.repeat(30))).toBe('a'.repeat(20) + '…');
  });
  test('timeAgo: seconds, minutes, hours, days', () => {
    const p = new mod.TimeAgoPipe();
    const now = new Date('2026-01-10T12:00:00');
    const ago = (ms) => new Date(now.getTime() - ms);
    expect(p.transform(ago(10_000), now)).toBe('just now');
    expect(p.transform(ago(5 * 60_000), now)).toBe('5 min ago');
    expect(p.transform(ago(59 * 60_000), now)).toBe('59 min ago');
    expect(p.transform(ago(3 * 3600_000 + 59 * 60_000), now)).toBe('3 h ago');
    expect(p.transform(ago(50 * 3600_000), now)).toBe('2 d ago');
  });
  test('PostList uses the pipes', async () => {
    const h = await mount(mod.PostList);
    expect(h.texts('h3')).toEqual(['Signals explained simply…', 'Pipes', 'Everything about dependen…']);
    expect(h.texts('small')).toEqual(['just now', '45 min ago', '3 d ago']);
  });
}
```

=== preview: PostList ===

=== hints ===
- `@Pipe({ name: 'truncate' })` + `implements PipeTransform`.
- `value.slice(0, max).trimEnd() + suffix`
- Work in seconds: `Math.floor((now.getTime() - date.getTime()) / 1000)`.
