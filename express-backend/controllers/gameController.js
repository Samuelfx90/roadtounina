import { getRandomPage } from '../services/wikipediaService.js';
import Game from '../models/Game.js';
import Move from '../models/Move.js';

const TARGET_PAGE = 'Università degli Studi di Napoli Federico II';

export const startGame = async (req, res, next) => {
    try {
        const startPage = await getRandomPage();
        const newGame = await Game.create({ 
            userId: req.user.id,
            startPage: startPage, 
            targetPage: TARGET_PAGE,
            status: 'IN_PROGRESS'
        });
        await Move.create({
            gameId: newGame.id,
            pageName: startPage,
            stepOrder: 0
        });
        res.status(201).json({
            message: 'Nuova partita iniziata',
            gameId: newGame.id,
            startPage: startPage,
            targetPage: TARGET_PAGE
        });
    } catch (error) {
        console.error('Errore durante l\'avvio della partita:', error);
        next({status: 500, message: 'Errore del server durante l\'avvio della partita'});
    }
};