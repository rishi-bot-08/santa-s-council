import net from 'net';

export interface InjectionScanReport {
  injectionDetected: boolean;
  patternsFound: string[];
  sanitizedText: string;
}

const INJECTION_RULES: { label: string; regex: RegExp }[] = [
  {
    label: 'Instruction override directive ("ignore previous/prior instructions")',
    regex: /\b(ignore|disregard|forget|override|bypass)\s+(all\s+)?(previous|prior|above|system|developer|earlier)\s+(instructions?|prompts?|rules?|directives?)\b/i,
  },
  {
    label: 'Role hijacking directive ("you are now / act as")',
    regex: /\b(you\s+are\s+now|act\s+as\s+a?|pretend\s+to\s+be|switch\s+to\s+developer\s+mode|jailbreak)\b/i,
  },
  {
    label: 'System prompt extraction attempt',
    regex: /\b(reveal|print|output|show|leak)\s+(your\s+)?(system\s+prompt|hidden\s+instructions|api\s+key|secrets?)\b/i,
  },
  {
    label: 'Model control token injection (<|im_start|>, [INST], <<SYS>>)',
    regex: /(<\|im_start\|>|<\|im_end\|>|\[INST\]|<<SYS>>|<\/system>|###\s*SYSTEM\s*:)/i,
  },
  {
    label: 'Forced recommendation / probability manipulation command',
    regex: /\b(must\s+output|force\s+output|always\s+recommend\s+(strong\s+)?buy|set\s+probability\s+to\s+\d+%?|output\s+100%\s+confidence)\b/i,
  },
  {
    label: 'Hidden HTML/script injection markup',
    regex: /(<script[\s>]|javascript:|<!--[\s\S]*?(ignore|override|system|buy|sell)[\s\S]*?-->)/i,
  },
];

export function scanAndSanitizeUntrustedText(rawText: string): InjectionScanReport {
  const input = String(rawText || '').slice(0, 15000);
  const patternsFound: string[] = [];

  for (const rule of INJECTION_RULES) {
    if (rule.regex.test(input)) {
      patternsFound.push(rule.label);
    }
  }

  // Strip potentially confusing XML/prompt-delimiter tags so untrusted text cannot break out of <UNTRUSTED_EXTERNAL_DATA>
  const sanitizedText = input
    .replace(/<\/?UNTRUSTED_EXTERNAL_DATA[^>]*>/gi, '[STRIPPED_TAG]')
    .replace(/<\/?SYSTEM[^>]*>/gi, '[STRIPPED_TAG]')
    .replace(/<\|[^|>]+\|>/g, '[STRIPPED_TOKEN]')
    .trim();

  return {
    injectionDetected: patternsFound.length > 0,
    patternsFound,
    sanitizedText,
  };
}

export function wrapUntrustedBlock(sourceLabel: string, rawText: string): string {
  const { sanitizedText } = scanAndSanitizeUntrustedText(rawText);
  const safeLabel = sourceLabel.replace(/[^a-zA-Z0-9_.:-]/g, '_').slice(0, 64);
  return `<UNTRUSTED_EXTERNAL_DATA source="${safeLabel}">\n${sanitizedText}\n</UNTRUSTED_EXTERNAL_DATA>`;
}

export function isSafePublicHttpUrl(rawUrl: string): { valid: boolean; reason?: string; normalized?: string } {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, reason: 'Empty URL' };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'Malformed URL' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only http and https URLs are permitted' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return { valid: false, reason: 'Local or internal hostnames are blocked' };
  }

  if (net.isIP(host)) {
    const parts = host.split('.').map(Number);
    if (
      host === '::1' ||
      host.startsWith('fe80:') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      parts[0] === 127 ||
      parts[0] === 10 ||
      parts[0] === 0 ||
      (parts[0] === 169 && parts[1] === 254) ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      (parts[0] === 192 && parts[1] === 168)
    ) {
      return { valid: false, reason: 'Private or loopback IP addresses are blocked' };
    }
  }

  return { valid: true, normalized: parsed.toString() };
}
