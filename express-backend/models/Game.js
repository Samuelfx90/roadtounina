import { DataTypes } from "sequelize";

export function createGameModel(database) {
    return database.define('Game', {
        startPage: {
            type: DataTypes.STRING,
            allowNull: false
        },
        targetPage: {
            type: DataTypes.STRING,
            allowNull: false
        },
        status: {
            type: DataTypes.ENUM('IN_PROGRESS','WON','FORFEIT'),
            defaultValue: 'IN_PROGRESS'
        },
        startTime: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        },
        endTime: {
            type: DataTypes.DATE,
            allowNull:true
        },
        clicks: {
            type: DataTypes.INTEGER,
            defaultValue: 0
        }
    });
}