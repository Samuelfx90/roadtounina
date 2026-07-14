import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User, Game, Move }  from "../models/database.js";
import { Sequelize } from "sequelize";
import { sequelize } from "../models/database.js";

export const register = async (req, res) => {
    try {
        const { username, password } = req.body;
        const existingUser = await User.findOne({ where: { username } });
        if (existingUser) {
            return res.status(400).json({ message: "Username già in uso" });
        }
        const salt= await bcrypt.genSalt(10);
        const hashedPassword= await bcrypt.hash(password,salt);
        const newUser = await User.create({ username, password: hashedPassword });
        res.status(201).json({ message: "Utente registrato con successo", user: newUser.username });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Errore del server" });
    }
};

export const login = async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ where: { username } });
        if (!user) {
            return res.status(400).json({ message: "Credenziali non valide" });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Credenziali non valide" });
        }
        const token = jwt.sign(
            { id: user.id, username: user.username }, 
            process.env.TOKEN_SECRET, 
            { expiresIn: "12h" }
        );
        res.json({ 
            message: "Login effettuato con successo", 
            token: token,
            username: user.username});
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Errore del server" });
    }
};

export const deleteUserByUsername = async (req, res) => {
    try {
        const { username } = req.params;
        const user = await User.findOne({ where: { username } });
        if (!user) {
            return res.status(404).json({ message: "Utente non trovato" });
        }
        const userGames = await Game.findAll({ where: { userId: user.id } });
        const gameIds = userGames.map(game => game.id);//restituisce array con gli id delle partite
        if (gameIds.length > 0) {
            await Move.destroy({ where: { gameId: gameIds } });
            await Game.destroy({ where: { userId: user.id } });
        }
        await user.destroy();
        res.status(200).json({ message: "Utente e relativi dati di gioco eliminati con successo dal DB di test" });
    } catch (error) {
        console.error("Errore durante la pulizia dei dati del test:", error);
        res.status(500).json({ message: "Errore del server durante la rimozione dell'utente" });
    }
};