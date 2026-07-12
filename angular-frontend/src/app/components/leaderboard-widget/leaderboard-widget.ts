import { Component, inject, OnInit, signal } from '@angular/core';
import { RestBackendService } from '../../services/rest-backend.service';

@Component({
  selector: 'app-leaderboard-widget',
  standalone: true,
  templateUrl: './leaderboard-widget.html'
})
export class LeaderboardWidget implements OnInit {
  private restService = inject(RestBackendService);
  
  topPlayers = signal<any[]>([]);

  ngOnInit() {
    this.restService.getLeaderboard().subscribe({
      next: (data) => {
        this.topPlayers.set(data.slice(0, 3));
      },
      error: (err) => console.error("Errore classifica widget", err)
    });
  }
}