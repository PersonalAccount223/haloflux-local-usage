import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const transcripts = new Map();
const generations = new Map();

function uniqueEntry(map, key, value) {
  map.set(key, map.has(key) ? null : value);
}

function positiveSpan(start, end) {
  return Number.isFinite(start) && Number.isFinite(end) && end > start ? end - start : 0;
}

function codexLine(state, event) {
  const time = Date.parse(event.timestamp);
  const payload = event.payload;
  if (!Number.isFinite(time) || !payload) return;
  const type = payload.type;
  if (type === 'task_started' || type === 'turn_aborted') {
    state.boundary = time;
    state.start = state.first = state.end = state.outputAt = state.toolAfterOutput = undefined;
    return;
  }
  if (event.type === 'turn_context') {
    state.boundary = time;
  } else if (event.type === 'token_usage_record') {
    state.end = time;
  } else if (event.type === 'response_item') {
    if (type?.endsWith('_output')) {
      state.boundary = time;
      state.toolAfterOutput = time;
    } else if (type === 'message' && payload.role === 'user') {
      state.boundary = time;
    } else if (type === 'reasoning' || type?.endsWith('_call') || (type === 'message' && payload.role === 'assistant')) {
      if (time <= (state.lastCountAt ?? -Infinity)) return;
      state.start ??= state.boundary;
      state.outputAt = time;
      state.toolAfterOutput = undefined;
    }
  } else if (type === 'item_completed' && ['Reasoning', 'AgentMessage'].includes(payload.item?.type)) {
    const first = payload.started_at_ms;
    if (Number.isSafeInteger(first) && first > (state.lastCountAt ?? -Infinity)) {
      state.start ??= state.boundary;
      state.first = Math.min(state.first ?? Infinity, first);
    }
  } else if (type === 'token_count') {
    const total = payload.info?.total_token_usage;
    const last = payload.info?.last_token_usage;
    if (!total || !last) return;
    const signature = [total.input_tokens, total.cached_input_tokens, total.output_tokens].join('/');
    if (signature === state.lastUsage) return;
    const end = state.end ?? (state.toolAfterOutput > state.outputAt ? state.outputAt : time);
    const duration = end <= time ? positiveSpan(state.start, end) : 0;
    if (duration > 0) {
      const first = state.first < end ? positiveSpan(state.start, state.first) : 0;
      uniqueEntry(state.records, `${time}/${last.output_tokens ?? 0}/${last.cached_input_tokens ?? 0}`, {
        ms: duration,
        ttft_ms: first,
        flow_ms: first ? duration - first : 0,
        timing_estimated: true,
      });
    }
    state.lastUsage = signature;
    state.lastCountAt = state.boundary = time;
    state.start = state.first = state.end = state.outputAt = state.toolAfterOutput = undefined;
  }
}

function agyLine(state, event) {
  if (event.type !== 'PLANNER_RESPONSE' || !Number.isSafeInteger(event.step_index)) return;
  const time = Date.parse(event.created_at);
  if (!Number.isFinite(time)) return;
  const key = `${time}/${event.output_tokens ?? 0}/${event.cache_read_tokens ?? 0}`;
  uniqueEntry(state.records, key, event.step_index);
}

function transcriptRecords(file, parseLine) {
  const stat = fs.statSync(file);
  let state = transcripts.get(file);
  if (!state || stat.size < state.offset || stat.ino !== state.inode ||
      (stat.size === state.offset && stat.mtimeMs !== state.mtime)) {
    state = { inode: stat.ino, offset: 0, tail: Buffer.alloc(0), records: new Map() };
    transcripts.set(file, state);
  }
  if (state.offset === stat.size) return state.records;
  const fd = fs.openSync(file, 'r');
  const buffer = Buffer.allocUnsafe(256 * 1024);
  try {
    while (state.offset < stat.size) {
      const count = fs.readSync(fd, buffer, 0, Math.min(buffer.length, stat.size - state.offset), state.offset);
      if (!count) break;
      state.offset += count;
      const block = Buffer.concat([state.tail, buffer.subarray(0, count)]);
      let begin = 0;
      let newline;
      while ((newline = block.indexOf(10, begin)) !== -1) {
        try {
          parseLine(state, JSON.parse(block.toString('utf8', begin, newline)));
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
        }
        begin = newline + 1;
      }
      state.tail = block.subarray(begin);
    }
    state.mtime = stat.mtimeMs;
  } finally {
    fs.closeSync(fd);
  }
  return state.records;
}

function readVarint(bytes, cursor) {
  let result = 0n;
  for (let shift = 0n; cursor.offset < bytes.length && shift < 70n; shift += 7n) {
    const byte = bytes[cursor.offset++];
    result |= BigInt(byte & 127) << shift;
    if (byte < 128) return result <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(result) : result;
  }
  throw new Error('Unsupported Protobuf integer');
}

function protobufFields(bytes) {
  const result = new Map();
  const cursor = { offset: 0 };
  while (cursor.offset < bytes.length) {
    const key = readVarint(bytes, cursor);
    const kind = key % 8;
    let field;
    if (kind === 0) {
      field = readVarint(bytes, cursor);
    } else if (kind === 2 || kind === 1 || kind === 5) {
      const count = kind === 2 ? readVarint(bytes, cursor) : kind === 1 ? 8 : 4;
      field = bytes.subarray(cursor.offset, cursor.offset + count);
      cursor.offset += count;
      if (cursor.offset > bytes.length) throw new Error('Truncated Protobuf field');
    } else {
      throw new Error('Unsupported Protobuf field');
    }
    result.set(Math.floor(key / 8), field);
  }
  return result;
}

function durationMs(bytes) {
  if (!bytes) return 0;
  const fields = protobufFields(bytes);
  return Math.round((fields.get(1) ?? 0) * 1000 + (fields.get(2) ?? 0) / 1000000);
}

function agyDatabase(file, session) {
  if (!/^[a-f0-9-]{36}$/i.test(session)) return undefined;
  if (path.extname(file) === '.db') return file;
  let parent = path.dirname(file);
  while (parent !== path.dirname(parent)) {
    const candidate = path.join(parent, 'conversations', session + '.db');
    if (fs.existsSync(candidate)) return candidate;
    parent = path.dirname(parent);
  }
}

function agyTimings(database, session, steps) {
  let timings = generations.get(database);
  if (!timings) generations.set(database, timings = new Map());
  const pending = [...steps].filter(step => !timings.has(step));
  if (!pending.length) return timings;
  const db = new DatabaseSync(database, { readOnly: true });
  try {
    const readStep = db.prepare('SELECT metadata FROM steps WHERE idx=? AND step_type=15 AND status=3');
    const readGeneration = db.prepare('SELECT data FROM gen_metadata WHERE idx=?');
    for (const step of pending) {
      try {
        const metadata = readStep.get(step)?.metadata;
        const reference = metadata && protobufFields(metadata).get(20);
        if (!reference) continue;
        const ref = protobufFields(reference);
        const origin = ref.get(4);
        if (origin && Buffer.from(origin).toString('utf8').toLowerCase() !== session.toLowerCase()) continue;
        const blob = readGeneration.get(ref.get(3) ?? 0)?.data;
        const response = blob && protobufFields(blob).get(1);
        if (!response) continue;
        const fields = protobufFields(response);
        const ttft = durationMs(fields.get(11));
        const flow = durationMs(fields.get(12));
        if (ttft > 0 || flow > 0) {
          timings.set(step, { ms: ttft && flow ? ttft + flow : 0, ttft_ms: ttft, flow_ms: flow });
        }
      } catch {
        // Older generations may have no compatible timing payload.
      }
    }
  } finally {
    db.close();
  }
  return timings;
}

export function requestTimings(rows) {
  const groups = new Map();
  for (const row of rows) {
    const file = row.transcript_path;
    if (row.assistant_type !== 'codex' && row.assistant_type !== 'antigravity') continue;
    if (!file || path.extname(file) !== '.jsonl') continue;
    if (!groups.has(file)) groups.set(file, []);
    groups.get(file).push(row);
  }
  const result = new Map();
  const activeDatabases = new Set();
  for (const [file, group] of groups) {
    try {
      const { assistant_type: assistant, session_id: session } = group[0];
      const isCodex = assistant === 'codex';
      const entries = transcriptRecords(file, isCodex ? codexLine : agyLine);
      const paired = group.map(row => [
        row.id, entries.get(`${Date.parse(row.timestamp)}/${row.delta_output ?? 0}/${row.delta_cache_read ?? 0}`),
      ]);
      if (isCodex) {
        for (const [id, timing] of paired) if (timing) result.set(id, timing);
      } else {
        const database = agyDatabase(file, session);
        if (!database) continue;
        activeDatabases.add(database);
        const steps = new Set(paired.map(([, step]) => step).filter(Number.isSafeInteger));
        const data = agyTimings(database, session, steps);
        for (const [id, step] of paired) {
          const timing = data.get(step);
          if (timing) result.set(id, timing);
        }
      }
    } catch {
      // A missing, rotated or busy source only leaves its timing fields empty.
    }
  }
  for (const file of transcripts.keys()) if (!groups.has(file)) transcripts.delete(file);
  for (const file of generations.keys()) if (!activeDatabases.has(file)) generations.delete(file);
  return result;
}
