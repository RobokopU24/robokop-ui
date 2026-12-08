import { Request, Response, RequestHandler } from 'express';
import { isPromptType, PROMPT_TYPES } from '../constants/prompts';
import {
  createSavedPrompt,
  deleteSavedPrompt,
  getSavedPromptByIdAndUser,
  getSavedPrompts,
  updateSavedPrompt,
} from '../services/savedPromptService';

function getRequestUserId(req: Request): string | undefined {
  return req.user?.id;
}

export const listSavedPromptsHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const userId = getRequestUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const promptTypeQuery = typeof req.query.type === 'string' ? req.query.type : undefined;
    if (promptTypeQuery && !isPromptType(promptTypeQuery)) {
      res.status(400).json({
        error: 'Invalid prompt type',
        availableTypes: Object.values(PROMPT_TYPES),
      });
      return;
    }

    const promptType =
      promptTypeQuery && isPromptType(promptTypeQuery) ? promptTypeQuery : undefined;

    const prompts = await getSavedPrompts(userId, promptType);
    res.json(prompts);
  } catch (error) {
    console.error('Error listing saved prompts:', error);
    res.status(500).json({ error: 'Failed to fetch saved prompts' });
  }
};

export const createSavedPromptHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const userId = getRequestUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { name, promptType, promptTemplate } = req.body;

    if (!name || typeof name !== 'string') {
      res.status(400).json({ error: 'name is required and must be a string' });
      return;
    }

    if (!isPromptType(promptType)) {
      res.status(400).json({
        error: 'promptType must be one of the supported prompt types',
        availableTypes: Object.values(PROMPT_TYPES),
      });
      return;
    }

    if (!promptTemplate || typeof promptTemplate !== 'string') {
      res.status(400).json({ error: 'promptTemplate is required and must be a string' });
      return;
    }

    const prompt = await createSavedPrompt(userId, name.trim(), promptType, promptTemplate);
    res.status(201).json(prompt);
  } catch (error) {
    console.error('Error creating saved prompt:', error);
    res.status(500).json({ error: 'Failed to create saved prompt' });
  }
};

export const updateSavedPromptHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const userId = getRequestUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const id = String(req.params.id);
    const { name, promptTemplate } = req.body;

    if (name !== undefined && typeof name !== 'string') {
      res.status(400).json({ error: 'name must be a string' });
      return;
    }

    if (promptTemplate !== undefined && typeof promptTemplate !== 'string') {
      res.status(400).json({ error: 'promptTemplate must be a string' });
      return;
    }

    if (name === undefined && promptTemplate === undefined) {
      res.status(400).json({ error: 'At least one of name or promptTemplate is required' });
      return;
    }

    const result = await updateSavedPrompt(id, userId, {
      ...(name !== undefined ? { name: name.trim() } : {}),
      ...(promptTemplate !== undefined ? { promptTemplate } : {}),
    });

    if (result.count === 0) {
      res.status(404).json({ error: 'Saved prompt not found' });
      return;
    }

    const updatedPrompt = await getSavedPromptByIdAndUser(id, userId);
    res.json(updatedPrompt);
  } catch (error) {
    console.error('Error updating saved prompt:', error);
    res.status(500).json({ error: 'Failed to update saved prompt' });
  }
};

export const deleteSavedPromptHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const userId = getRequestUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const id = String(req.params.id);
    const result = await deleteSavedPrompt(id, userId);

    if (result.count === 0) {
      res.status(404).json({ error: 'Saved prompt not found' });
      return;
    }

    res.json({ message: 'Saved prompt deleted successfully' });
  } catch (error) {
    console.error('Error deleting saved prompt:', error);
    res.status(500).json({ error: 'Failed to delete saved prompt' });
  }
};
