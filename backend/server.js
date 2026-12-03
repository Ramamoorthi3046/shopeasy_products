import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'node:url';
import { sequelize } from './models/index.js';
import routes from './routes/index.js';
import { routeNotFound, errorHandler } from './middleware/error.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/', (req, res, next) => {
  console.log(`API request: ${req.method} ${req.originalUrl}`);
  next();
});
app.use('/uploads', express.static(fileURLToPath(new URL('./uploads/', import.meta.url))));
app.use('/api', routes);

app.use(routeNotFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const start = async () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing in backend/.env');

  await sequelize.authenticate(); // connect to MySQL (throws if it cannot)
  console.log(`MySQL connected: ${process.env.DB_NAME} on ${process.env.DB_HOST || 'localhost'}`);
  await sequelize.sync(); // create the tables if they do not exist yet
  app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}/api`));
};

start().catch((error) => {
  console.error('Failed to start API:', error.message);
  console.error('Check that MySQL is running and DB_NAME, DB_USER and DB_PASS in backend/.env are correct.');
  process.exit(1);
});
