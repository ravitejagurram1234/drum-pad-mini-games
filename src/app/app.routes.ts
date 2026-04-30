import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/hub/hub.component').then((m) => m.HubComponent),
    title: '\uD83E\uDD41 Drum Pad Mini Games',
  },
  {
    path: 'name-that-drum',
    loadComponent: () =>
      import('./features/name-that-drum/drum-level-select.component').then(
        (m) => m.DrumLevelSelectComponent,
      ),
    title: 'Name That Drum \u00B7 Pick a level',
  },
  {
    path: 'name-that-drum/:levelId',
    loadComponent: () =>
      import('./features/name-that-drum/name-that-drum.component').then(
        (m) => m.NameThatDrumComponent,
      ),
    title: 'Name That Drum',
  },
  {
    path: 'tap-to-beat',
    loadComponent: () =>
      import('./features/tap-to-beat/tap-level-select.component').then(
        (m) => m.TapLevelSelectComponent,
      ),
    title: 'Tap to the Beat \u00B7 Pick a tempo',
  },
  {
    path: 'tap-to-beat/:levelId',
    loadComponent: () =>
      import('./features/tap-to-beat/tap-to-beat.component').then(
        (m) => m.TapToBeatComponent,
      ),
    title: 'Tap to the Beat',
  },
  {
    path: 'echo-pattern',
    loadComponent: () =>
      import('./features/echo-pattern/echo-level-select.component').then(
        (m) => m.EchoLevelSelectComponent,
      ),
    title: 'Echo the Pattern \u00B7 Pick a level',
  },
  {
    path: 'echo-pattern/:levelId',
    loadComponent: () =>
      import('./features/echo-pattern/echo-pattern.component').then(
        (m) => m.EchoPatternComponent,
      ),
    title: 'Echo the Pattern',
  },
  { path: '**', redirectTo: '' },
];
