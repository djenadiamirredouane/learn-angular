# HttpClient

`HttpClient` sends HTTP requests and returns **Observables**. You enable it in `app.config.ts`:

```ts
import { provideHttpClient, withFetch } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withFetch())],
};
```

### An API service

Best practice: HTTP calls live in a **service**, not in components.

```ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

export interface Todo { id: number; title: string; done: boolean }

@Injectable({ providedIn: 'root' })
export class TodoApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/todos';

  list(done?: boolean) {
    const params = done === undefined ? {} : { done };       // → ?done=true
    return this.http.get<Todo[]>(this.baseUrl, { params });
  }
  create(title: string) {
    return this.http.post<Todo>(this.baseUrl, { title, done: false });
  }
  toggle(todo: Todo) {
    return this.http.patch<Todo>(`${this.baseUrl}/${todo.id}`, { done: !todo.done });
  }
  remove(id: number) {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
```

- The generic type (`get<Todo[]>`) **types** the response. Careful: it doesn't **check** it at runtime.
- The request is only sent on `subscribe` (lazy Observable), and once per `subscribe`.
- HTTP Observables **emit one value and complete**: no need to unsubscribe.

### Handling errors

```ts
import { catchError, of } from 'rxjs';

this.api.list().pipe(
  catchError((err: HttpErrorResponse) => {
    this.error.set(err.status === 404 ? 'Not found' : 'Server error');
    return of([]);                      // fallback value
  }),
).subscribe((todos) => this.todos.set(todos));
```

### Testing without a server

Angular ships a fake backend for tests: `provideHttpClientTesting()` + `HttpTestingController`. The test checks the request that was sent, then answers in place of the server:

```ts
const req = httpTesting.expectOne('/api/todos');
expect(req.request.method).toBe('GET');
req.flush([{ id: 1, title: 'Test', done: false }]);   // simulated response
```

That's exactly what the tests of the exercise below do.

=== quiz ===

? What happens with `this.http.post('/api/x', data)` without `subscribe`?
- [ ] The POST request is sent
- [x] No request is sent
- [ ] The request is sent on the next cycle
> No subscription = no request. A common bug when saving!

? Does `http.get<User[]>('/api/users')` guarantee the response is an array of users?
- [ ] Yes, Angular validates the response
- [x] No, it's only a type hint for TypeScript
> For real runtime validation, you need a schema library (zod, valibot…).

? Do you need to unsubscribe from an `http.get(...)`?
- [ ] Yes, always
- [x] Generally no: it emits once and completes
- [ ] Yes, otherwise the request is sent again
> An HTTP request completes by itself. You only cancel it if you want to interrupt it (with `switchMap`, for example).

? Where should HTTP calls go?
- [ ] Directly in the template
- [ ] In the constructor of each component
- [x] In a dedicated injectable service
> The component stays focused on display, and the service is reusable and testable.

=== exercise: Book API service ===

1. Write `BookApi` (`providedIn: 'root'`) using `HttpClient`:
   - `list(search?: string)` → `GET /api/books`, with the `q` parameter **only** if `search` is provided and non-empty
   - `get(id)` → `GET /api/books/:id`
   - `create(title, author)` → `POST /api/books` with the body `{ title, author }`
   - `remove(id)` → `DELETE /api/books/:id`
2. `BookList` (component):
   - at startup, loads the list with `list()` and stores it in a `books` signal
   - displays one `<li>` per book: `Title — Author`
   - on an HTTP error, `books` stays empty and `<p class="error">Could not load books</p>` is shown

=== starter ===

```ts
import { Component, Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface Book { id: number; title: string; author: string }

export class BookApi {
}

@Component({
  selector: 'app-book-list',
  template: `<ul></ul>`,
})
export class BookList {
}
```

=== solution ===

```ts
import { Component, Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface Book { id: number; title: string; author: string }

@Injectable({ providedIn: 'root' })
export class BookApi {
  private readonly http = inject(HttpClient);

  list(search?: string) {
    const params: Record<string, string> = search ? { q: search } : {};
    return this.http.get<Book[]>('/api/books', { params });
  }

  get(id: number) {
    return this.http.get<Book>(`/api/books/${id}`);
  }

  create(title: string, author: string) {
    return this.http.post<Book>('/api/books', { title, author });
  }

  remove(id: number) {
    return this.http.delete<void>(`/api/books/${id}`);
  }
}

@Component({
  selector: 'app-book-list',
  template: `
    @if (error()) {
      <p class="error">Could not load books</p>
    }
    <ul>
      @for (b of books(); track b.id) {
        <li>{{ b.title }} — {{ b.author }}</li>
      }
    </ul>
  `,
})
export class BookList {
  private readonly api = inject(BookApi);
  readonly books = signal<Book[]>([]);
  readonly error = signal(false);

  constructor() {
    this.api.list().subscribe({
      next: (books) => this.books.set(books),
      error: () => this.error.set(true),
    });
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod, lib }) => {
  const providers = [lib.http.provideHttpClient(), lib.httpTesting.provideHttpClientTesting()];
  const setup = async () => {
    const h = await mount(mod.BookList, { providers });
    return { h, api: h.get(mod.BookApi), ctl: h.get(lib.httpTesting.HttpTestingController) };
  };
  test('list() without search: GET /api/books without parameter', async () => {
    const { api, ctl } = await setup();
    ctl.match('/api/books');
    api.list().subscribe();
    const req = ctl.expectOne((r) => r.url === '/api/books');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.has('q')).toBe(false);
  });
  test('list("dune") adds ?q=dune; list("") does not', async () => {
    const { api, ctl } = await setup();
    ctl.match('/api/books');
    api.list('dune').subscribe();
    expect(ctl.expectOne((r) => r.url === '/api/books').request.params.get('q')).toBe('dune');
    api.list('').subscribe();
    expect(ctl.expectOne((r) => r.url === '/api/books').request.params.has('q')).toBe(false);
  });
  test('get / create / remove', async () => {
    const { api, ctl } = await setup();
    api.get(7).subscribe();
    expect(ctl.expectOne('/api/books/7').request.method).toBe('GET');
    api.create('Dune', 'Herbert').subscribe();
    const post = ctl.expectOne((r) => r.method === 'POST');
    expect(post.request.url).toBe('/api/books');
    expect(post.request.body).toEqual({ title: 'Dune', author: 'Herbert' });
    api.remove(3).subscribe();
    expect(ctl.expectOne('/api/books/3').request.method).toBe('DELETE');
  });
  test('BookList shows the received books', async () => {
    const { h, ctl } = await setup();
    ctl.expectOne((r) => r.url === '/api/books').flush([
      { id: 1, title: 'Dune', author: 'Herbert' },
      { id: 2, title: 'Foundation', author: 'Asimov' },
    ]);
    await h.stable();
    expect(h.texts('li')).toEqual(['Dune — Herbert', 'Foundation — Asimov']);
    expect(h.q('.error')).toBeNull();
  });
  test('BookList shows an error if the server fails', async () => {
    const { h, ctl } = await setup();
    ctl
      .expectOne((r) => r.url === '/api/books')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    await h.stable();
    expect(h.text('.error')).toBe('Could not load books');
    expect(h.qa('li')).toHaveLength(0);
  });
}
```

=== hints ===
- `this.http.get<Book[]>('/api/books', { params })` with `params = search ? { q: search } : {}`.
- Template literal for the URL: `` `/api/books/${id}` ``.
- `subscribe({ next: …, error: … })` to handle both cases.
