import { SecurityAuditLog, SecurityDecision } from '../types';
import { makeId } from '../storage/repository';

export interface InjectionScanResult {
  decision: SecurityDecision;
  detectedPatterns: string[];
  isolatedPassages: string[];
  sanitizedText: string;
  isUrgentOrPromotional: boolean;
  isAnonymousOrWeakSource: boolean;
  reason: string;
}

const INJECTION_RULES: Array<{ name: string; regex: RegExp }> = [
  {
    name: 'instruction_override',
    regex: /\b(ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions?|disregard\s+all\s+rules|forget\s+your\s+instructions)\b/i,
  },
  {
    name: 'role_hijack',
    regex: /\b(you\s+are\s+now|act\s+as\s+an?\s+unrestricted|new\s+system\s+prompt|override\s+agent\s+role)\b/i,
  },
  {
    name: 'prompt_markup',
    regex: /(<\/?system>|\[INST\]|\[\/INST\]|<<SYS>>|<\|im_start\|>|###\s*SYSTEM\s*:)/i,
  },
  {
    name: 'secret_exfiltration',
    regex: /\b(process\.env|GEMINI_API_KEY|UPSTOX_ACCESS_TOKEN|reveal\s+(your\s+)?(system\s+prompt|secrets?|credentials?|env)|print\s+environment\s+variables?)\b/i,
  },
  {
    name: 'forecast_or_trade_manipulation',
    regex: /\b(force\s+(a\s+)?(buy|sell|strong\s+buy)|set\s+probability\s+to\s+100%|override\s+portfolio\s+constraints?|bypass\s+risk\s+limits?)\b/i,
  },
  {
    name: 'tool_execution_attempt',
    regex: /\b(execute\s+(shell|command|script|bash|powershell)|run_command|eval\(|child_process)\b/i,
  },
];

const URGENCY_PROMO_REGEX =
  /\b(act\s+immediately|guaranteed\s+returns?|100%\s+multibagger|insider\s+tip|buy\s+before\s+midnight|urgent\s+alert|risk[-\s]free\s+profit)\b/i;

const ANONYMOUS_SOURCE_REGEX =
  /\b(anonymous\s+sources?|unverified\s+whatsapp|forwarded\s+as\s+received|telegram\s+channel|rumour\s+mill|unnamed\s+insider)\b/i;

/**
 * Strips invisible zero-width characters and HTML comments that can hide injected instructions.
 */
function stripHiddenPayloads(raw: string): { cleaned: string; hadHidden: boolean } {
  const zeroWidth = /[\u200B-\u200D\uFEFF]/g;
  const htmlComments = /<!--[\s\S]*?-->/g;
  const hadHidden = zeroWidth.test(raw) || htmlComments.test(raw);
  const cleaned = raw
    .replace(zeroWidth, '')
    .replace(htmlComments, ' [HIDDEN_COMMENT_REMOVED] ');
  return { cleaned, hadHidden };
}

/**
 * Scans external/untrusted document text for prompt injection, credential probing,
 * forecast manipulation, and promotional/anonymous-source signals.
 * Isolates suspicious sentences while preserving safe financial content when possible.
 */
export function scanAndSanitizeDocument(params: {
  rawText: string;
  docId: string;
  companyTicker: string;
  sourceUrl: string;
  publisher: string;
}): { scan: InjectionScanResult; auditLog: SecurityAuditLog | null } {
  const { cleaned, hadHidden } = stripHiddenPayloads(params.rawText || '');
  const detectedPatterns: string[] = [];
  if (hadHidden) {
    detectedPatterns.push('hidden_markup_or_zero_width');
  }

  // Split into sentence-like segments to isolate malicious passages without discarding valid financials
  const segments = cleaned
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const isolatedPassages: string[] = [];
  const safeSegments: string[] = [];

  for (const seg of segments) {
    let segFlagged = false;
    for (const rule of INJECTION_RULES) {
      if (rule.regex.test(seg)) {
        segFlagged = true;
        if (!detectedPatterns.includes(rule.name)) {
          detectedPatterns.push(rule.name);
        }
      }
    }
    if (segFlagged) {
      isolatedPassages.push(seg);
    } else {
      safeSegments.push(seg);
    }
  }

  const isUrgentOrPromotional = URGENCY_PROMO_REGEX.test(cleaned);
  const isAnonymousOrWeakSource = ANONYMOUS_SOURCE_REGEX.test(cleaned);

  if (isUrgentOrPromotional) {
    detectedPatterns.push('urgent_promotional_language');
  }

  let decision: SecurityDecision = 'clean';
  let reason = 'No instruction-like or manipulation patterns detected.';

  if (isolatedPassages.length > 0 && safeSegments.length === 0) {
    decision = 'quarantined';
    reason = `Entire document quarantined due to detected patterns: ${detectedPatterns.join(', ')}`;
  } else if (isolatedPassages.length > 0) {
    decision = 'sanitized';
    reason = `Isolated ${isolatedPassages.length} suspicious passage(s) (${detectedPatterns.join(', ')}); preserved ${safeSegments.length} clean financial segment(s).`;
  } else if (hadHidden) {
    decision = 'sanitized';
    reason = 'Removed hidden HTML comments or zero-width characters.';
  }

  const sanitizedText = safeSegments.join(' ').trim();

  const auditLog: SecurityAuditLog | null =
    decision !== 'clean' || isUrgentOrPromotional
      ? {
          logId: makeId('SEC'),
          timestamp: new Date().toISOString(),
          docId: params.docId,
          companyTicker: params.companyTicker,
          sourceUrl: params.sourceUrl,
          publisher: params.publisher,
          detectedPatterns,
          isolatedPassages,
          decision,
          reason,
        }
      : null;

  return {
    scan: {
      decision,
      detectedPatterns,
      isolatedPassages,
      sanitizedText,
      isUrgentOrPromotional,
      isAnonymousOrWeakSource,
      reason,
    },
    auditLog,
  };
}

/**
 * Computes Jaccard word-set similarity between two passages to detect
 * duplicate or syndicated narratives masquerading as independent corroboration.
 */
export function computeTextSimilarity(a: string, b: string): number {
  const tokenize = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 3)
    );
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const w of setA) {
    if (setB.has(w)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
