import OpenAI from 'openai';
import { Response } from 'express';
import { AZURE_LLM_ENDPOINT, AZURE_LLM_API_KEY, AZURE_LLM_DEPLOYMENT } from '../config';
import { getDefaultLlmModel } from './llmModelService';

// Strip API-specific path suffixes the admin may have copied from the portal
// (e.g. .../openai/v1/responses -> .../openai/v1)
const baseURL = AZURE_LLM_ENDPOINT.replace(/\/$/, '').replace(
  /\/(responses|chat\/completions|completions)\/?$/,
  '',
);

const client = new OpenAI({
  baseURL,
  // Azure AI Foundry uses the api-key header; apiKey satisfies the SDK's requirement
  apiKey: 'unused',
  defaultHeaders: { 'api-key': AZURE_LLM_API_KEY },
});

export async function llmService(prompt: string, res: Response, modelId?: string): Promise<void> {
  let model = modelId;
  if (!model) {
    const defaultModel = await getDefaultLlmModel();
    model = defaultModel?.modelId ?? AZURE_LLM_DEPLOYMENT;
  }
  console.log('model', model);

  const stream = await client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    stream: true,
  });

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) {
      res.write(text);
    }
  }
  res.end();
}

export async function llmCompleteJson(prompt: string, modelId?: string): Promise<string> {
  let model = modelId;
  if (!model) {
    const defaultModel = await getDefaultLlmModel();
    model = defaultModel?.modelId ?? AZURE_LLM_DEPLOYMENT;
  }

  const messages = [
    {
      role: 'system' as const,
      content: 'You are a ROBOKOP query compiler. Reply with a single JSON object. No markdown.',
    },
    { role: 'user' as const, content: prompt },
  ];

  try {
    const completion = await client.chat.completions.create({
      model,
      messages,
      stream: false,
      temperature: 0,
      response_format: { type: 'json_object' },
    });
    return completion.choices[0]?.message?.content ?? '';
  } catch (error) {
    console.warn('[llmCompleteJson] json_object failed, retrying without response_format', error);
    const completion = await client.chat.completions.create({
      model,
      messages,
      stream: false,
      temperature: 0,
    });
    return completion.choices[0]?.message?.content ?? '';
  }
}
