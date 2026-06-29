import { Sequelize } from 'sequelize';

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './roadtounina.sqlite',
    logging: false,
});

export default sequelize;