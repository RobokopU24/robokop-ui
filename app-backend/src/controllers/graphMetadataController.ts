import { Request, Response, RequestHandler } from 'express';
import path from 'path';
import fs from 'fs/promises';

export const getGraphMetadata: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const graphName = req.params.graphName as string;

    if (!graphName || /[/\\.]/.test(graphName)) {
      res.status(400).json({ error: 'Invalid graph name' });
      return;
    }

    const filePath = path.join(process.env.GRAPH_METADATA_DIR!, graphName, 'graph-metadata.json');

    const data = await fs.readFile(filePath, 'utf-8');
    res.status(200).json(JSON.parse(data));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      res.status(404).json({ error: 'Graph metadata not found' });
      return;
    }
    console.error('Error fetching graph metadata:', error);
    res.status(500).json({ error: 'Failed to fetch graph metadata' });
  }
};
