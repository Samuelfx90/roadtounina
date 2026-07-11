import { getRandomPage } from '../services/wikipediaService.js';
import { getPageData } from '../services/wikipediaService.js';
import { Sequelize, Op } from 'sequelize';
import { sequelize } from '../models/database.js';
import { Game , Move, User } from '../models/database.js';

const TARGET_PAGE = 'Università degli Studi di Napoli Federico II';

export const startGame = async (req, res, next) => {
    try {
        console.log("--- START GAME ---");
        console.log("Dati utente dal Token:", req.user);
        const startPage = await getRandomPage();
        const startPageData = await getPageData(startPage);
        if (!startPageData) {
            return res.status(500).json({ message: 'Errore nel recupero della pagina iniziale' });
        }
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
            targetPage: TARGET_PAGE,
            html: startPageData.html,
            startTime: newGame.startTime
        });
    } catch (error) {
        console.error('Errore durante l\'avvio della partita:', error);
        next({status: 500, message: 'Errore del server durante l\'avvio della partita'});
    }
};

export const makeMove = async (req, res, next) => {
    try {
        const gameId = req.params.gameId;
        const { targetPage } = req.body;
        const userId = req.user.id;
        const game = await Game.findOne({ where: { id: gameId, userId: userId } });
        if (!game) {
            return res.status(404).json({ message: 'Partita non trovata' });
        }
        if (game.status !== 'IN_PROGRESS') {
            return res.status(400).json({ message: 'La partita è già terminata' });
        }
        const lastMove = await Move.findOne({
            where: { gameId: gameId },
            order: [['stepOrder', 'DESC']]
        });
        const currentPageTitle = lastMove ? lastMove.pageName : game.startPage;
        const currentPageData = await getPageData(currentPageTitle);
        const isValidMove = currentPageData.links.includes(targetPage);
        if (!isValidMove) {
            return res.status(400).json({ message: 'Mossa non valida: il link non esiste nella pagina corrente' });
        }
        const newStepOrder = lastMove ? lastMove.stepOrder + 1 : 1;
        await Move.create({
            gameId: gameId,
            pageName: targetPage,
            stepOrder: newStepOrder
        });
        game.clicks += 1;
        if (targetPage === game.targetPage) {
            game.status = 'WON';
            game.endTime = new Date();
            await game.save();
            const totalTime = (game.endTime - game.startTime) / 1000; 
            return res.status(200).json({
                status: 'WON',
                message: 'Hai vinto la partita!',
                clicks: game.clicks,
                totalTime: totalTime
            });
        }
        await game.save();
        const nextPageData = await getPageData(targetPage);
        res.status(201).json({
            status: 'IN_PROGRESS',
            clicks: game.clicks,
            currentPage: targetPage,
            html: nextPageData.html
        });
    }catch (error) {
        console.error('Errore durante la mossa:', error);
        next({status: 500, message: 'Errore del server durante la mossa'});
    }
};

export const getHistory = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 50;
        const offset = (page - 1) * limit;

        // Eseguiamo il findAndCountAll ordinando UNICAMENTE per endTime sulla tabella principale
        // Questo evita i bug di subquery di Sequelize e garantisce che le partite recenti siano sempre in cima
        const { count, rows: history } = await Game.findAndCountAll({
            where: { status: { [Op.or]: ['WON', 'FORFEIT'] } },
            include: [
                { model: User, as: 'user', attributes: ['username'] },
                { model: Move, as: 'moves', attributes: ['pageName', 'stepOrder'] }
            ],
            order: [
                ['endTime', 'DESC']
            ],
            limit: limit,
            offset: offset,
            distinct: true // Evita duplicati nel conteggio dovuti all'include 1-a-N
        });

        const formattedHistory = history.map(game => {
            const totalTime = game.endTime && game.startTime 
                ? (game.endTime - game.startTime) / 1000 : 0;
            
            // Ordiniamo le mosse in memoria per evitare conflitti SQL con limit/offset
            const sortedMoves = game.moves ? [...game.moves].sort((a, b) => a.stepOrder - b.stepOrder) : [];

            return {
                id: game.id,
                player: game.user ? game.user.username : 'Utente Sconosciuto',
                startPage: game.startPage,
                targetPage: game.targetPage,
                clicks: game.clicks,
                totalTime: totalTime,
                path: sortedMoves.map(move => move.pageName),
                status: game.status
            };
        });

        res.status(200).json({
            data: formattedHistory,
            currentPage: page,
            totalPages: Math.ceil(count / limit),
            totalItems: count
        });
    } catch (error) {
        console.error('Errore durante il recupero della cronologia:', error);
        next({ status: 500, message: 'Errore del server durante il recupero della cronologia' });
    }
};

export const getLeaderboard = async (req, res, next) => {
    try {
        // Controlliamo se la richiesta richiede esplicitamente la paginazione
        const isPaginated = req.query.page !== undefined;
        const page = isPaginated ? parseInt(req.query.page) : 1;
        const limit = isPaginated ? 50 : 10; // 10 elementi di default per il widget, 50 per la pagina intera
        const offset = isPaginated ? (page - 1) * limit : 0;

        const queryOptions = {
            where: { status: 'WON' },
            attributes: [
                'userId',
                [Sequelize.fn('MIN', Sequelize.col('clicks')), 'bestScore'],
                [Sequelize.fn('COUNT', Sequelize.col('Game.id')), 'totalWins']
            ],
            include: [{ model: User, as: 'user', attributes: ['username'] }],
            group: ['userId', 'user.id', 'user.username'],
            order: [
                [Sequelize.literal('bestScore'), 'ASC'],
                [Sequelize.literal('totalWins'), 'DESC']
            ],
            limit: limit,
            offset: offset
        };

        if (!isPaginated) {
            // Comportamento originale (per il Widget della Dashboard): ritorna direttamente l'array piatto
            const leaderboard = await Game.findAll(queryOptions);
            const formattedLeaderboard = leaderboard.map(entry => ({
                player: entry.user ? entry.user.username : 'Utente Sconosciuto',
                bestScore: entry.getDataValue('bestScore'),
                totalWins: entry.getDataValue('totalWins')
            }));
            return res.status(200).json(formattedLeaderboard);
        } else {
            // Comportamento paginato (per la pagina Hall of Fame completa)
            const { count, rows: leaderboard } = await Game.findAndCountAll(queryOptions);
            const totalItems = Array.isArray(count) ? count.length : count;

            const formattedLeaderboard = leaderboard.map(entry => ({
                player: entry.user ? entry.user.username : 'Utente Sconosciuto',
                bestScore: entry.getDataValue('bestScore'),
                totalWins: entry.getDataValue('totalWins')
            }));

            return res.status(200).json({
                data: formattedLeaderboard,
                currentPage: page,
                totalPages: Math.ceil(totalItems / limit),
                totalItems: totalItems
            });
        }
    } catch (error) {
        console.error('Errore durante il recupero della classifica:', error);
        next({ status: 500, message: 'Errore del server durante il recupero della classifica' });
    }
};

export const getCurrentGame = async (req, res, next) => {
    try {
        const userId = req.user.id;        
        const games = await Game.findAll({
            where: {
                userId: userId,
                status: 'IN_PROGRESS'
            },
            order: [['id', 'DESC']],
            include: [
                {
                    model: Move,
                    as: 'moves'
                }
            ]
        });

        if (!games || games.length === 0) {
            return res.status(404).json({ message: 'Nessuna partita in corso trovata' });
        }
        if (games.length > 1) {
            console.warn(`ATTENZIONE: Trovate ${games.length} partite in sospeso. Auto-pulizia in corso...`);
            for (let i = 1; i < games.length; i++) {
                games[i].status = 'FORFEIT';
                games[i].endTime = new Date();
                await games[i].save();
            }
        }
        const currentGame = games[0]; 
        if (currentGame.moves && currentGame.moves.length > 0) {
            currentGame.moves.sort((a, b) => a.stepOrder - b.stepOrder);
        }

        const lastMove = currentGame.moves && currentGame.moves.length > 0 
            ? currentGame.moves[currentGame.moves.length - 1] 
            : null;
            
        const currentPageTitle = lastMove ? lastMove.pageName : currentGame.startPage;
        const currentPageData = await getPageData(currentPageTitle);

        res.status(200).json({
            id: currentGame.id,
            startPage: currentGame.startPage,
            targetPage: currentGame.targetPage,
            clicks: currentGame.clicks,
            status: currentGame.status,
            currentPage: currentPageTitle,
            html: currentPageData.html,
            startTime: currentGame.startTime 
        });
    } catch (error) {
        console.error('Errore durante il recupero della partita corrente:', error);
        next({ status: 500, message: 'Errore del server durante il recupero della partita corrente' });
    }
};

export const getMyStats = async (req, res, next) => {
    try {
        const userId = req.user.id;
        
        // Prendiamo tutte le partite vinte da questo utente
        const myGames = await Game.findAll({
            where: { userId: userId, status: 'WON' }
        });

        const gamesWon = myGames.length;
        let minClicks = null;
        let bestTime = null; // in secondi

        // Calcoliamo i record
        myGames.forEach(game => {
            if (minClicks === null || game.clicks < minClicks) minClicks = game.clicks;
            
            const time = (game.endTime - game.startTime) / 1000;
            if (bestTime === null || time < bestTime) bestTime = time;
        });

        res.status(200).json({
            gamesWon: gamesWon,
            minClicks: minClicks || 0,
            bestTime: bestTime || 0
        });
    } catch (error) {
        console.error('Errore stats:', error);
        next({ status: 500, message: 'Errore nel recupero statistiche' });
    }
};

export const abandonGame = async (req, res, next) => {
    try {
        console.log("qui");
        const gameId = req.params.gameId;
        const userId = req.user.id;
        const game = await Game.findOne({ where: { id: gameId, userId: userId } });
        if (!game) {
            console.log('in if');
            return res.status(404).json({ message: "Partita non trovata o non autorizzata" });
        }
        if (game.status === 'IN_PROGRESS') {
            game.status = 'FORFEIT';
            game.endTime = new Date();
            await game.save();
            return res.status(200).json({ 
                message: "Partita abbandonata con successo",
                status: game.status 
            });
        } else {
            return res.status(400).json({ 
                message: "Impossibile abbandonare: la partita è già terminata o vinta" 
            });
        }
    } catch (error) {
        console.error("Errore nell'abbandono della partita:", error);
        next({ status: 500, message: 'Errore del server durante l\'abbandono' });
    }
};
