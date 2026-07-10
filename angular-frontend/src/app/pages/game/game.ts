import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router'; 
import { RestBackendService } from '../../services/rest-backend.service'; 
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-game',
  standalone: true,
  templateUrl: './game.html',
  styleUrl: './game.css'
})
export class Game implements OnInit, OnDestroy {
  sanitizer = inject(DomSanitizer);
  restService = inject(RestBackendService);
  router = inject(Router);
  safeWikiHtml: SafeHtml = '';
  currentGameId: number | null = null; 

  clicks: number = 0;
  targetPage: string = 'Universita_degli_Studi_di_Napoli_Federico_II';
  elapsedSeconds: number = 0;
  formattedTime: string = '00:00';

  private timerSub?: Subscription;

  ngOnInit() {this.inizializzaPartita();}
  ngOnDestroy() {this.stopTimer();}

  inizializzaPartita() {
    this.restService.getCurrentGame().subscribe({
      next: (game) => {
        if (game && game.status === 'IN_PROGRESS') {
          this.riprendiPartita(game);
        } else {
          this.avviaNuovaPartita();
        }
      },
      error: () => this.avviaNuovaPartita() // Fallback se non ci sono partite
    });
  }

  avviaNuovaPartita() {
    this.restService.startGame().subscribe({
      next: (response) => {
        console.log("Nuova partita avviata:", response);//debug
        if (!response.html) {
          console.error("ATTENZIONE: Il backend non ha inviato l'HTML!");//debug
        }
        this.currentGameId = response.gameId;
        this.clicks = 0;
        this.elapsedSeconds = 0;
        this.loadPageData(response.html || '<p>Errore: HTML non disponibile</p>');
        this.startTimer();
      },
      error: (err) => {
        console.error("Impossibile avviare la partita", err);
      }
    });
  }

  riprendiPartita(game: any) {
    console.log("Riprendo partita esistente:", game);//debug
    this.currentGameId = game.id;
    this.clicks = game.clicks;
    // Calcola i secondi passati basandoti sul backend se possibile, altrimenti riparti
    this.elapsedSeconds = 0; 
    this.startTimer();
    // NOTA: il backend qui dovrebbe fornirti l'HTML della pagina CORRENTE salvata nel DB
    // Se non lo fa nella GET, dovrai fare una chiamata a parte.
    if(game.html) this.loadPageData(game.html);
    else console.warn("ATTENZIONE: Il backend non ha inviato l'HTML della partita esistente!");//debug
  }

  loadPageData(rawHtml: string) {
    this.safeWikiHtml = this.sanitizer.bypassSecurityTrustHtml(rawHtml);
  }

  onWikiLinkClick(event: MouseEvent) {
    const target= event.target as HTMLElement;
    const anchor= target.closest('a.wiki-game-link');
    if(!anchor) return; 
    event.preventDefault();
    const targetTitle= anchor.getAttribute('data-wiki-link');
    if(!targetTitle) {
      console.warn("Link esterno o senza titolo ignorato:", anchor);
      return;
    }
    console.log("Mossa su:", targetTitle);
    this.makeMove(targetTitle);
  }
  
  makeMove(targetPage: string) {
      if (!this.currentGameId) return;
      this.restService.makeMove(this.currentGameId, targetPage).subscribe({
          next: (response) => {
              if (response.status === 'WON') {
                  this.stopTimer();
                  alert(`Vittoria! Tempo: ${this.formattedTime}, Passaggi: ${response.clicks}`);
                  this.router.navigate(['/dashboard']);
              }else{
                  this.clicks = response.clicks;
                  this.loadPageData(response.html || '<p>Errore: HTML non disponibile</p>');//debug
                  window.scrollTo(0, 0); 
              }
          },
          error: (err) => {
              alert(err.error?.message || "Errore durante la mossa!");
              console.error("Errore mossa:", err);
          }
      });
  }

  startTimer() {
    this.stopTimer();
    this.timerSub = interval(1000).subscribe(() => {
      this.elapsedSeconds++;
      const minutes = Math.floor(this.elapsedSeconds / 60).toString().padStart(2, '0');
      const seconds = (this.elapsedSeconds % 60).toString().padStart(2, '0');
      this.formattedTime = `${minutes}:${seconds}`;
    });
  }

  stopTimer() {
    if (this.timerSub) {
      this.timerSub.unsubscribe();
      this.timerSub = undefined;
    }
  }
}