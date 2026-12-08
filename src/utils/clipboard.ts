export interface ClipboardAdapter {
  writeText?: (text: string) => Promise<void>;
  execCommandCopy?: (text: string) => boolean;
}

function browserExecCommandCopy(text: string): boolean {
  if (typeof document === 'undefined' || !document.body) return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '0';
  textarea.style.width = '1px';
  textarea.style.height = '1px';
  textarea.style.padding = '0';
  textarea.style.border = '0';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);

  const selection = document.getSelection();
  const previousRange =
    selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

  textarea.focus({ preventScroll: true });
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }

  document.body.removeChild(textarea);
  if (selection && previousRange) {
    selection.removeAllRanges();
    selection.addRange(previousRange);
  }
  return copied;
}

/**
 * Copies text to clipboard using the modern Clipboard API with a reliable
 * execCommand fallback for sandboxed iframes and restricted contexts.
 */
export async function copyTextToClipboard(
  rawText: string,
  adapter?: ClipboardAdapter
): Promise<boolean> {
  const text = rawText.trim();
  if (!text) return false;

  const writeText =
    adapter?.writeText ??
    (typeof navigator !== 'undefined' && navigator.clipboard?.writeText
      ? (value: string) => navigator.clipboard.writeText(value)
      : undefined);

  if (writeText) {
    try {
      await writeText(text);
      return true;
    } catch {
      // Fall through to legacy execCommand copy (important inside iframes)
    }
  }

  const execCopy = adapter?.execCommandCopy ?? browserExecCommandCopy;
  return execCopy(text);
}
