import { Request, Response, RequestHandler } from 'express';
import * as adminService from '../services/adminService';
import { isPromptType, PROMPT_TYPES } from '../constants/prompts';
import {
  getDefaultPromptTemplate,
  getDefaultPromptTemplates,
  upsertDefaultPromptTemplate,
} from '../services/defaultPromptTemplateService';

export const getUserList: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const { search, roleId, page, limit } = req.query;

    const filters = {
      search: typeof search === 'string' ? search : undefined,
      roleId: typeof roleId === 'string' ? parseInt(roleId, 10) : undefined,
      page: typeof page === 'string' ? parseInt(page, 10) : 1,
      limit: typeof limit === 'string' ? parseInt(limit, 10) : 20,
    };

    const result = await adminService.getAllUsers(filters);
    res.send(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to get user list' });
  }
};

export const editUserRole: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  const { userIds, newRoleId } = req.body;
  try {
    if (!Array.isArray(userIds) || userIds.length === 0) {
      res.status(400).json({ error: 'userIds must be a non-empty array' });
      return;
    }
    if (typeof newRoleId !== 'number') {
      res.status(400).json({ error: 'newRoleId must be a number' });
      return;
    }
    const result = await adminService.updateUsersRole(userIds, newRoleId);
    res.send(result);
  } catch (err) {
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : 'Failed to update user role' });
  }
};

export const deleteUsers: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  const { userIds } = req.body;
  try {
    if (!Array.isArray(userIds) || userIds.length === 0) {
      res.status(400).json({ error: 'userIds must be a non-empty array' });
      return;
    }
    const result = await adminService.softDeleteUsers(userIds);
    res.send(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete users' });
  }
};

export const getDefaultPrompts: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const promptType = typeof req.query.type === 'string' ? req.query.type : undefined;

    if (promptType) {
      if (!isPromptType(promptType)) {
        res.status(400).json({
          error: 'Invalid prompt type',
          availableTypes: Object.values(PROMPT_TYPES),
        });
        return;
      }

      const prompt = await getDefaultPromptTemplate(promptType);
      res.json({ type: promptType, prompt });
      return;
    }

    const prompts = await getDefaultPromptTemplates();
    res.json({ prompts: Object.entries(prompts).map(([type, prompt]) => ({ type, prompt })) });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to fetch default prompts',
    });
  }
};

export const updateDefaultPrompt: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const promptType = typeof req.params.type === 'string' ? req.params.type : undefined;
    const { promptTemplate } = req.body as { promptTemplate?: unknown };

    if (!promptType || !isPromptType(promptType)) {
      res.status(400).json({
        error: 'Invalid prompt type',
        availableTypes: Object.values(PROMPT_TYPES),
      });
      return;
    }

    if (typeof promptTemplate !== 'string') {
      res.status(400).json({ error: 'promptTemplate must be a string' });
      return;
    }

    const updated = await upsertDefaultPromptTemplate(promptType, promptTemplate);
    res.json({ type: updated.promptType, prompt: updated.promptTemplate });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to update default prompt',
    });
  }
};
