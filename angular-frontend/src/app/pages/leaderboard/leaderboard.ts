import { Component, inject, OnInit, signal } from '@angular/core';
import { RestBackendService } from '../../services/rest-backend.service';

@Component({
  selector: 'app-leaderboard',
  standalone: true,
  templateUrl: './leaderboard.html',
  styleUrl: './leaderboard.css',
})
export class Leaderboard implements OnInit {
  private restService = inject(RestBackendService);
  players = signal<any[]>([]);
  isLoading = signal<boolean>(true);

  ngOnInit() {
    this.caricaClassifica();
  }

  caricaClassifica() {
    this.isLoading.set(true);
    this.restService.getLeaderboard().subscribe({
      next: (data) => {
        this.players.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error("Errore nel caricamento della classifica", err);
        this.isLoading.set(false);
      }
    });
  }
}
