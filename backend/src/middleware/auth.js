export function demoAuth(req, _res, next) {
  req.user = {
    role: String(req.header('x-user-role') || 'admin').toLowerCase(),
    id: req.header('x-user-id') || null
  };
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({
        message: 'Forbidden',
        requiredRoles: roles,
        currentRole: req.user?.role
      });
    }
    next();
  };
}
