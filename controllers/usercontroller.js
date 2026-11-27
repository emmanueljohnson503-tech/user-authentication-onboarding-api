const userModel = require('../Models/user');
const bcrypt = require('bcrypt');
const sendEmail = require('../utils/email');
const otp_generator = require('otp-generator');
const jwt = require('jsonwebtoken');
const {registerSchema,loginSchema,verifyEmailSchema,forgotPasswordSchema,resetPasswordSchema,
onboardingSchema} = require('../middleware/authValidation');

exports.register = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (user) {
      return res.status(400).json({
        message: 'User already exists with this email'
      });
    }

    const { error } = registerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        message: error.message
      });
    }

    const saltedRounds = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, saltedRounds);

    const otp = otp_generator.generate(6, { lowerCaseAlphabets: false, upperCaseAlphabets: false, specialChars: false });

    const newUser = await userModel.create({
      firstName,
      lastName,
      email: email.toLowerCase(),
      password: hashedPassword,
      emailVerificationCode: otp,
      emailVerificationExpires: Date.now() + 10 * 60 * 1000
    });

    const emailContent = {
      name: newUser.firstName,
      email: newUser.email,
      subject: 'Verify Your Email',
      htmlContent: `<p>Hello ${newUser.firstName},</p><p>Your verification code is: <strong>${otp}</strong></p><p>This code expires in 10 minutes.</p>`
    };

    await sendEmail(emailContent);

    res.status(201).json({
      message: 'User registered successfully. Check your email for verification code.',
      data: {
        id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        isEmailVerified: newUser.isEmailVerified
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const { error } = verifyEmailSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        message: error.message
      });
    }

    const { email, code } = req.body;

    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({
        message: 'User not found'
      });
    }

    if (user.isEmailVerified) {
      return res.status(200).json({
        message: 'Email already verified'
      });
    }

    if (user.emailVerificationCode !== code || user.emailVerificationExpires < Date.now()) {
      return res.status(400).json({
        message: 'Invalid or expired verification code'
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationCode = undefined;
    user.emailVerificationExpires = undefined;
    
    await user.save();

    res.status(200).json({
      message: 'Email verified successfully'
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { error } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        message: error.details[0].message
      });
    }

    const { email, password } = req.body;

    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({
        message: 'Invalid email or password'
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({
        message: 'Invalid email or password'
      });
    }

    if (user.isEmailVerified === false) {
      return res.status(400).json({
        message: 'Please verify your email before logging in'
      });
    }

    const token = jwt.sign({
      id: user._id,
      email: user.email
    }, process.env.JWT_SECRET, { expiresIn: '30d' });

    res.status(200).json({
      message: 'Login successful',
      token: token,
      data: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
        isOnboardingComplete: user.isOnboardingComplete
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { error } = forgotPasswordSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        message: error.details[0].message
      });
    }

    const { email } = req.body;
    const user = await userModel.findOne({ email: email.toLowerCase() });

    if (user) {
      const otp = otp_generator.generate(6, { lowerCaseAlphabets: false, upperCaseAlphabets: false, specialChars: false });

      user.passwordResetCode = otp;
      user.passwordResetExpires = Date.now() + 10 * 60 * 1000;
      await user.save();

      const emailContent = {
        name: user.firstName,
        email: user.email,
        subject: 'Password Reset Code',
        htmlContent: `<p>Hello ${user.firstName},</p><p>Your password reset code is: <strong>${otp}</strong></p><p>This code expires in 10 minutes.</p>`
      };

      await sendEmail(emailContent);
    }

    res.status(200).json({
      message: 'If an account with that email exists, a password reset code has been sent.'
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { error } = resetPasswordSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        message: error.details[0].message
      });
    }

    const { code, password } = req.body;

    const user = await userModel.findOne({
      passwordResetCode: code,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired reset code'
      });
    }

    const saltedRounds = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, saltedRounds);

    user.password = hashedPassword;
    user.passwordResetCode = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    res.status(200).json({
      message: 'Password reset successfully'
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.completeOnboarding = async (req, res) => {
  try {
    const { error } = onboardingSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        message: error.details[0].message
      });
    }

    const { phoneNumber, gender, dateOfBirth, profilePicture } = req.body;

    const user = await userModel.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    user.phoneNumber = phoneNumber;
    user.gender = gender;
    user.dateOfBirth = dateOfBirth;
    if (profilePicture) user.profilePicture = profilePicture;
    user.isOnboardingComplete = true;

    await user.save();

    res.status(200).json({
      message: 'Onboarding completed successfully',
      data: user
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id).select('-password -emailVerificationCode -emailVerificationExpires -passwordResetCode -passwordResetExpires');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.status(200).json({
      message: 'User fetched successfully',
      data: user
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.getUserProfile = async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id).select('-password -emailVerificationCode -emailVerificationExpires -passwordResetCode -passwordResetExpires');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.status(200).json({
      message: 'Profile fetched successfully',
      data: user
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};