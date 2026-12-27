import { env } from '../../config/env.js';
import * as authService from './auth.service.js';

const isProd = env.NODE_ENV === 'production';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  path: '/api/v1/auth',
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

const CLEAR_COOKIE_OPTIONS = {
  httpOnly: COOKIE_OPTIONS.httpOnly,
  secure: COOKIE_OPTIONS.secure,
  sameSite: COOKIE_OPTIONS.sameSite,
  path: COOKIE_OPTIONS.path,
};

export async function register(req, res, next) {
  try {
    const user = await authService.registerUser(req.body);
    res.status(201).json({ message: 'Registration successful', user });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const isMobile = req.headers['x-client-type'] === 'mobile';
    const device = req.headers['user-agent'] || (isMobile ? 'mobile' : 'web');

    const { accessToken, refreshToken, user } = await authService.loginUser({
      ...req.body,
      device,
    });

    if (!isMobile) {
      res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);
      return res.json({ accessToken, user });
    }

    // Mobile stores tokens in Expo SecureStore
    return res.json({ accessToken, refreshToken, user });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req, res, next) {
  try {
    const isMobile = req.headers['x-client-type'] === 'mobile';
    const rawRefresh = isMobile ? req.body?.refreshToken : req.cookies?.refreshToken;
    const device = req.headers['user-agent'] || (isMobile ? 'mobile' : 'web');

    const { accessToken, refreshToken } = await authService.rotateRefreshToken(rawRefresh, device);

    if (!isMobile) {
      res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);
      return res.json({ accessToken });
    }

    return res.json({ accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    const isMobile = req.headers['x-client-type'] === 'mobile';
    const rawRefresh = isMobile ? req.body?.refreshToken : req.cookies?.refreshToken;

    await authService.logoutSession(rawRefresh);
    res.clearCookie('refreshToken', CLEAR_COOKIE_OPTIONS);
    res.json({ message: 'Logged out' });
  } catch (err) {
    next(err);
  }
}