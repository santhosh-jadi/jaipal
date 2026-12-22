import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { db, nowIso, logActivity } from '../db/index.js';
import { requireAuth, sanitizeUser, signToken } from '../middleware/auth.js';
import { asyncHandler, cleanString, isEmail } from '../middleware/validate.js';
import { awardLoyaltyPoints } from '../services/loyalty.js';
import { sendEmailNotification, notifyUser } from '../services/notifications.js';
import { config } from '../config.js';
import { DEMO_CREDENTIALS } from '../db/seed.js';

const router = Router();

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function makeReferralCode(name) {
  const prefix = cleanString(name, 6).replace(/[^a-zA-Z]/g, '').toUpperCase() || 'SHIVAM';
  return `${prefix}${Math.floor(100 + Math.random() * 899)}`;
}

// Public demo credentials list for easy testing in preview
router.get('/demo-accounts', (_req, res) => {
  res.json({ accounts: DEMO_CREDENTIALS });
});

// Register (supports customer, owner, admin, delivery role selection or dedicated portals)
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const email = cleanString(req.body.email, 120).toLowerCase();
    const password = String(req.body.password || '');
    const fullName = cleanString(req.body.full_name || req.body.fullName, 100);
    const phone = cleanString(req.body.phone, 20);
    const requestedRole = cleanString(req.body.role || 'customer', 20).toLowerCase();
    const allowedRoles = ['customer', 'delivery', 'owner', 'admin'];
    const role = allowedRoles.includes(requestedRole) ? requestedRole : 'customer';
    const referralCodeInput = cleanString(req.body.referral_code, 30).toUpperCase();
    const dob = cleanString(req.body.date_of_birth, 20) || null;

    if (!isEmail(email)) return res.status(400).json({ error: 'Please provide a valid email address.' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    if (!fullName) return res.status(400).json({ error: 'Full name is required.' });

    const existing = await db.findOne('users', { email });
    if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

    const passwordHash = await bcrypt.hash(password, 10);
    const now = nowIso();
    let referredBy = null;
    if (referralCodeInput) {
      const refUser = await db.findOne('users', { referral_code: referralCodeInput });
      if (refUser) referredBy = refUser.id;
    }

    const user = await db.insert('users', {
      email,
      password_hash: passwordHash,
      full_name: fullName,
      phone,
      role,
      date_of_birth: dob,
      referral_code: makeReferralCode(fullName),
      referred_by: referredBy,
      email_verified: false,
      is_active: true,
      loyalty_points: 0,
      last_login_at: now,
      created_at: now,
      updated_at: now,
    });

    if (role === 'delivery') {
      await db.insert('delivery_personnel', {
        user_id: user.id,
        vehicle_type: cleanString(req.body.vehicle_type || 'Bike', 40),
        vehicle_number: cleanString(req.body.vehicle_number || '', 30),
        license_number: cleanString(req.body.license_number || '', 40),
        current_lat: config.bakery.lat + (Math.random() - 0.5) * 0.02,
        current_lng: config.bakery.lng + (Math.random() - 0.5) * 0.02,
        is_available: true,
        is_online: true,
        rating_avg: 5.0,
        total_deliveries: 0,
        zone: cleanString(req.body.zone || 'Central', 40),
        updated_at: now,
      });
    }

    // Welcome + referral loyalty points for customers
    if (role === 'customer') {
      await awardLoyaltyPoints({
        userId: user.id,
        points: 50,
        type: 'bonus',
        description: 'Welcome Bonus — Thanks for joining SHIVAM BAKERY!',
      });
      if (referredBy) {
        await awardLoyaltyPoints({
          userId: user.id,
          points: 100,
          type: 'referral',
          description: `Referral bonus using code ${referralCodeInput}`,
        });
        await awardLoyaltyPoints({
          userId: referredBy,
          points: 100,
          type: 'referral',
          description: `Friend ${fullName} joined with your referral code`,
        });
      }
    }

    // Create email verification token
    const verifyToken = crypto.randomBytes(24).toString('hex');
    await db.insert('auth_tokens', {
      user_id: user.id,
      token_hash: hashToken(verifyToken),
      type: 'email_verify',
      expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      created_at: now,
    });

    const verifyUrl = `${config.publicUrl}/login?verify=${verifyToken}`;
    await sendEmailNotification({
      userId: user.id,
      to: email,
      subject: 'Verify your SHIVAM BAKERY account',
      text: `Welcome ${fullName}! Verify your email by opening: ${verifyUrl}`,
    });

    const freshUser = await db.findOne('users', { id: user.id });
    const token = signToken(freshUser, Boolean(req.body.rememberMe));
    await logActivity({ user: freshUser, action: 'USER_REGISTERED', entityType: 'user', entityId: freshUser.id, details: { role } });

    res.status(201).json({
      token,
      user: sanitizeUser(freshUser),
      verificationTokenPreview: verifyToken,
      message: 'Account created! A verification link has been sent to your email.',
    });
  })
);

// Login (with optional expectedRole for dedicated role login portals)
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const email = cleanString(req.body.email, 120).toLowerCase();
    const password = String(req.body.password || '');
    const rememberMe = Boolean(req.body.rememberMe);
    const expectedRole = req.body.expectedRole ? cleanString(req.body.expectedRole, 20).toLowerCase() : null;

    if (!isEmail(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await db.findOne('users', { email });
    if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
    if (!user.is_active) return res.status(403).json({ error: 'This account has been deactivated. Contact Admin.' });

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password.' });

    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({
        error: `This account is registered as "${user.role}". Please use the ${user.role} login tab.`,
      });
    }

    const now = nowIso();
    await db.update('users', { id: user.id }, { last_login_at: now, updated_at: now });
    const token = signToken(user, rememberMe);

    // Birthday bonus check
    if (user.role === 'customer' && user.date_of_birth) {
      const today = new Date();
      const mmdd = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      if (String(user.date_of_birth).slice(5, 10) === mmdd) {
        const ledger = await db.list('loyalty_points', { eq: { user_id: user.id, type: 'birthday' } });
        const thisYear = String(today.getFullYear());
        const alreadyAwarded = ledger.some((l) => String(l.created_at).startsWith(thisYear));
        if (!alreadyAwarded) {
          await awardLoyaltyPoints({
            userId: user.id,
            points: 200,
            type: 'birthday',
            description: `Happy Birthday ${user.full_name}! 200 bonus points gift!`,
          });
          await notifyUser({
            user,
            title: 'Happy Birthday from SHIVAM BAKERY!',
            message: 'We added 200 bonus Loyalty Points to your account. Treat yourself to a celebration cake!',
            type: 'offer',
          });
        }
      }
    }

    const freshUser = await db.findOne('users', { id: user.id });
    await logActivity({ user: freshUser, action: 'USER_LOGIN', entityType: 'user', entityId: freshUser.id });

    res.json({
      token,
      user: sanitizeUser(freshUser),
      message: `Welcome back, ${freshUser.full_name}!`,
    });
  })
);

// Logout (stateless JWT acknowledgement + activity log)
router.post(
  '/logout',
  requireAuth,
  asyncHandler(async (req, res) => {
    await logActivity({ user: req.user, action: 'USER_LOGOUT', entityType: 'user', entityId: req.user.id });
    res.json({ message: 'Logged out securely.' });
  })
);

// Current User Profile
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const addresses = await db.list('addresses', { eq: { user_id: req.user.id }, order: { column: 'is_default', ascending: false } });
    const riderProfile = req.user.role === 'delivery'
      ? await db.findOne('delivery_personnel', { user_id: req.user.id })
      : null;
    res.json({ user: req.user, addresses, riderProfile });
  })
);

// Update Profile
router.put(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const patch = {
      full_name: cleanString(req.body.full_name || req.user.full_name, 100),
      phone: cleanString(req.body.phone ?? req.user.phone, 20),
      date_of_birth: req.body.date_of_birth ? cleanString(req.body.date_of_birth, 20) : req.user.date_of_birth,
      avatar_url: req.body.avatar_url ? cleanString(req.body.avatar_url, 300) : req.user.avatar_url,
      updated_at: nowIso(),
    };
    const updated = await db.update('users', { id: req.user.id }, patch);
    res.json({ user: sanitizeUser(updated), message: 'Profile updated successfully.' });
  })
);

// Change Password
router.post(
  '/change-password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    const user = await db.findOne('users', { id: req.user.id });
    const ok = await bcrypt.compare(String(currentPassword), user.password_hash);
    if (!ok) return res.status(400).json({ error: 'Current password is incorrect.' });
    const password_hash = await bcrypt.hash(String(newPassword), 10);
    await db.update('users', { id: req.user.id }, { password_hash, updated_at: nowIso() });
    res.json({ message: 'Password updated successfully.' });
  })
);

// Forgot Password
router.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    const email = cleanString(req.body.email, 120).toLowerCase();
    if (!isEmail(email)) return res.status(400).json({ error: 'Valid email is required.' });
    const user = await db.findOne('users', { email });
    if (!user) {
      return res.json({ message: 'If that email exists, a password reset token has been sent.' });
    }
    const resetToken = crypto.randomBytes(20).toString('hex');
    await db.insert('auth_tokens', {
      user_id: user.id,
      token_hash: hashToken(resetToken),
      type: 'password_reset',
      expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
      created_at: nowIso(),
    });
    const resetUrl = `${config.publicUrl}/login?reset=${resetToken}`;
    await sendEmailNotification({
      userId: user.id,
      to: user.email,
      subject: 'SHIVAM BAKERY — Password Reset Request',
      text: `Use this link within 1 hour to reset your password: ${resetUrl}`,
    });
    res.json({
      message: 'Password reset instructions sent to your email.',
      resetTokenPreview: resetToken,
    });
  })
);

// Reset Password
router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const token = cleanString(req.body.token, 120);
    const newPassword = String(req.body.newPassword || '');
    if (!token || newPassword.length < 6) {
      return res.status(400).json({ error: 'Valid reset token and password (6+ chars) are required.' });
    }
    const rec = await db.findOne('auth_tokens', { token_hash: hashToken(token), type: 'password_reset' });
    if (!rec || rec.used_at || new Date(rec.expires_at) < new Date()) {
      return res.status(400).json({ error: 'Reset token is invalid or expired.' });
    }
    const password_hash = await bcrypt.hash(newPassword, 10);
    await db.update('users', { id: rec.user_id }, { password_hash, updated_at: nowIso() });
    await db.update('auth_tokens', { id: rec.id }, { used_at: nowIso() });
    res.json({ message: 'Password reset successfully! You can now log in.' });
  })
);

// Verify Email
router.post(
  '/verify-email',
  asyncHandler(async (req, res) => {
    const token = cleanString(req.body.token, 120);
    if (!token) return res.status(400).json({ error: 'Verification token is required.' });
    const rec = await db.findOne('auth_tokens', { token_hash: hashToken(token), type: 'email_verify' });
    if (!rec || rec.used_at || new Date(rec.expires_at) < new Date()) {
      return res.status(400).json({ error: 'Verification link is invalid or expired.' });
    }
    await db.update('users', { id: rec.user_id }, { email_verified: true, updated_at: nowIso() });
    await db.update('auth_tokens', { id: rec.id }, { used_at: nowIso() });
    res.json({ message: 'Email verified successfully! Enjoy full access.' });
  })
);

// Address CRUD
router.get('/addresses', requireAuth, asyncHandler(async (req, res) => {
  const list = await db.list('addresses', { eq: { user_id: req.user.id }, order: { column: 'created_at', ascending: false } });
  res.json({ addresses: list });
}));

router.post('/addresses', requireAuth, asyncHandler(async (req, res) => {
  const line1 = cleanString(req.body.line1, 200);
  const pincode = cleanString(req.body.pincode, 12);
  if (!line1 || !pincode) return res.status(400).json({ error: 'Address line 1 and pincode are required.' });
  if (req.body.is_default) {
    await db.updateMany('addresses', { user_id: req.user.id }, { is_default: false });
  }
  const address = await db.insert('addresses', {
    user_id: req.user.id,
    label: cleanString(req.body.label || 'Home', 30),
    recipient_name: cleanString(req.body.recipient_name || req.user.full_name, 100),
    phone: cleanString(req.body.phone || req.user.phone, 20),
    line1,
    line2: cleanString(req.body.line2 || '', 200),
    landmark: cleanString(req.body.landmark || '', 120),
    city: cleanString(req.body.city || 'Hyderabad', 60),
    state: cleanString(req.body.state || 'Telangana', 60),
    pincode,
    lat: req.body.lat ? Number(req.body.lat) : config.bakery.lat + (Math.random() - 0.5) * 0.03,
    lng: req.body.lng ? Number(req.body.lng) : config.bakery.lng + (Math.random() - 0.5) * 0.03,
    is_default: Boolean(req.body.is_default),
    created_at: nowIso(),
  });
  res.status(201).json({ address });
}));

router.delete('/addresses/:id', requireAuth, asyncHandler(async (req, res) => {
  const addr = await db.findOne('addresses', { id: req.params.id, user_id: req.user.id });
  if (!addr) return res.status(404).json({ error: 'Address not found.' });
  await db.remove('addresses', { id: req.params.id });
  res.json({ message: 'Address removed.' });
}));

export default router;
