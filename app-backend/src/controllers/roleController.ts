import { Request, Response, RequestHandler } from 'express';
import { getAllRoles, softDeleteRoles, createRole, updateRole } from '../services/roleService';

export const getRolesList: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const roles = await getAllRoles();
    res.json(roles);
  } catch (error) {
    console.error('Error fetching roles:', error);
    res.status(500).json({ error: 'Failed to fetch roles' });
  }
};

export const deleteRolesHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { roleIds } = req.body;

    if (!Array.isArray(roleIds) || roleIds.length === 0) {
      res.status(400).json({ error: 'roleIds must be a non-empty array' });
      return;
    }

    if (!roleIds.every((id) => typeof id === 'number')) {
      res.status(400).json({ error: 'roleIds must be an array of numbers' });
      return;
    }

    const result = await softDeleteRoles(roleIds);
    res.json({ message: `${result.count} role(s) deleted successfully` });
  } catch (error) {
    console.error('Error deleting roles:', error);
    res.status(500).json({ error: 'Failed to delete roles' });
  }
};

export const createRoleHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { roleName, description, featureIds } = req.body;

    if (!roleName || typeof roleName !== 'string') {
      res.status(400).json({ error: 'roleName is required and must be a string' });
      return;
    }

    if (!description || typeof description !== 'string') {
      res.status(400).json({ error: 'description is required and must be a string' });
      return;
    }

    if (!Array.isArray(featureIds) || !featureIds.every((id) => typeof id === 'number')) {
      res.status(400).json({ error: 'featureIds must be an array of numbers' });
      return;
    }

    const newRole = await createRole(roleName, description, featureIds);
    res.status(201).json(newRole);
  } catch (error) {
    console.error('Error creating role:', error);
    res.status(500).json({ error: 'Failed to create role' });
  }
};

export const updateRoleHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const roleId = parseInt(String(req.params.id), 10);
    const { roleName, description, featureIds } = req.body;

    if (isNaN(roleId)) {
      res.status(400).json({ error: 'Invalid role ID' });
      return;
    }

    if (roleName !== undefined && typeof roleName !== 'string') {
      res.status(400).json({ error: 'roleName must be a string' });
      return;
    }

    if (description !== undefined && typeof description !== 'string') {
      res.status(400).json({ error: 'description must be a string' });
      return;
    }

    if (
      featureIds !== undefined &&
      (!Array.isArray(featureIds) || !featureIds.every((id) => typeof id === 'number'))
    ) {
      res.status(400).json({ error: 'featureIds must be an array of numbers' });
      return;
    }

    const updatedRole = await updateRole(roleId, { roleName, description, featureIds });
    res.json(updatedRole);
  } catch (error) {
    console.error('Error updating role:', error);
    res.status(500).json({ error: 'Failed to update role' });
  }
};
