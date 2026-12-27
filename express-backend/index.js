import express from 'express';
import dotenv from 'dotenv';
import { sequelize } from './models/database.js';
import authRoutes from './routes/authRoutes.js';
import gameRoutes from './routes/gameRoutes.js';
import cors from 'cors';
import morgan from 'morgan';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const corsOptions = {
    origin: ['http://localhost:4200','https://roadtounina-d44rf2h7o-rosa-e279.vercel.app/register','https://roadtounina-nu.vercel.app','https://roadtounina-rosa-e279.vercel.app'], 
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.use(morgan('dev'));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/games', gameRoutes);
app.use((err, req, res, next) => {
    console.error(err); 
    res.status(err.status || 500).json({
        error: true,
        message: err.message || "Errore interno del server"
    });
});
app.listen(PORT, () => {
        console.log(`Server in ascolto sulla porta ${PORT}`);
    });