const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  // 1) خد الهيدر
  const authHeader = req.headers.authorization;

  // 2) لو مفيش توكن
  if (!authHeader) {
    return res.status(401).json({
      message: "Access denied, no token provided"
    });
  }

  // 3) شكل الهيدر: Bearer TOKEN
  const token = authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      message: "Access denied, token missing"
    });
  }

  try {
    // 4) فك التوكن
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 5) خزّن بيانات اليوزر
    req.user = decoded;

    // 6) كمل على الراوت
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};
