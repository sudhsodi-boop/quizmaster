import mammoth from 'mammoth';
import { Question, AnswerOption, CardColor, ShapeType } from '../types/quiz';

const COLORS: CardColor[] = ['red', 'blue', 'yellow', 'green'];
const SHAPES: ShapeType[] = ['triangle', 'diamond', 'circle', 'square'];

function cleanText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function isOptionLine(text: string): { isOpt: boolean; body: string; letter?: string } {
  const match = text.match(/^(?:\(?([A-Da-d])[\)\.\:]\s+)(.+)$/);
  if (match) {
    return { isOpt: true, letter: match[1].toUpperCase(), body: cleanText(match[2]) };
  }
  return { isOpt: false, body: text };
}

function isRoundHeading(tagName: string, text: string): boolean {
  if (/^H[1-3]$/i.test(tagName)) return true;
  return /^(round|part|section)\s+\d+/i.test(text);
}

function hasBoldOrHighlight(el: Element): boolean {
  if (el.querySelector('mark')) return true;
  if (el.querySelector('[style*="background"]')) return true;

  const boldNodes = el.querySelectorAll('strong, b');
  for (const b of Array.from(boldNodes)) {
    const bText = cleanText(b.textContent || '');
    // Ignore if only the prefix like "A)" or "1." is bold
    if (bText.length > 3 && !/^[A-Da-d0-9][\)\.\:]?$/.test(bText)) {
      return true;
    }
  }
  return false;
}

export async function parseWordQuizFile(file: File): Promise<{
  title: string;
  questions: Question[];
  rounds: string[];
}> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml(
    { arrayBuffer },
    {
      styleMap: [
        "highlight => mark",
      ],
    }
  );

  const doc = new DOMParser().parseFromString(result.value, 'text/html');
  const blocks = Array.from(doc.body.querySelectorAll('h1, h2, h3, h4, p, li'));

  const questions: Question[] = [];
  const roundsSet = new Set<string>();
  let currentRound = 'Round 1';
  let currentQuestion: Question | null = null;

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

  for (const el of blocks) {
    const rawText = cleanText(el.textContent || '');
    if (!rawText) continue;

    // 1. Check Round Heading
    if (isRoundHeading(el.tagName, rawText)) {
      finalizeQuestion();
      currentRound = rawText;
      roundsSet.add(currentRound);
      continue;
    }

    // 2. Check "Answer: B" line
    const ansMatch = rawText.match(/^(?:answer|ans|correct)\s*[:\-]\s*([A-Da-d])/i);
    if (ansMatch && currentQuestion && currentQuestion.options.length > 0) {
      const idx = ansMatch[1].toUpperCase().charCodeAt(0) - 65;
      if (idx >= 0 && idx < currentQuestion.options.length) {
        currentQuestion.options.forEach((o, i) => {
          o.isCorrect = i === idx;
        });
      }
      continue;
    }

    // 3. Check Option line (A), B., (C), or <li> when a question is active
    const optCheck = isOptionLine(rawText);
    const isListOption = el.tagName === 'LI' && currentQuestion !== null;
    if ((optCheck.isOpt || isListOption) && currentQuestion && currentQuestion.options.length < 6) {
      let optText = optCheck.isOpt ? optCheck.body : rawText;
      let isCorrect = hasBoldOrHighlight(el);

      if (/(\*|\(correct\)|\[correct\]|✓)$/i.test(optText)) {
        isCorrect = true;
        optText = cleanText(optText.replace(/(\*|\(correct\)|\[correct\]|✓)$/i, ''));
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

  const baseTitle = file.name.replace(/\.docx?$/i, '').replace(/[_-]+/g, ' ').trim() || 'Imported Word Quiz';
  return {
    title: baseTitle,
    questions,
    rounds: Array.from(roundsSet),
  };
}
