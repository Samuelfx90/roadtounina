import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { Dashboard } from './pages/dashboard/dashboard';
import { Game } from './pages/game/game';
import { Leaderboard } from './pages/leaderboard/leaderboard';
import { History } from './pages/history/history';
import { AuthGuard } from './services/auth.guard';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'history', component: History },
  { path: 'leaderboard', component: Leaderboard },
  { path: 'dashboard', component: Dashboard },
  { path: 'game', component: Game, canActivate: [AuthGuard] },
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'dashboard', pathMatch: 'full' }
];
