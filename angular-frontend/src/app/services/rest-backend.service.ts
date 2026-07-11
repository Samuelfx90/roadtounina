import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class RestBackendService {
    private baseUrl = environment.apiUrl; 
    private http = inject(HttpClient);
    startGame(): Observable<any> {
        return this.http.post(`${this.baseUrl}/games`, {});
    }
    makeMove(gameId: number, targetPage: string): Observable<any> {
        return this.http.post(`${this.baseUrl}/games/${gameId}/moves`, { targetPage: targetPage });
    }
    getCurrentGame(): Observable<any> {
        return this.http.get(`${this.baseUrl}/games/current`);
    }
    getWikiPageHtml(pageName: string): Observable<{ html: string }> {
        return this.http.get<{ html: string }>(`${this.baseUrl}/wiki/${encodeURIComponent(pageName)}`);
    }
    getLeaderboard(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/games/leaderboard`);
    }
    getMyStats(): Observable<any> {
        return this.http.get<any>(`${this.baseUrl}/games/mystats`);
    }
    getHistory(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/games/history`);
    }
    abandonGame(gameId: number) {
    return this.http.put(`${this.baseUrl}/games/${gameId}/abandonGame`, {}); 
    }
}