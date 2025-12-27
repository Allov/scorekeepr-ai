/**
 * Parses intelligent score input.
 * Supports:
 * - Direct value: "52" -> sets score to 52
 * - Addition: "+12" -> adds 12 to current score
 * - Subtraction: "-4" -> subtracts 4 from current score
 * - Multiplication: "*2" -> multiplies current score by 2
 *
 * @param input - The user input string
 * @param currentScore - The current score to apply operations to
 * @returns The new score, or null if input is invalid
 */
export function parseScoreInput(input: string, currentScore: number): number | null {
  const trimmed = input.trim();

  if (trimmed === '') {
    return null;
  }

  // Direct value: "52" or "-52"
  if (/^-?\d+$/.test(trimmed)) {
    return parseInt(trimmed, 10);
  }

  // Addition: "+12"
  if (/^\+\d+$/.test(trimmed)) {
    return currentScore + parseInt(trimmed.slice(1), 10);
  }

  // Subtraction with explicit minus after plus: "+-4"
  if (/^\+-\d+$/.test(trimmed)) {
    return currentScore - parseInt(trimmed.slice(2), 10);
  }

  // Multiplication: "*2"
  if (/^\*\d+$/.test(trimmed)) {
    return currentScore * parseInt(trimmed.slice(1), 10);
  }

  // Division: "/2"
  if (/^\/\d+$/.test(trimmed)) {
    const divisor = parseInt(trimmed.slice(1), 10);
    if (divisor === 0) return null;
    return Math.floor(currentScore / divisor);
  }

  return null;
}

/**
 * Validates if the input string is a valid score expression
 */
export function isValidScoreInput(input: string): boolean {
  const trimmed = input.trim();
  if (trimmed === '') return false;

  return /^-?\d+$/.test(trimmed) ||      // Direct value
         /^\+\d+$/.test(trimmed) ||       // Addition
         /^\+-\d+$/.test(trimmed) ||      // Subtraction (+-4)
         /^\*\d+$/.test(trimmed) ||       // Multiplication
         /^\/\d+$/.test(trimmed);         // Division
}

/**
 * Returns a preview of what the score will become
 */
export function getScorePreview(input: string, currentScore: number): string | null {
  const newScore = parseScoreInput(input, currentScore);
  if (newScore === null) return null;

  const trimmed = input.trim();

  // For operations, show the calculation
  if (/^\+\d+$/.test(trimmed) || /^\+-\d+$/.test(trimmed) ||
      /^\*\d+$/.test(trimmed) || /^\/\d+$/.test(trimmed)) {
    return `= ${newScore}`;
  }

  return null;
}
