const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// In-memory store for registrations awaiting OTP verification.
// Nothing is written to MongoDB until verification succeeds.
// Entries expire after TTL_MS; a background sweep cleans up stragglers.

const TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

const pending = new Map();

// Periodic sweep of expired entries
setInterval(() => {
  const now = Date.now();
  for (const [email, entry] of pending) {
    if (entry.expiresAt <= now) pending.delete(email);
  }
}, 60 * 1000);

const generateOtp = () => crypto.randomInt(100000, 999999).toString();

/**
 * Create (or replace) a pending registration.
 * The password is hashed before storage; the plaintext is never kept.
 * Returns the plaintext OTP for delivery (email service goes here later).
 */
exports.create = async ({ email, username, password }) => {
  const passwordHash = await bcrypt.hash(password, 10);
  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);

  pending.set(email, {
    email,
    username,
    passwordHash,
    otpHash,
    attempts: 0,
    expiresAt: Date.now() + TTL_MS
  });

  return otp;
};

/** True if there is a live (non-expired) pending entry for this email. */
exports.exists = (email) => {
  const entry = pending.get(email);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) { pending.delete(email); return false; }
  return true;
};

/**
 * Verify the OTP.
 * Returns:
 *   { email, username, passwordHash }  — success
 *   null                               — wrong OTP (or no entry)
 *   'expired'                          — entry timed out
 *   'locked'                           — too many failed attempts
 */
exports.verify = async (email, otp) => {
  const entry = pending.get(email);
  if (!entry) return null;

  if (entry.expiresAt <= Date.now()) {
    pending.delete(email);
    return 'expired';
  }

  if (entry.attempts >= MAX_ATTEMPTS) {
    pending.delete(email);
    return 'locked';
  }

  const valid = await bcrypt.compare(otp, entry.otpHash);
  if (!valid) {
    entry.attempts += 1;
    return null;
  }

  // Remove from pending — user will be persisted by the caller
  pending.delete(email);
  return { email: entry.email, username: entry.username, passwordHash: entry.passwordHash };
};

/**
 * Regenerate the OTP for an existing pending registration (resend).
 * Returns the new plaintext OTP, or null if there is no live entry.
 */
exports.regenerateOtp = async (email) => {
  const entry = pending.get(email);
  if (!entry || entry.expiresAt <= Date.now()) {
    pending.delete(email);
    return null;
  }

  const otp = generateOtp();
  entry.otpHash = await bcrypt.hash(otp, 10);
  entry.attempts = 0;
  entry.expiresAt = Date.now() + TTL_MS;
  return otp;
};
