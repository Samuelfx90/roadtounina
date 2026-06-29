import express from 'express';
import dotenv from 'dotenv';
import { sequelize } from './models/index.js';
import authRoutes from './routes/authroutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use('/api/auth', authRoutes);

sequelize.sync({alter: true}).then(() => {
    console.log('Database sincronizzato');
    app.listen(PORT, () => {
        console.log(`Server in ascolto sulla porta ${PORT}`);
    });
}).catch((error) => {
    console.error('Errore durante la sincronizzazione del database:', error);
});