import { Request, Response, RequestHandler } from 'express';
import { parseHTML } from '../utils/parseHTML';

// import the url json file from '../utils/plater_versions.json'
import platerVersions from '../utils/plater_versions.json';
import axios from 'axios';

export const getFiles: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ error: 'ID parameter is required' });
      return;
    }
    const urlList = platerVersions[id as keyof typeof platerVersions];
    const fileLinks = [];

    for (const url of urlList) {
      const version = url.split('/')[5];
      const id = url.split('/')[7];
      const links = await parseHTML(url);
      const metaLink = links.find((link) => link.url.endsWith('.meta.json'));
      const link_response = await axios.get(metaLink?.url || '');
      const build_date = link_response.data.build_time;

      fileLinks.push({ version, id, links, build_date });
    }

    res.status(200).json({ data: fileLinks });
  } catch (error) {
    console.error('Error fetching data:', error);
    res.status(500).json({ error: 'Failed to fetch data' });
  }
};

export const getFileSize: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const { fileUrl } = req.body;

    const fileSize = await axios.head(
      fileUrl.replace('https://robokop.renci.org', 'https://stars.renci.org/var/plater'),
    );
    const contentLength = fileSize.headers['content-length'];

    res.status(200).json({ size: contentLength || 0 });
  } catch (error) {
    console.error('Error fetching file size:', error);
    res.status(500).json({ error: 'Failed to fetch file size' });
  }
};
