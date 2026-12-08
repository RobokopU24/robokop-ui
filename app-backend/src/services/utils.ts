import { AxiosError } from 'axios';

function isString(value: unknown): value is string {
  return typeof value === 'string' || value instanceof String;
}

interface ErrorOutput {
  message: string;
  status: 'error';
  debug?: unknown;
}

function parseJsonIfString(value: unknown): unknown {
  if (!isString(value)) {
    return value;
  }

  const text = value.trim();
  if (!text) {
    return value;
  }

  try {
    return JSON.parse(text);
  } catch {
    return value;
  }
}

function extractErrorMessage(data: unknown): string | undefined {
  if (isString(data)) {
    const text = data.trim();
    if (!text) {
      return undefined;
    }

    try {
      return extractErrorMessage(JSON.parse(text));
    } catch {
      return text;
    }
  }

  if (Array.isArray(data)) {
    const messages = data
      .map((item) => extractErrorMessage(item))
      .filter((message): message is string => Boolean(message));

    return messages.length > 0 ? messages.join('; ') : undefined;
  }

  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    const commonFields = ['message', 'detail', 'error', 'description', 'title', 'reason'];

    for (const field of commonFields) {
      const value = record[field];
      const message = extractErrorMessage(value);
      if (message) {
        return message;
      }
    }

    if ('errors' in record) {
      const message = extractErrorMessage(record.errors);
      if (message) {
        return message;
      }
    }

    if ('query_graph' in record && 'results' in record) {
      return 'Query graph could not be processed by the upstream service. Check node categories, predicates, and edge directions.';
    }

    return undefined;
  }

  return undefined;
}

export function handleAxiosError(error: AxiosError): ErrorOutput {
  const output: ErrorOutput = { message: '', status: 'error' };
  if (error.response) {
    const statusCode = error.response.status;
    const normalizedData = parseJsonIfString(error.response.data);
    const parsedMessage = extractErrorMessage(normalizedData);
    if (parsedMessage) {
      output.message = `Upstream request failed with status ${statusCode}: ${parsedMessage}`;
    } else if (statusCode === 422) {
      output.message =
        'Upstream request failed with status 422: Query graph validation failed. Please verify node categories, edge predicates, and required identifiers.';
    } else {
      output.message = `Upstream request failed with status ${statusCode}.`;
    }

    output.debug = normalizedData;
  } else if (error.request) {
    output.message = 'Upstream request failed: no response received.';
    output.debug = {
      details: error.message,
      hasRequest: true,
      hasResponse: false,
    };
  } else if (error.message) {
    output.message = `Upstream request failed: ${error.message}`;
    output.debug = {
      details: error.message,
      hasRequest: Boolean(error.request),
      hasResponse: Boolean(error.response),
    };
  } else {
    output.message = 'Unknown axios exception encountered.';
  }

  output.status = 'error';
  return output;
}
