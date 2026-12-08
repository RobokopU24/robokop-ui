import { Request, Response, RequestHandler } from 'express';
import {
  getAllFeatures,
  updateFeatureRoles,
  createFeature,
  softDeleteFeatures,
} from '../services/featureService';

export const getFeaturesList: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const features = await getAllFeatures();
    res.json(features);
  } catch (error) {
    console.error('Error fetching features:', error);
    res.status(500).json({ error: 'Failed to fetch features' });
  }
};

export const updateFeatureRolesHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const featureId = parseInt(String(req.params.id), 10);
    const { roleIds } = req.body;

    if (isNaN(featureId)) {
      res.status(400).json({ error: 'Invalid feature ID' });
      return;
    }

    if (!Array.isArray(roleIds) || !roleIds.every((id) => typeof id === 'number')) {
      res.status(400).json({ error: 'roleIds must be an array of numbers' });
      return;
    }

    const updatedFeature = await updateFeatureRoles(featureId, roleIds);
    res.json(updatedFeature);
  } catch (error) {
    console.error('Error updating feature roles:', error);
    res.status(500).json({ error: 'Failed to update feature roles' });
  }
};

export const createFeatureHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { featureId, featureName, description, roleIds } = req.body;

    if (!featureId || typeof featureId !== 'string') {
      res.status(400).json({ error: 'featureId is required and must be a string' });
      return;
    }

    if (!featureName || typeof featureName !== 'string') {
      res.status(400).json({ error: 'featureName is required and must be a string' });
      return;
    }

    if (!description || typeof description !== 'string') {
      res.status(400).json({ error: 'description is required and must be a string' });
      return;
    }

    if (!Array.isArray(roleIds) || !roleIds.every((id) => typeof id === 'number')) {
      res.status(400).json({ error: 'roleIds must be an array of numbers' });
      return;
    }

    const newFeature = await createFeature(featureId, featureName, description, roleIds);
    res.status(201).json(newFeature);
  } catch (error) {
    console.error('Error creating feature:', error);
    res.status(500).json({ error: 'Failed to create feature' });
  }
};

export const deleteFeaturesHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { featureIds } = req.body;

    if (!Array.isArray(featureIds) || featureIds.length === 0) {
      res.status(400).json({ error: 'featureIds must be a non-empty array' });
      return;
    }

    if (!featureIds.every((id) => typeof id === 'number')) {
      res.status(400).json({ error: 'featureIds must be an array of numbers' });
      return;
    }

    const result = await softDeleteFeatures(featureIds);
    res.json({ message: `${result.count} feature(s) deleted successfully` });
  } catch (error) {
    console.error('Error deleting features:', error);
    res.status(500).json({ error: 'Failed to delete features' });
  }
};
