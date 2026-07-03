import { Component, inject, OnInit } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router'; 
import { RestBackendService } from '../../services/rest-backend.service'; 

@Component({
  selector: 'app-game',
  templateUrl: './game.html',
  styleUrl: './game.css'
})
export class Game implements OnInit {
  sanitizer = inject(DomSanitizer);
  restService = inject(RestBackendService);
  router = inject(Router);
  safeWikiHtml: SafeHtml = '';
  currentGameId: number | null = null; 

  ngOnInit() {this.avviaNuovaPartita();}

  avviaNuovaPartita() {
    this.restService.startGame().subscribe({
      next: (response) => {
        this.currentGameId = response.gameId;
        this.loadPageData(response.html);
      },
      error: (err) => {
        console.error("Impossibile avviare la partita", err);
      }
    });
  }

  loadPageData(rawHtml: string) {
    this.safeWikiHtml = this.sanitizer.bypassSecurityTrustHtml(rawHtml);
  }

  onWikiLinkClick(event: MouseEvent) {
    const target= event.target as HTMLElement;
    const anchor= target.closest('a');
    if(!anchor) return; 
    event.preventDefault();
    const targetTitle= anchor.getAttribute('title');
    const href= anchor.getAttribute('href');
    if(!targetTitle || anchor.classList.contains('external')) {
      console.warn("Link esterno o senza titolo ignorato:", anchor);
      return;
    }
    if(href && href.startsWith('#')) return;
    if(targetTitle.includes(":")) {
      console.warn("Link a namespace ignorato:", targetTitle);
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
                  alert(`Vittoria! Tempo: ${response.timeSeconds}s, Passaggi: ${response.clicks}`);
                  this.router.navigate(['/dashboard']);
              }else{
                  this.loadPageData(response.html);
                  window.scrollTo(0, 0); 
              }
          },
          error: (err) => {
              alert(err.error?.message || "Errore durante la mossa!");
              console.error("Errore mossa:", err);
          }
      });
  }
}