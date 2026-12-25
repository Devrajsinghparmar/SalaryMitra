import crypto from 'node:crypto';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { User } from '../../models/user.model.js';
import { Session } from '../../models/session.model.js';
import { env } from '../../config/env.js';
import { USER_STATUS } from '@salary-mitra/shared';

const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function signAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );
}

async function createSession(userId, familyId = crypto.randomUUID(), device = 'web') {
  const rawRefresh = crypto.randomBytes(40).toString('hex');
  const refreshTokenHash = hashToken(rawRefresh);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  await Session.create({
    userId,
    refreshTokenHash,
    familyId,
    device,
    expiresAt,
  });

  return rawRefresh;
}

export async function registerUser({ name, email, password, currency, timezone }) {
  const existing = await User.findOne({ email });
  if (existing) {
    const err = new Error('Email is already registered');
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const user = await User.create({
    name,
    email,
    passwordHash,
    currency,
    timezone,
  });

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    currency: user.currency,
    timezone: user.timezone,
  };
}

export async function loginUser({ email, password, device }) {
  const user = await User.findOne({ email });
  if (!user) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  if (user.status === USER_STATUS.BLOCKED) {
    const err = new Error('Account is blocked. Contact support.');
    err.statusCode = 403;
    throw err;
  }

  const valid = await argon2.verify(user.passwordHash, password);
  if (!valid) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const accessToken = signAccessToken(user);
  const refreshToken = await createSession(user._id, crypto.randomUUID(), device);

  return {
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      currency: user.currency,
      timezone: user.timezone,
    },
  };
}

export async function rotateRefreshToken(rawRefreshToken, device = 'web') {
  if (!rawRefreshToken) {
    const err = new Error('Refresh token missing');
    err.statusCode = 401;
    throw err;
  }

  const tokenHash = hashToken(rawRefreshToken);
  const session = await Session.findOne({ refreshTokenHash: tokenHash });

  if (!session) {
    const err = new Error('Invalid refresh token');
    err.statusCode = 401;
    throw err;
  }

  // Reuse detection: if an already-revoked token is used, revoke the entire token family
  if (session.revokedAt) {
    await Session.updateMany(
      { familyId: session.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    const err = new Error('Token reuse detected. All sessions revoked.');
    err.statusCode = 401;
    throw err;
  }

  if (session.expiresAt <= new Date()) {
    const err = new Error('Refresh token expired');
    err.statusCode = 401;
    throw err;
  }

  const user = await User.findById(session.userId);
  if (!user || user.status === USER_STATUS.BLOCKED) {
    const err = new Error('User unavailable');
    err.statusCode = 403;
    throw err;
  }

  // Revoke old session and issue replacement in the same family
  session.revokedAt = new Date();
  await session.save();

  const accessToken = signAccessToken(user);
  const refreshToken = await createSession(user._id, session.familyId, device);

  return { accessToken, refreshToken };
}

export async function logoutSession(rawRefreshToken) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await Session.updateOne(
    { refreshTokenHash: tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}