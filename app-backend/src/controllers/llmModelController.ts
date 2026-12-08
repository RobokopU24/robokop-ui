import { Request, Response, RequestHandler } from 'express';
import {
  getAllLlmModels,
  getActiveLlmModels,
  createLlmModel,
  updateLlmModel,
  softDeleteLlmModels,
} from '../services/llmModelService';

export const getActiveLlmModelsList: RequestHandler = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const models = await getActiveLlmModels();
    res.json(models);
  } catch (error) {
    console.error('Error fetching active LLM models:', error);
    res.status(500).json({ error: 'Failed to fetch active LLM models' });
  }
};

export const getLlmModelsList: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const models = await getAllLlmModels();
    res.json(models);
  } catch (error) {
    console.error('Error fetching LLM models:', error);
    res.status(500).json({ error: 'Failed to fetch LLM models' });
  }
};

export const createLlmModelHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { name, modelId, isDefault } = req.body;

    if (!name || typeof name !== 'string') {
      res.status(400).json({ error: 'name is required and must be a string' });
      return;
    }

    if (!modelId || typeof modelId !== 'string') {
      res.status(400).json({ error: 'modelId is required and must be a string' });
      return;
    }

    if (isDefault !== undefined && typeof isDefault !== 'boolean') {
      res.status(400).json({ error: 'isDefault must be a boolean' });
      return;
    }

    const newModel = await createLlmModel(name, modelId, isDefault ?? false);
    res.status(201).json(newModel);
  } catch (error) {
    console.error('Error creating LLM model:', error);
    res.status(500).json({ error: 'Failed to create LLM model' });
  }
};

export const updateLlmModelHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { name, modelId, isActive, isDefault } = req.body;

    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid model ID' });
      return;
    }

    if (name !== undefined && typeof name !== 'string') {
      res.status(400).json({ error: 'name must be a string' });
      return;
    }

    if (modelId !== undefined && typeof modelId !== 'string') {
      res.status(400).json({ error: 'modelId must be a string' });
      return;
    }

    if (isActive !== undefined && typeof isActive !== 'boolean') {
      res.status(400).json({ error: 'isActive must be a boolean' });
      return;
    }

    if (isDefault !== undefined && typeof isDefault !== 'boolean') {
      res.status(400).json({ error: 'isDefault must be a boolean' });
      return;
    }

    const updatedModel = await updateLlmModel(id, { name, modelId, isActive, isDefault });
    res.json(updatedModel);
  } catch (error) {
    console.error('Error updating LLM model:', error);
    res.status(500).json({ error: 'Failed to update LLM model' });
  }
};

export const deleteLlmModelsHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { modelIds } = req.body;

    if (!Array.isArray(modelIds) || modelIds.length === 0) {
      res.status(400).json({ error: 'modelIds must be a non-empty array' });
      return;
    }

    if (!modelIds.every((id) => typeof id === 'number')) {
      res.status(400).json({ error: 'modelIds must be an array of numbers' });
      return;
    }

    const result = await softDeleteLlmModels(modelIds);
    res.json({ message: `${result.count} model(s) deactivated successfully` });
  } catch (error) {
    console.error('Error deactivating LLM models:', error);
    res.status(500).json({ error: 'Failed to deactivate LLM models' });
  }
};
