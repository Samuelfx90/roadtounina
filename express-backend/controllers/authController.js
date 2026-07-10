import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User }  from "../models/database.js";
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
    res.status(201).json({ message: "Utente registrato con successo", user: newUser });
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