const router = require('express').Router();
const {register, verifyEmail, login, forgotPassword, resetPassword, completeOnboarding, getMe, getUserProfile} = require('../controllers/usercontroller');
const { authenticate } = require('../middleware/authentication');

router.post('/register', register);
router.post('/verify-email', verifyEmail);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', authenticate, getMe);
router.patch('/onboarding', authenticate, completeOnboarding);
router.get('/profile', authenticate, getUserProfile);

module.exports = router;