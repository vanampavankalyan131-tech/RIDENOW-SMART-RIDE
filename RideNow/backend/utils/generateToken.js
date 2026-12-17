import jwt from 'jsonwebtoken';

const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'ridenow_super_secret_jwt_key_2026',
    { expiresIn: '30d' }
  );
};

export default generateToken;
