import { DataTypes } from "sequelize";
import sequelize from "./database.js";

const Game= sequelize.define('Game',{
    startPage: {
        type: DataTypes.STRING,
        allowNull: false
    },
    targetPage: {
        type: DataTypes.STRING,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('IN_PROGRESS','WON','FORFEIT'),//rivedi stati possibili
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

export default Game;import { DataTypes } from "sequelize";
import sequelize from "./database.js";

const Game= sequelize.define('Game',{
    startPage: {
        type: DataTypes.STRING,
        allowNull: false
    },
    targetPage: {
        type: DataTypes.STRING,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('IN_PROGRESS','WON','FORFEIT'),//rivedi stati possibili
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

export default Game;