const express = require('express');
require('dotenv').config();
require('./database/database');

const userRouter = require('./routes/userRouter');

const PORT = process.env.PORT || 5000;

const app = express();
app.use(express.json());

app.use('/api/auth', userRouter);
app.use('/api/users', userRouter);

app.get('/', (req, res) => {
  res.json({ message: 'API is running' });
});

app.listen(PORT, () => {
  console.log(`Server is running on PORT :${PORT}`);
});