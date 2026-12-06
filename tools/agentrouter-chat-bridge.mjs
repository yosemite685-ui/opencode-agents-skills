import http from 'node:http';

const UPSTREAM_BASE = 'http://127.0.0.1:18888/v1';
const PORT = 18889;

function toResponsesInput(messages = []) {
  const instructions = [];
  const input = [];

  for (const msg of messages) {
    if (!msg || typeof msg !== 'object') continue;
    const role = msg.role;

    if (role === 'system' || role === 'developer') {
      const text = extractText(msg.content);
      if (text) instructions.push(text);
      continue;
    }

    if (role === 'tool') {
      input.push({
        type: 'function_call_output',
        call_id: msg.tool_call_id || msg.id || `call_${Date.now()}`,
        output: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content ?? ''),
      });
      continue;
    }

    if (role === 'assistant') {
      const text = extractText(msg.content);
      if (text) {
        input.push({ role: 'assistant', content: text });
      }
      if (Array.isArray(msg.tool_calls)) {
        for (const tc of msg.tool_calls) {
          input.push({
            type: 'function_call',
            call_id: tc.id || `call_${Date.now()}`,
            name: tc.function?.name || '',
            arguments:
              typeof tc.function?.arguments === 'string'
                ? tc.function.arguments
                : JSON.stringify(tc.function?.arguments ?? {}),
          });
        }
      }
      continue;
    }

    // user or other
    if (Array.isArray(msg.content)) {
      const parts = [];
      for (const part of msg.content) {
        if (part?.type === 'text') {
          parts.push({ type: 'input_text', text: part.text || '' });
        } else if (part?.type === 'image_url' && part.image_url?.url) {
          parts.push({ type: 'input_image', image_url: part.image_url.url });
        }
      }
      input.push({ role: 'user', content: parts.length ? parts : extractText(msg.content) });
    } else {
      input.push({ role: 'user', content: String(msg.content ?? '') });
    }
  }

  return {
    instructions: instructions.length ? instructions.join('\n\n') : undefined,
    input,
  };
}

function extractText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((p) => (typeof p === 'string' ? p : p?.text || ''))
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

function toResponsesTools(tools) {
  if (!Array.isArray(tools) || !tools.length) return undefined;
  return tools
    .filter((t) => t?.type === 'function' && t.function)
    .map((t) => ({
      type: 'function',
      name: t.function.name,
      description: t.function.description || '',
      parameters: t.function.parameters || { type: 'object', properties: {} },
    }));
}

function fromResponsesJson(resp, model) {
  let content = '';
  const toolCalls = [];

  for (const item of resp.output || []) {
    if (item.type === 'message' && Array.isArray(item.content)) {
      for (const c of item.content) {
        if (c.type === 'output_text' && c.text) content += c.text;
      }
    } else if (item.type === 'function_call') {
      toolCalls.push({
        id: item.call_id || item.id || `call_${toolCalls.length}`,
        type: 'function',
        function: {
          name: item.name || '',
          arguments: item.arguments || '{}',
        },
      });
    }
  }

  const finishReason = toolCalls.length > 0 ? 'tool_calls' : 'stop';
  return {
    id: resp.id || `chatcmpl_${Date.now()}`,
    object: 'chat.completion',
    created: resp.created_at || Math.floor(Date.now() / 1000),
    model: resp.model || model,
    choices: [
      {
        index: 0,
        message: {
          role: 'assistant',
          content: content || null,
          ...(toolCalls.length ? { tool_calls: toolCalls } : {}),
        },
        finish_reason: finishReason,
      },
    ],
    usage: resp.usage
      ? {
          prompt_tokens: resp.usage.input_tokens || 0,
          completion_tokens: resp.usage.output_tokens || 0,
          total_tokens: resp.usage.total_tokens || 0,
        }
      : undefined,
  };
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(data));
}

async function handleModels(req, res) {
  try {
    const upstream = await fetch(`${UPSTREAM_BASE}/models`, {
      headers: req.headers.authorization ? { Authorization: req.headers.authorization } : {},
    });
    const data = await upstream.json();
    if (Array.isArray(data.data)) {
      data.data = data.data.map((m) => ({
        ...m,
        context_length: m.context_length || 200000,
      }));
    }
    sendJson(res, upstream.status, data);
  } catch (err) {
    sendJson(res, 502, { error: { message: err.message } });
  }
}

async function handleChatCompletions(req, res, bodyBuffer) {
  let body;
  try {
    body = JSON.parse(bodyBuffer.toString('utf8'));
  } catch {
    return sendJson(res, 400, { error: { message: 'Invalid JSON body' } });
  }

  const model = body.model || 'gpt-6.2-sol';
  const stream = Boolean(body.stream);
  const { instructions, input } = toResponsesInput(body.messages);
  const tools = toResponsesTools(body.tools);

  const payload = {
    model,
    input,
    stream,
    ...(instructions ? { instructions } : {}),
    ...(tools ? { tools } : {}),
    ...(body.tool_choice !== undefined ? { tool_choice: body.tool_choice } : {}),
    ...(body.max_tokens ? { max_output_tokens: body.max_tokens } : {}),
    ...(body.max_completion_tokens ? { max_output_tokens: body.max_completion_tokens } : {}),
    ...(body.temperature !== undefined ? { temperature: body.temperature } : {}),
  };

  let upstream;
  try {
    upstream = await fetch(`${UPSTREAM_BASE}/responses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(req.headers.authorization ? { Authorization: req.headers.authorization } : {}),
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    return sendJson(res, 502, { error: { message: `Upstream error: ${err.message}` } });
  }

  if (!upstream.ok) {
    const errText = await upstream.text();
    res.writeHead(upstream.status, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(errText);
    return;
  }

  if (!stream) {
    const respJson = await upstream.json();
    return sendJson(res, 200, fromResponsesJson(respJson, model));
  }

  // Stream SSE translation
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });

  const chatId = `chatcmpl_${Date.now()}`;
  const created = Math.floor(Date.now() / 1000);
  const writeChunk = (delta, finish_reason = null, usage = undefined) => {
    const chunk = {
      id: chatId,
      object: 'chat.completion.chunk',
      created,
      model,
      choices: [{ index: 0, delta, finish_reason }],
      ...(usage ? { usage } : {}),
    };
    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
  };

  writeChunk({ role: 'assistant' });

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const toolCallIndices = new Map();
  let nextToolIndex = 0;
  let sawToolCall = false;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let sep;
      while ((sep = buffer.indexOf('\n\n')) !== -1) {
        const rawEvent = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);

        const dataLines = rawEvent
          .split('\n')
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trim());
        if (!dataLines.length) continue;

        const dataStr = dataLines.join('\n');
        if (dataStr === '[DONE]') continue;

        let evt;
        try {
          evt = JSON.parse(dataStr);
        } catch {
          continue;
        }

        if (evt.type === 'response.output_text.delta' && typeof evt.delta === 'string') {
          writeChunk({ content: evt.delta });
        } else if (
          evt.type === 'response.output_item.added' &&
          evt.item?.type === 'function_call'
        ) {
          sawToolCall = true;
          const idx = nextToolIndex++;
          toolCallIndices.set(evt.item.id || evt.output_index, idx);
          writeChunk({
            tool_calls: [
              {
                index: idx,
                id: evt.item.call_id || evt.item.id || `call_${idx}`,
                type: 'function',
                function: { name: evt.item.name || '', arguments: '' },
              },
            ],
          });
        } else if (evt.type === 'response.function_call_arguments.delta') {
          const idx = toolCallIndices.get(evt.item_id || evt.output_index) ?? 0;
          writeChunk({
            tool_calls: [
              {
                index: idx,
                function: { arguments: evt.delta || '' },
              },
            ],
          });
        } else if (evt.type === 'response.completed') {
          const u = evt.response?.usage;
          const usage = u
            ? {
                prompt_tokens: u.input_tokens || 0,
                completion_tokens: u.output_tokens || 0,
                total_tokens: u.total_tokens || 0,
              }
            : undefined;
          writeChunk({}, sawToolCall ? 'tool_calls' : 'stop', usage);
        }
      }
    }
  } catch (err) {
    console.error('[agentrouter-chat-bridge] stream error:', err);
  }

  res.write('data: [DONE]\n\n');
  res.end();
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const path = url.pathname;

  if (req.method === 'GET' && (path === '/v1/models' || path === '/models')) {
    handleModels(req, res);
    return;
  }

  if (req.method === 'POST' && (path === '/v1/chat/completions' || path === '/chat/completions')) {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => handleChatCompletions(req, res, Buffer.concat(chunks)));
    return;
  }

  sendJson(res, 404, { error: { message: `Unsupported route: ${req.method} ${path}` } });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[agentrouter-chat-bridge] Listening on http://127.0.0.1:${PORT}/v1`);
});
