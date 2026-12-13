import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { I18n } from './i18n';
import { Sidebar } from './sidebar/sidebar';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Sidebar],
  template: `
    <div class="shell" [class.nav-open]="navOpen()">
      <app-sidebar class="sidebar" (click)="navOpen.set(false)" />
      <button class="nav-toggle" (click)="navOpen.set(!navOpen())" [attr.aria-label]="i18n.t().menu">☰</button>
      <main class="main">
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .shell {
      display: grid;
      grid-template-columns: 280px minmax(0, 1fr);
      height: 100vh;
      height: 100dvh;
    }
    .sidebar {
      min-height: 0;
      border-right: 1px solid var(--sidebar-line);
    }
    .main {
      min-width: 0;
      min-height: 0;
      overflow: hidden;
    }
    .nav-toggle {
      display: none;
    }
    @media (max-width: 1100px) {
      .shell {
        display: block;
        height: auto;
      }
      .main {
        overflow: visible;
      }
      .sidebar {
        position: fixed;
        inset: 0 auto 0 0;
        width: min(300px, 85vw);
        z-index: 20;
        transform: translateX(-100%);
        transition: transform 0.2s ease;
        box-shadow: 0 0 40px rgb(0 0 0 / 0.3);
      }
      .nav-open .sidebar {
        transform: none;
      }
      .nav-toggle {
        display: block;
        position: fixed;
        top: 10px;
        right: 12px;
        z-index: 30;
        width: 40px;
        height: 40px;
        border-radius: 10px;
        border: 1px solid var(--line);
        background: var(--surface);
        color: var(--text);
        font-size: 18px;
        cursor: pointer;
      }
    }
  `,
})
export class App {
  protected readonly i18n = inject(I18n);
  protected readonly navOpen = signal(false);
}
