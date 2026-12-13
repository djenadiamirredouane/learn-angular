# Learn Angular

Une plateforme gratuite pour apprendre **Angular moderne** (v21 : signals, standalone, control flow, zoneless) en pratiquant.

Chaque section contient :

- un **mini-cours** concis, avec des exemples de code ;
- un **QCM** corrigé et expliqué ;
- un **exercice de code** à faire directement dans la page. Tes réponses sont vérifiées par de vrais tests, et un aperçu interactif montre ton composant.

Pas de compte, pas de serveur : tout tourne dans ton navigateur, et ta progression y est enregistrée.

## Programme

1. **Les bases** : composants, bindings, control flow (`@if`, `@for`, `@switch`)
2. **Signals** : `signal`, `computed`, `effect`, `linkedSignal`
3. **Communication entre composants** : `input()`, `output()`, `model()`, `ng-content`
4. **Services & injection** : `inject()`, providers, `InjectionToken`
5. **Directives & pipes**
6. **Formulaires** : formulaires réactifs, validateurs, `FormArray`
7. **RxJS & HTTP** : opérateurs, `HttpClient`, `toSignal` / `toObservable`
8. **Routing** : routes, paramètres, guards, lazy loading
9. **Aller plus loin** : cycle de vie, `DestroyRef`, `@defer`, OnPush

## Lancer en local

Prérequis : Node.js 22+.

```bash
npm install
npm start          # http://localhost:4200
```

## Comment les exercices sont vérifiés

Le code de l'exercice est transpilé avec TypeScript dans le navigateur, puis exécuté avec un vrai runtime Angular (compilation JIT), isolé dans un iframe (`public/runner`). Les tests montent le composant, cliquent, saisissent et naviguent comme le ferait un utilisateur. Le runtime est généré par `npm run build:runner`, qui se lance automatiquement avant `start` et `build`.

## Contribuer

Les contributions sont les bienvenues : corrections, nouvelles sections, nouveaux exercices.

Une section est un simple fichier Markdown dans `src/content/<chapitre>/`. Il contient le cours, puis des blocs `=== quiz ===`, `=== exercise: … ===`, `=== starter ===`, `=== solution ===`, `=== tests ===`, et optionnellement `=== preview ===` et `=== hints ===`. Le format complet est décrit en tête de `src/app/content/parse.ts`. Inspire-toi d'une section existante.

1. Crée le fichier `.md`.
2. Déclare-le dans `src/app/content/index.ts`.
3. Vérifie-le :

   ```bash
   npm run check:exercises            # toutes les sections
   npm run check:exercises -- signals # filtre sur le chemin
   ```

   Pour chaque section, ce script vérifie que **la solution passe tous les tests** et que **le code de départ en échoue au moins un**. Il utilise Edge ou Chrome installé sur la machine.

## Licence

[MIT](LICENSE)
