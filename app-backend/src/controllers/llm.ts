import { Request, Response, RequestHandler } from 'express';
import { llmService } from '../services/llmServices';
import { byokTunnel } from './byokController';
import { extractArticleByIDs } from '../services/extractArticle';
import {
  isPromptType,
  PROMPT_TYPES,
  renderArticleSummaryPromptTemplate,
  renderKgNodesSummaryPromptTemplate,
  renderTableSummaryPromptTemplate,
} from '../constants/prompts';
import { getSavedPromptByIdAndUser } from '../services/savedPromptService';
import {
  getDefaultPromptTemplate,
  getDefaultPromptTemplates,
} from '../services/defaultPromptTemplateService';

interface StreamSummaryRequestBody {
  urls: string[];
  ids?: string[];
  promptTemplate?: string;
  savedPromptId?: string;
  modelId?: string;
}

interface StreamKgNodesSummaryRequestBody {
  minimalJson: unknown;
  promptTemplate?: string;
  savedPromptId?: string;
  modelId?: string;
}

interface StreamTableSummaryRequestBody {
  tableData: string;
  queryGraph: string;
  truncated: boolean;
  promptTemplate?: string;
  savedPromptId?: string;
  modelId?: string;
}

export const getPromptTemplates: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const promptType = typeof req.query.type === 'string' ? req.query.type : undefined;
    const promptTemplates = await getDefaultPromptTemplates();

    if (promptType) {
      if (!isPromptType(promptType)) {
        res.status(400).json({
          error: 'Invalid prompt type',
          availableTypes: Object.values(PROMPT_TYPES),
        });
        return;
      }

      res.json({ type: promptType, prompt: promptTemplates[promptType] });
      return;
    }

    res.json({
      prompts: Object.entries(promptTemplates).map(([type, prompt]) => ({ type, prompt })),
    });
  } catch (err) {
    console.error('Error in getPromptTemplates:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to fetch prompt templates',
    });
  }
};

export const streamSummaries: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { urls, ids, promptTemplate, savedPromptId, modelId } =
      req.body as StreamSummaryRequestBody;
    if (!Array.isArray(urls)) {
      res.status(400).json({ error: 'Invalid request body: urls must be an array' });
      return;
    }

    if (modelId !== undefined && typeof modelId !== 'string') {
      res.status(400).json({ error: 'Invalid request body: modelId must be a string' });
      return;
    }

    if (savedPromptId !== undefined && typeof savedPromptId !== 'string') {
      res.status(400).json({ error: 'Invalid request body: savedPromptId must be a string' });
      return;
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    const abstractsWithLinkByIDs = await extractArticleByIDs(ids!);
    if (!abstractsWithLinkByIDs) {
      res.write(`**Error:** Could not extract articles from provided URLs\n\n`);
      res.end();
      return;
    }

    let savedPromptTemplate: string | undefined;
    if (!promptTemplate && savedPromptId) {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized: savedPromptId requires authenticated user' });
        return;
      }

      const savedPrompt = await getSavedPromptByIdAndUser(savedPromptId, userId);
      if (!savedPrompt) {
        res.status(404).json({ error: 'Saved prompt not found' });
        return;
      }

      if (savedPrompt.promptType !== PROMPT_TYPES.ARTICLE_SUMMARY) {
        res.status(400).json({ error: 'Saved prompt type does not match article summary' });
        return;
      }

      savedPromptTemplate = savedPrompt.promptTemplate;
    }

    const prompt =
      typeof promptTemplate === 'string'
        ? renderArticleSummaryPromptTemplate(promptTemplate, abstractsWithLinkByIDs)
        : savedPromptTemplate
          ? renderArticleSummaryPromptTemplate(savedPromptTemplate, abstractsWithLinkByIDs)
          : renderArticleSummaryPromptTemplate(
              await getDefaultPromptTemplate(PROMPT_TYPES.ARTICLE_SUMMARY),
              abstractsWithLinkByIDs,
            );

    if (req.byokWs) {
      await byokTunnel(prompt, req, res, modelId);
    } else {
      await llmService(prompt, res, modelId);
    }
  } catch (err) {
    console.error('Error in streamSummaries:', err);
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : 'Failed to stream summaries' });
  }
};

// export const streamGraphSummary: RequestHandler = async (
//   req: Request,
//   res: Response
// ): Promise<void> => {
//   try {
//     const minimalJsonArray = req.body.graphs;

//     if (!Array.isArray(minimalJsonArray)) {
//       res.status(400).json({ error: 'Invalid request body: graphs must be an array' });
//       return;
//     }

//     console.log('Received graphs for summary:', minimalJsonArray.length, 'graphs');
//     const summaryPromises = minimalJsonArray.map((graph) => summarizeKGNodesSummaryString(graph));
//     const summaries = await Promise.all(summaryPromises);
//     const summaryBlocks = summaries
//       .map((s) => `=== SUMMARY ===\n${s}\n=== END SUMMARY ===`)
//       .join('\n\n');

//     res.setHeader('Content-Type', 'text/plain; charset=utf-8');
//     res.setHeader('Transfer-Encoding', 'chunked');

//     await summarizeCombinedSummaries(summaryBlocks, res);
//   } catch (err) {
//     console.error('Error in streamGraphSummary:', err);
//     res
//       .status(500)
//       .json({ error: err instanceof Error ? err.message : 'Failed to stream graph summary' });
//   }
// };

export const streamKGNodesSummary: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const { minimalJson, promptTemplate, savedPromptId, modelId } =
    req.body as StreamKgNodesSummaryRequestBody;

  try {
    if (modelId !== undefined && typeof modelId !== 'string') {
      res.status(400).json({ error: 'Invalid request body: modelId must be a string' });
      return;
    }

    if (savedPromptId !== undefined && typeof savedPromptId !== 'string') {
      res.status(400).json({ error: 'Invalid request body: savedPromptId must be a string' });
      return;
    }

    let savedPromptTemplate: string | undefined;
    if (!promptTemplate && savedPromptId) {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized: savedPromptId requires authenticated user' });
        return;
      }

      const savedPrompt = await getSavedPromptByIdAndUser(savedPromptId, userId);
      if (!savedPrompt) {
        res.status(404).json({ error: 'Saved prompt not found' });
        return;
      }

      if (savedPrompt.promptType !== PROMPT_TYPES.KG_NODES_SUMMARY) {
        res.status(400).json({ error: 'Saved prompt type does not match KG nodes summary' });
        return;
      }

      savedPromptTemplate = savedPrompt.promptTemplate;
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    const prompt =
      typeof promptTemplate === 'string'
        ? renderKgNodesSummaryPromptTemplate(promptTemplate, minimalJson)
        : savedPromptTemplate
          ? renderKgNodesSummaryPromptTemplate(savedPromptTemplate, minimalJson)
          : renderKgNodesSummaryPromptTemplate(
              await getDefaultPromptTemplate(PROMPT_TYPES.KG_NODES_SUMMARY),
              minimalJson,
            );
    console.log(prompt);
    if (req.byokWs) {
      await byokTunnel(prompt, req, res, modelId);
    } else {
      await llmService(prompt, res, modelId);
    }
  } catch (err) {
    console.error('Error in streamKGNodesSummary:', err);
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : 'Failed to stream KG nodes summary' });
  }
};

export const streamTableSummary: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { tableData, queryGraph, truncated, promptTemplate, savedPromptId, modelId } =
      req.body as StreamTableSummaryRequestBody;
    console.log(req.user);

    if (!tableData) {
      res.status(400).json({ error: 'Invalid request body: tableData is required' });
      return;
    }

    if (modelId !== undefined && typeof modelId !== 'string') {
      res.status(400).json({ error: 'Invalid request body: modelId must be a string' });
      return;
    }

    if (savedPromptId !== undefined && typeof savedPromptId !== 'string') {
      res.status(400).json({ error: 'Invalid request body: savedPromptId must be a string' });
      return;
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    let savedPromptTemplate: string | undefined;
    if (!promptTemplate && savedPromptId) {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized: savedPromptId requires authenticated user' });
        return;
      }

      const savedPrompt = await getSavedPromptByIdAndUser(savedPromptId, userId);
      if (!savedPrompt) {
        res.status(404).json({ error: 'Saved prompt not found' });
        return;
      }

      if (savedPrompt.promptType !== PROMPT_TYPES.TABLE_SUMMARY) {
        res.status(400).json({ error: 'Saved prompt type does not match table summary' });
        return;
      }

      savedPromptTemplate = savedPrompt.promptTemplate;
    }

    const prompt =
      typeof promptTemplate === 'string'
        ? renderTableSummaryPromptTemplate(promptTemplate, tableData, queryGraph, truncated)
        : savedPromptTemplate
          ? renderTableSummaryPromptTemplate(savedPromptTemplate, tableData, queryGraph, truncated)
          : renderTableSummaryPromptTemplate(
              await getDefaultPromptTemplate(PROMPT_TYPES.TABLE_SUMMARY),
              tableData,
              queryGraph,
              truncated,
            );
    if (req.byokWs) {
      await byokTunnel(prompt, req, res, modelId);
    } else {
      await llmService(prompt, res, modelId);
    }
  } catch (err) {
    console.error('Error in streamTableSummary:', err);
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : 'Failed to stream table summary' });
  }
};
