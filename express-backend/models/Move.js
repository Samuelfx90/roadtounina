import { DataTypes } from "sequelize";

export function createMoveModel(database) {
    return database.define('Move', {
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
}

