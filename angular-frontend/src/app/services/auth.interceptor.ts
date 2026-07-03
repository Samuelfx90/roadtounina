import { HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Auth } from './auth';

export function authInterceptor(req: HttpRequest<unknown>, next: HttpHandlerFn) {
    const token = inject(Auth).getToken(); 
    if (token) {
        const cloned = req.clone({
            headers: req.headers.set('Authorization', `Bearer ${token}`)
        });
        return next(cloned);
    }
    return next(req);
}


