// game.component.ts
import { Component, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { RestBackendService } from '../../services/rest-backend.service'; 

@Component({
  selector: 'app-game',
  templateUrl: './game.html',
  styleUrl: './game.css'
})
export class GameComponent {
  sanitizer = inject(DomSanitizer);
  restService = inject(RestBackendService);
  safeWikiHtml: SafeHtml = '';
  currentGameId: number = 1; // Preso dalla rotta o dallo stato
  // Funzione simulata che viene chiamata quando ricevi i dati dal backend
  loadPageData(rawHtml: string) {
    // Diciamo ad Angular che l'HTML è sicuro da renderizzare
    this.safeWikiHtml = this.sanitizer.bypassSecurityTrustHtml(rawHtml);
  }
  // LA MAGIA: L'intercettore dei click
  onWikiLinkClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    // Risaliamo il DOM per trovare il tag <a> (nel caso l'utente abbia cliccato su un <i> o <span> dentro il link)
    const anchor = target.closest('a');
    if (!anchor) return; // Non ha cliccato su un link, ignoriamo
    const href = anchor.getAttribute('href');
    // Controlliamo se è un link interno di Wikipedia (iniziano tipicamente con /wiki/)
    if (href && href.startsWith('/wiki/')) {
        // BLOCCA IL COMPORTAMENTO DI DEFAULT (Addio refresh della pagina!)
        event.preventDefault();
        // Estrapoliamo il nome della pagina (es. /wiki/Informatica -> Informatica)
        // Decodifichiamo l'URI per gestire spazi (es. %20) o caratteri accentati
        const targetPage = decodeURIComponent(href.replace('/wiki/', ''));
        // Opzionale: blocca link a pagine speciali come "File:", "Aiuto:", "Speciale:"
        if (targetPage.includes(':')) {
            console.warn("Link speciale ignorato:", targetPage);
            return;
        }
        console.log("Mossa verso:", targetPage);
        // Fai la chiamata POST al tuo backend passando il targetPage
        this.makeMove(targetPage);
    } else {
        // Se è un link esterno (es. fonti a fondo pagina), blocchiamo comunque
        // per evitare che l'utente esca dal gioco senza accorgersene.
        event.preventDefault();
        console.warn("Link esterno bloccato");
    }
  }
  makeMove(targetPage: string) {
      // Qui chiami il tuo backend: POST /api/games/:id/moves
      // this.restService.makeMove(this.currentGameId, targetPage).subscribe(...)
  }
}