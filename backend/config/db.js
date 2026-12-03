import { Sequelize } from 'sequelize';

// MySQL connection. The values come from backend/.env
const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASS || '', {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  dialect: 'mysql',
  logging: false,
  // After MySQL restarts, the first login must fetch the server's public key. This allows it.
  // Fine on localhost; for a remote database use TLS instead of this option.
  dialectOptions: { allowPublicKeyRetrieval: true },
  define: {
    underscored: true, // createdAt -> created_at, brandId -> brand_id
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci',
  },
});

export default sequelize;
