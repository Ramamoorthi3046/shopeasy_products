import { DataTypes } from 'sequelize';
import bcrypt from 'bcryptjs';
import sequelize from '../config/db.js';

const User = sequelize.define(
  'User',
  {
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      set(value) {
        this.setDataValue('email', String(value).trim().toLowerCase());
      },
    },
    password: { type: DataTypes.STRING(100), allowNull: false },
    role: { type: DataTypes.ENUM('admin', 'customer'), allowNull: false, defaultValue: 'customer' },
  },
  {
    tableName: 'users',
    indexes: [{ name: 'email', unique: true, fields: ['email'] }],
    // The password hash is left out of every query unless you ask for User.scope('withPassword').
    defaultScope: { attributes: { exclude: ['password'] } },
    scopes: { withPassword: { attributes: { include: ['password'] } } },
    hooks: {
      beforeSave: async (user) => {
        if (user.changed('password')) user.password = await bcrypt.hash(user.password, 10);
      },
    },
  }
);

export default User;
