import sequelize from "./database.js";
import Game from "./Game.js";
import User from "./User.js";
import Move from "./Move.js";

// Define associations
User.hasMany(Game, { foreignKey: 'userId', as: 'games' });
Game.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Game.hasMany(Move, { foreignKey: 'gameId', as: 'moves' });
Move.belongsTo(Game, { foreignKey: 'gameId', as: 'game' });

export { sequelize, Game, User, Move };