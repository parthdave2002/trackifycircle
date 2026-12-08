// Admin tool: issue a recovery code for an existing account
exports.issueRecoveryCode = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new AuthError(404, 'User not found');
  const code = makeRecoveryCode();
  user.recoveryHash = hash(normalizeCode(code));
  user.nameKey = user.name.toLowerCase(); // make sure the name can be used to log in
  user.failedAttempts = 0;
  user.lockUntil = undefined;
  await user.save();
  return code;
};