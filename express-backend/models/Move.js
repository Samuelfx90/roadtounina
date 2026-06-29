import { DataTypes } from "sequelize";
import sequelize from "./database.js";

const Move = sequelize.define('Move', {
    pageName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    stepOrder: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    timestamp: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
});

export default Move;