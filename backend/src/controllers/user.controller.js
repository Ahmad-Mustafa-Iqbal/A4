import * as userService from '../services/user.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await userService.listUsers();
  res.status(200).json({ success: true, data: users });
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  res.status(200).json({ success: true, data: user });
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body);
  res.status(201).json({ success: true, data: user });
});

export const updateUser = asyncHandler(async (req, res) => {
  if (
    req.params.id === req.user.userId &&
    req.body.role !== undefined &&
    req.body.role !== req.user.role
  ) {
    throw new AppError(400, 'CANNOT_CHANGE_OWN_ROLE', 'Admins cannot change their own role');
  }
  const user = await userService.updateUser(req.params.id, req.body);
  res.status(200).json({ success: true, data: user });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.userId) {
    throw new AppError(400, 'CANNOT_CHANGE_OWN_ROLE', 'Admins cannot change their own role');
  }
  const user = await userService.updateUserRole(req.params.id, req.body.role);
  res.status(200).json({ success: true, data: user });
});

export const deleteUser = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.params.id);
  res.status(200).json({ success: true, message: 'User deleted' });
});
