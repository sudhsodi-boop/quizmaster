import mammoth from 'mammoth';
import { Question, AnswerOption, CardColor, ShapeType } from '../types/quiz';

export type AnswerDetectionMode = 'auto' | 'keys_only' | 'bold' | 'highlighted' | 'colored';

const COLORS: CardColor[] = ['red', 'blue', 'yellow', 'green'];
const SHAPES: ShapeType[] = ['triangle', 'diamond', 'circle', 'square'];

function cleanText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function isOptionLine(text: string): { isOpt: boolean; body: string; letter?: string } {
  const match = text.match(/^(?:\(?([A-Fa-f])[\)\.\:]\s+)(.+)$/);
  if (match) {
    return { isOpt: true, letter: match[1].toUpperCase(), body: cleanText(match[2]) };
  }
  return { isOpt: false, body: text };
}

function isRoundHeading(tagName: string, text: string): boolean {
  if (/^H[1-3]$/i.test(tagName)) return true;
  return /^(round|part|section)\s+\d+/i.test(text);
}

function hasBold(el: Element): boolean {
  const boldNodes = el.querySelectorAll('strong, b');
  for (const b of Array.from(boldNodes)) {
    const bText = cleanText(b.textContent || '');
    // Ignore if only the prefix like "A)" or "1." is bold
    if (bText.length > 3 && !/^[A-Fa-f0-9][\)\.\:]?$/.test(bText)) {
      return true;
    }
  }
  return false;
}

function hasHighlight(el: Element): boolean {
  if (el.querySelector('mark')) return true;
  if (el.querySelector('[style*="background"]')) return true;
  return false;
}

function hasColoredText(el: Element): boolean {
  const colored = el.querySelectorAll('[style*="color"]');
  for (const node of Array.from(colored)) {
    const style = (node.getAttribute('style') || '').toLowerCase();
    // Ignore black/default dark text
    if (
      style.includes('color') &&
      !style.includes('color:#000') &&
      !style.includes('color: #000') &&
      !style.includes('color:black') &&
      !style.includes('color: black')
    ) {
      return true;
    }
  }
  return false;
}

function detectFormattingCorrect(el: Element, mode: AnswerDetectionMode): boolean {
  if (mode === 'keys_only') return false;
  if (mode === 'bold') return hasBold(el);
  if (mode === 'highlighted') return hasHighlight(el);
  if (mode === 'colored') return hasColoredText(el);
  // 'auto'
  return hasBold(el) || hasHighlight(el) || hasColoredText(el);
}

function parseAnswerLetters(rawLetters: string): number[] {
  const matches = rawLetters.toUpperCase().match(/[A-F]/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map((ch) => ch.charCodeAt(0) - 65)));
}

interface ParsedBlock {
  tagName: string;
  text: string;
  el?: Element;
}

function parseBlocks(
  blocks: ParsedBlock[],
  fallbackTitle: string,
  mode: AnswerDetectionMode
): {
  title: string;
  questions: Question[];
  rounds: string[];
} {
  let detectedTitle = '';
  const questions: Question[] = [];
  const roundsSet = new Set<string>();
  let currentRound = 'Round 1';
  let currentQuestion: Question | null = null;
  let inAnswerKeySection = false;

  const finalizeQuestion = () => {
    if (!currentQuestion) return;
    if (currentQuestion.options.length >= 2) {
      const correctCount = currentQuestion.options.filter((o) => o.isCorrect).length;
      if (correctCount === 0) {
        currentQuestion.options[0].isCorrect = true;
      } else if (correctCount > 1) {
        currentQuestion.type = 'MULTI_SELECT';
      }
      questions.push(currentQuestion);
    }
    currentQuestion = null;
  };

  for (const block of blocks) {
    const rawText = cleanText(block.text);
    if (!rawText) continue;

    // 0. Check "Title: ..." header before first question
    const titleMatch = rawText.match(/^title\s*[:\-]\s*(.+)$/i);
    if (titleMatch && questions.length === 0 && !currentQuestion) {
      detectedTitle = cleanText(titleMatch[1]);
      continue;
    }

    // 0b. Check standalone "Answer key:" block
    if (/^answer\s*key\s*[:\-]?$/i.test(rawText)) {
      finalizeQuestion();
      inAnswerKeySection = true;
      continue;
    }

    if (inAnswerKeySection) {
      const keyLine = rawText.match(/^(?:Q\s*)?(\d+)[\)\.\:\-]\s*([A-Fa-f](?:[\s,;\/]+[A-Fa-f])*)/i);
      if (keyLine) {
        const qIdx = parseInt(keyLine[1], 10) - 1;
        const ansIndices = parseAnswerLetters(keyLine[2]);
        const targetQ = questions[qIdx];
        if (targetQ && ansIndices.length > 0) {
          targetQ.options.forEach((o, i) => {
            o.isCorrect = ansIndices.includes(i);
          });
          if (ansIndices.length > 1) {
            targetQ.type = 'MULTI_SELECT';
          } else if (targetQ.type === 'MULTI_SELECT') {
            targetQ.type = 'MULTIPLE_CHOICE';
          }
        }
        continue;
      } else {
        inAnswerKeySection = false;
      }
    }

    // 1. Check Round Heading
    if (isRoundHeading(block.tagName, rawText)) {
      finalizeQuestion();
      currentRound = rawText;
      roundsSet.add(currentRound);
      continue;
    }

    // 2. Check "Answer: B" or "Answers: A, C" line
    const ansMatch = rawText.match(/^(?:answers?|ans|correct(?:\s+answers?)?)\s*[:\-]\s*([A-Fa-f](?:[\s,;\/]+[A-Fa-f])*)/i);
    if (ansMatch && currentQuestion && currentQuestion.options.length > 0) {
      const indices = parseAnswerLetters(ansMatch[1]).filter((i) => i < currentQuestion!.options.length);
      if (indices.length > 0) {
        currentQuestion.options.forEach((o, i) => {
          o.isCorrect = indices.includes(i);
        });
        if (indices.length > 1) {
          currentQuestion.type = 'MULTI_SELECT';
        }
      }
      continue;
    }

    // 3. Check Option line (A), B., (C), or <li> when a question is active
    const optCheck = isOptionLine(rawText);
    const isListOption = block.tagName === 'LI' && currentQuestion !== null;
    if ((optCheck.isOpt || isListOption) && currentQuestion && currentQuestion.options.length < 6) {
      let optText = optCheck.isOpt ? optCheck.body : rawText;
      let isCorrect = block.el ? detectFormattingCorrect(block.el, mode) : false;

      if (/(\*|\(correct\)|\[correct\]|✓|✔)$/i.test(optText) || /^✓\s*/.test(optText)) {
        isCorrect = true;
        optText = cleanText(optText.replace(/(\*|\(correct\)|\[correct\]|✓|✔)$/i, '').replace(/^✓\s*/, ''));
      }

      const idx = currentQuestion.options.length;
      const opt: AnswerOption = {
        id: 'opt-' + Math.random().toString(36).substring(2, 9),
        text: optText,
        isCorrect,
        color: COLORS[idx % 4],
        shape: SHAPES[idx % 4],
      };
      currentQuestion.options.push(opt);
      continue;
    }

    // 4. Otherwise treat as a new Question prompt (strip leading "1." or "Q1:")
    finalizeQuestion();
    const qTitle = cleanText(rawText.replace(/^(?:Q\s*)?\d+[\)\.\:]\s+/i, ''));
    roundsSet.add(currentRound);
    currentQuestion = {
      id: 'q-' + Math.random().toString(36).substring(2, 9),
      title: qTitle.slice(0, 120),
      round: currentRound,
      type: 'MULTIPLE_CHOICE',
      timeLimit: 20,
      points: 1000,
      options: [],
    };
  }

  finalizeQuestion();

  return {
    title: detectedTitle || fallbackTitle,
    questions,
    rounds: Array.from(roundsSet),
  };
}

export function parseQuestionsFromText(
  rawText: string,
  mode: AnswerDetectionMode = 'auto',
  fallbackTitle = 'Imported Quiz'
): {
  title: string;
  questions: Question[];
  rounds: string[];
} {
  const lines = rawText.split(/\r?\n/);
  const blocks: ParsedBlock[] = lines.map((line) => ({
    tagName: 'P',
    text: line,
  }));
  return parseBlocks(blocks, fallbackTitle, mode);
}

export async function parseWordQuizFile(
  file: File,
  mode: AnswerDetectionMode = 'auto'
): Promise<{
  title: string;
  questions: Question[];
  rounds: string[];
}> {
  const baseTitle = file.name.replace(/\.(docx?|txt)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Imported Quiz';

  if (/\.txt$/i.test(file.name)) {
    const text = await file.text();
    return parseQuestionsFromText(text, mode, baseTitle);
  }

  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml(
    { arrayBuffer },
    {
      styleMap: ['highlight => mark'],
    }
  );

  const doc = new DOMParser().parseFromString(result.value, 'text/html');
  const elements = Array.from(doc.body.querySelectorAll('h1, h2, h3, h4, p, li'));
  const blocks: ParsedBlock[] = elements.map((el) => ({
    tagName: el.tagName,
    text: el.textContent || '',
    el,
  }));

  return parseBlocks(blocks, baseTitle, mode);
}
