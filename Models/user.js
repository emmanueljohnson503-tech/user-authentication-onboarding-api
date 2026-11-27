const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: true
  },
  lastName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationCode: {
    type: String
  },
  emailVerificationExpires: {
    type: Date
  },
  passwordResetCode: {
    type: String
  },
  passwordResetExpires: {
    type: Date
  },
  phoneNumber: {
    type: String
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer_not_to_say']
  },
  dateOfBirth: {
    type: Date
  },
  profilePicture: {
    type: String
  },
  isOnboardingComplete: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

const userModel = mongoose.model('users', userSchema);

module.exports = userModel;