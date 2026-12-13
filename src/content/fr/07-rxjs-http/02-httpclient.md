# HttpClient

`HttpClient` envoie des requêtes HTTP et renvoie des **Observables**. On l'active dans `app.config.ts` :

```ts
import { provideHttpClient, withFetch } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withFetch())],
};
```

### Un service d'API

Bonne pratique : les appels HTTP vivent dans un **service**, pas dans les composants.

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

- Le type générique (`get<Todo[]>`) **type** la réponse. Attention, il ne la **vérifie pas** à l'exécution.
- La requête ne part qu'au `subscribe` (Observable paresseux), et une seule fois par `subscribe`.
- Les Observables HTTP émettent **une valeur puis se terminent** : pas besoin de se désabonner.

### Gérer les erreurs

```ts
import { catchError, of } from 'rxjs';

this.api.list().pipe(
  catchError((err: HttpErrorResponse) => {
    this.error.set(err.status === 404 ? 'Introuvable' : 'Erreur serveur');
    return of([]);                      // valeur de secours
  }),
).subscribe((todos) => this.todos.set(todos));
```

### Tester sans serveur

Angular fournit un faux backend pour les tests : `provideHttpClientTesting()` + `HttpTestingController`. Le test vérifie la requête envoyée, puis répond à la place du serveur :

```ts
const req = httpTesting.expectOne('/api/todos');
expect(req.request.method).toBe('GET');
req.flush([{ id: 1, title: 'Test', done: false }]);   // réponse simulée
```

C'est exactement ce que font les tests de l'exercice ci-dessous.

=== quiz ===

? Que se passe-t-il avec `this.http.post('/api/x', data)` sans `subscribe` ?
- [ ] La requête POST est envoyée
- [x] Aucune requête n'est envoyée
- [ ] La requête est envoyée au prochain cycle
> Pas d'abonnement = pas de requête. Erreur fréquente lors d'une sauvegarde !

? `http.get<User[]>('/api/users')` garantit-il que la réponse est un tableau d'utilisateurs ?
- [ ] Oui, Angular valide la réponse
- [x] Non, c'est seulement une indication de type pour TypeScript
> Pour une vraie validation à l'exécution, il faut une librairie de schéma (zod, valibot…).

? Faut-il se désabonner d'un `http.get(...)` ?
- [ ] Oui, toujours
- [x] Non en général : il émet une fois puis se termine
- [ ] Oui, sinon la requête est renvoyée
> Une requête HTTP se termine d'elle-même. On l'annule seulement si on veut l'interrompre (avec `switchMap`, par exemple).

? Où placer les appels HTTP ?
- [ ] Directement dans le template
- [ ] Dans le constructeur de chaque composant
- [x] Dans un service injectable dédié
> Le composant reste centré sur l'affichage, et le service est réutilisable et testable.

=== exercise: Service d'API de livres ===

1. Écris `BookApi` (`providedIn: 'root'`) qui utilise `HttpClient` :
   - `list(search?: string)` → `GET /api/books`, avec le paramètre `q` **seulement** si `search` est fourni et non vide
   - `get(id)` → `GET /api/books/:id`
   - `create(title, author)` → `POST /api/books` avec le corps `{ title, author }`
   - `remove(id)` → `DELETE /api/books/:id`
2. `BookList` (composant) :
   - au démarrage, charge la liste avec `list()` et la stocke dans un signal `books`
   - affiche un `<li>` par livre : `Titre — Auteur`
   - en cas d'erreur HTTP, `books` reste vide et `<p class="error">Impossible de charger les livres</p>` s'affiche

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
      <p class="error">Impossible de charger les livres</p>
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
  test('list() sans recherche : GET /api/books sans paramètre', async () => {
    const { api, ctl } = await setup();
    ctl.match('/api/books');
    api.list().subscribe();
    const req = ctl.expectOne((r) => r.url === '/api/books');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.has('q')).toBe(false);
  });
  test('list("dune") ajoute ?q=dune ; list("") non', async () => {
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
  test('BookList affiche les livres reçus', async () => {
    const { h, ctl } = await setup();
    ctl.expectOne((r) => r.url === '/api/books').flush([
      { id: 1, title: 'Dune', author: 'Herbert' },
      { id: 2, title: 'Fondation', author: 'Asimov' },
    ]);
    await h.stable();
    expect(h.texts('li')).toEqual(['Dune — Herbert', 'Fondation — Asimov']);
    expect(h.q('.error')).toBeNull();
  });
  test('BookList affiche une erreur si le serveur échoue', async () => {
    const { h, ctl } = await setup();
    ctl
      .expectOne((r) => r.url === '/api/books')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    await h.stable();
    expect(h.text('.error')).toBe('Impossible de charger les livres');
    expect(h.qa('li')).toHaveLength(0);
  });
}
```

=== hints ===
- `this.http.get<Book[]>('/api/books', { params })` avec `params = search ? { q: search } : {}`.
- Template literal pour l'URL : `` `/api/books/${id}` ``.
- `subscribe({ next: …, error: … })` pour gérer les deux cas.
