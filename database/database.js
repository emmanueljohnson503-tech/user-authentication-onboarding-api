// const mongoose = require('mongoose');
// require('dotenv').config();

// const connectDB = async () => {
//   try {
//     await mongoose.connect(process.env.MONGODB_URI);
//     console.log('MongoDB Connected Successfully');
//   } catch (error) {
//     console.error('MongoDB Connection Failed:', error.message);
//     process.exit(1);
//   }
// };

// module.exports = connectDB;

const mongoose = require('mongoose');
require('dotenv').config();

const URI = process.env.MONGODB_URI;

mongoose.connect(URI)
  .then(() => {
    console.log('connection to database successful');
  })
  .catch((error) => {
    console.log('connection to database Failed: ', error.message);
  });