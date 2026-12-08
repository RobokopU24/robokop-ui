import { Request, Response, RequestHandler } from 'express';
import * as service from '../services/releaseServices';

export const getReleases: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const listOfReleases = await service.getReleases();
    res.json(listOfReleases);
  } catch (error) {
    console.error('Error retrieving releases:', error);
    res.status(500).json({ error: 'Failed to retrieve releases' });
  }
};

export const createRelease: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, tag, content } = req.body;

    if (!title || !tag || !content) {
      res.status(400).json({ error: 'title, tag, and content are required' });
      return;
    }

    const release = await service.createRelease({ name: title, tagName: tag, body: content });
    res.status(201).json(release);
  } catch (error) {
    console.error('Error creating release:', error);
    res.status(500).json({ error: 'Failed to create release' });
  }
};

export const updateRelease: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid release id' });
      return;
    }

    const { title, tag, content } = req.body;
    const release = await service.updateRelease(id, { name: title, tagName: tag, body: content });
    res.json(release);
  } catch (error) {
    console.error('Error updating release:', error);
    res.status(500).json({ error: 'Failed to update release' });
  }
};

export const deleteRelease: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid release id' });
      return;
    }

    await service.deleteRelease(id);
    res.json({ message: 'Release deleted' });
  } catch (error) {
    console.error('Error deleting release:', error);
    res.status(500).json({ error: 'Failed to delete release' });
  }
};

export const webhookRelease: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const body = req.body;
    const rawPayload = body?.payload?.payload ?? body?.payload ?? body;
    const parsedPayload = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
    const action = parsedPayload?.action;
    const release = parsedPayload?.release ?? body?.release;

    if (!release) {
      res.status(400).json({ error: 'Missing release payload' });
      return;
    }

    if (action !== 'published') {
      res.status(202).json({ message: 'Release action ignored', action });
      return;
    }

    const normalizedRelease = {
      id: release.id,
      tagName: release.tag_name,
      nodeId: release.node_id,
      name: release.name,
      body: release.body,
      draft: release.draft ?? false,
      prerelease: release.prerelease ?? false,
      immutable: release.immutable,
      targetCommitish: release.target_commitish,
      htmlUrl: release.html_url,
      url: release.url,
      assetsUrl: release.assets_url,
      uploadUrl: release.upload_url,
      tarballUrl: release.tarball_url,
      zipballUrl: release.zipball_url,
      author: release.author ?? null,
      assets: release.assets ?? null,
      mentionsCount: release.mentions_count,
      createdAt: release.created_at ? new Date(release.created_at) : null,
      updatedAt: release.updated_at ? new Date(release.updated_at) : null,
      publishedAt: release.published_at ? new Date(release.published_at) : null,
    };

    await service.saveRelease(normalizedRelease);
    res.status(200).json({ message: 'Release data saved', action, id: normalizedRelease.id });
  } catch (error) {
    console.error('Error processing release webhook:', error);
    res.status(500).json({ error: 'Failed to process release webhook' });
  }
};
