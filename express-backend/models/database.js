import { Sequelize } from 'sequelize';
import { createUserModel } from './User.js';
import { createGameModel } from './Game.js';
import { createMoveModel } from './Move.js';
import pg from 'pg';
import "dotenv/config.js";
if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL non definito nel file .env");
}

export const sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: "postgres",
    dialectModule: pg,
    dialectOptions: {
        ssl: {
            require: true,
            rejectUnauthorized: false
        }
    }
});

createUserModel(sequelize);
createGameModel(sequelize);
createMoveModel(sequelize);
export const { User, Game, Move } = sequelize.models;

User.hasMany(Game, { 
    foreignKey: 'userId', 
    as: 'games', 
    onDelete: 'CASCADE' 
});
Game.belongsTo(User, { 
    foreignKey: 'userId', 
    as: 'user', 
    onDelete: 'CASCADE' 
});

Game.hasMany(Move, { 
    foreignKey: 'gameId', 
    as: 'moves', 
    onDelete: 'CASCADE' 
});
Move.belongsTo(Game, { 
    foreignKey: 'gameId', 
    as: 'game', 
    onDelete: 'CASCADE' 
});

sequelize.sync().then(() => {
    console.log('Database sincronizzato e aggiornato correttamente');
}).catch((error) => {
    console.error('Errore durante la sincronizzazione del database:', error);
});

export default sequelize;

