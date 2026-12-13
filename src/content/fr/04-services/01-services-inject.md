# Services et inject()

Quand plusieurs composants ont besoin des **mêmes données** ou de la **même logique** (panier, utilisateur connecté, appels API), on ne fait pas passer ces données à travers 5 niveaux d'inputs. On les place dans un **service**, et Angular le fournit à qui le demande : c'est l'**injection de dépendances** (DI).

```ts
import { Injectable, signal, computed } from '@angular/core';

@Injectable({ providedIn: 'root' })   // une seule instance pour toute l'application
export class CartService {
  private readonly _items = signal<string[]>([]);
  readonly items = this._items.asReadonly();          // exposé en lecture seule
  readonly count = computed(() => this._items().length);

  add(item: string) {
    this._items.update((list) => [...list, item]);
  }
}
```

On le récupère avec `inject()` :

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

Tous les composants qui injectent `CartService` reçoivent **la même instance** : quand l'un ajoute un article, le compteur du header se met à jour.

### Les points clés

- **`providedIn: 'root'`** : singleton global, créé à la première demande. Si personne ne l'injecte, il est retiré du bundle (*tree-shaking*).
- **`inject()`** s'appelle dans un **contexte d'injection** : initialiseur de champ ou constructeur. Pas dans une méthode appelée plus tard.
- Un service peut lui-même injecter d'autres services.
- L'ancienne syntaxe `constructor(private cart: CartService) {}` fonctionne toujours, mais `inject()` est la façon recommandée.

### Le pattern « état privé, lecture publique »

Dans l'exemple, `_items` est privé et `items` est exposé en lecture seule (`asReadonly()`). Les composants **lisent** l'état, mais ne peuvent le **modifier** que via les méthodes du service (`add`, `remove`…). Toute la logique de modification reste au même endroit, ce qui facilite le débogage.

=== quiz ===

? Que signifie `@Injectable({ providedIn: 'root' })` ?
- [ ] Le service est recréé pour chaque composant
- [x] Une instance unique est partagée dans toute l'application
- [ ] Le service n'est disponible que dans le composant racine
- [ ] Le service est chargé au démarrage même s'il n'est pas utilisé
> `root` = injecteur racine : un singleton, créé à la première demande (et supprimé du bundle s'il n'est jamais utilisé).

? Où peut-on appeler `inject(MyService)` ?
- [x] Dans l'initialiseur d'un champ de classe
- [x] Dans le constructeur
- [ ] Dans une méthode appelée lors d'un clic
- [ ] Dans un `setTimeout`
> `inject()` doit être appelé pendant la création de la classe, dans un contexte d'injection.

? Pourquoi exposer `items = this._items.asReadonly()` plutôt que le signal modifiable ?
- [ ] Pour de meilleures performances
- [x] Pour que seules les méthodes du service puissent modifier l'état
- [ ] Parce qu'un signal modifiable ne peut pas être lu dans un template
> On garde la maîtrise des modifications : elles passent toutes par l'API du service.

=== exercise: Notifications partagées ===

1. Crée un service `NotificationService` (`providedIn: 'root'`) :
   - un signal **privé** contenant une liste de `{ id: number; text: string }`
   - `notifications` : la liste en **lecture seule**
   - `count` : un computed (nombre de notifications)
   - `push(text)` : ajoute une notification (`id` auto-incrémenté à partir de 1)
   - `dismiss(id)` : retire la notification
2. `Bell` injecte le service et affiche `<span class="count">3</span>`.
3. `Composer` contient un `<input>` et un bouton `.send` : au clic, la valeur du champ est envoyée via `push`, puis le champ est vidé. Rien n'est envoyé si le champ est vide.
4. `NotificationList` affiche un `<li>` par notification, avec un bouton `.dismiss`.
5. `App` affiche les trois composants : ils partagent la même instance de service.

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
  template: `<input #box placeholder="Message" /> <button class="send">Envoyer</button>`,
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
  template: `<input #box placeholder="Message" /> <button class="send" (click)="send(box)">Envoyer</button>`,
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
  test('NotificationService est injectable en singleton root', async () => {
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
  test('notifications est en lecture seule', async () => {
    const h = await mount(mod.App);
    const s = h.get(mod.NotificationService);
    expect(typeof s.notifications).toBe('function');
    expect(s.notifications.set).toBe(undefined);
  });
  test('Envoyer un message met à jour la cloche et la liste', async () => {
    const h = await mount(mod.App);
    await h.type('app-composer input', 'Hello');
    await h.click('.send');
    await h.type('app-composer input', 'World');
    await h.click('.send');
    expect(h.text('.count')).toBe('2');
    expect(h.texts('li').map((t) => t.replace('✕', '').trim())).toEqual(['Hello', 'World']);
    expect(h.q('app-composer input').value).toBe('');
  });
  test('Un message vide n’est pas envoyé', async () => {
    const h = await mount(mod.App);
    await h.click('.send');
    expect(h.text('.count')).toBe('0');
  });
  test('Le bouton ✕ retire la notification', async () => {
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
- `@Injectable({ providedIn: 'root' })` au-dessus de la classe du service.
- `readonly notifications = this._notifications.asReadonly();`
- Dans `Composer`, passe la référence `#box` à ta méthode : `(click)="send(box)"`.
