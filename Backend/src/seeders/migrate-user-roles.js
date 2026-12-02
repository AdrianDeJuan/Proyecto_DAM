require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/database');

async function migrateUserRoles() {
  try {
    await connectDB();
    const users = mongoose.connection.collection('users');
    const rolesCollection = mongoose.connection.collection('roles');
    const documents = await users.find({}).toArray();
    const buyerRole = await rolesCollection.findOne({
      name: 'buyer',
      deletedAt: null,
      isActive: { $ne: false }
    });

    let migrated = 0;
    let alreadyUpdated = 0;
    const invalidUsers = [];

    for (const user of documents) {
      const roles = Array.isArray(user.roles) ? [...user.roles] : [];
      if (user.role && !roles.some((role) => String(role) === String(user.role))) {
        roles.push(user.role);
      }

      if (!roles.length) {
        invalidUsers.push(String(user._id));
        continue;
      }

      const roleDocuments = await rolesCollection.find({ _id: { $in: roles } }).toArray();
      if (roleDocuments.length !== new Set(roles.map(String)).size) {
        invalidUsers.push(String(user._id));
        continue;
      }
      const adminRole = roleDocuments.find((role) => role.name === 'admin');
      const isAdmin = Boolean(adminRole);

      if (isAdmin) {
        roles.splice(0, roles.length, adminRole._id);
      } else {
        if (!buyerRole) {
          invalidUsers.push(String(user._id));
          continue;
        }
        if (!roles.some((roleId) => String(roleId) === String(buyerRole._id))) {
          roles.push(buyerRole._id);
        }
      }

      const uniqueRoles = [...new Map(roles.map((role) => [String(role), role])).values()];
      const needsUpdate = !Array.isArray(user.roles) ||
        uniqueRoles.length !== (user.roles || []).length ||
        Object.prototype.hasOwnProperty.call(user, 'role');

      if (!needsUpdate) {
        alreadyUpdated += 1;
        continue;
      }

      await users.updateOne(
        { _id: user._id },
        {
          $set: { roles: uniqueRoles },
          $unset: { role: '' }
        }
      );
      migrated += 1;
    }

    console.log('Migración User.role → User.roles completada.');
    console.log(`Usuarios actualizados: ${migrated}`);
    console.log(`Usuarios ya migrados: ${alreadyUpdated}`);

    if (invalidUsers.length) {
      console.error(`Usuarios sin rol que requieren revisión manual: ${invalidUsers.join(', ')}`);
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('No se pudo migrar los roles de usuarios:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

migrateUserRoles();
