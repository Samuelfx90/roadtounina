import { Component, inject, OnInit } from '@angular/core';
import { HeroHeader } from '../../components/hero-header/hero-header';
import { GameLauncher } from '../../components/game-launcher/game-launcher';
import { StatsWidget } from '../../components/stats-widget/stats-widget';
import { LeaderboardWidget } from '../../components/leaderboard-widget/leaderboard-widget';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    HeroHeader,
    GameLauncher,
    StatsWidget,
    LeaderboardWidget
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private toastr = inject(ToastrService);
}
