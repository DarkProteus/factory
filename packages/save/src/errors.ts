/** Ошибка загрузки сохранения; сообщение на русском, пригодно для показа игроку. */
export class SaveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SaveError';
  }
}

/** Сколько символов значения из сейва попадает в сообщение игроку. */
const SHOWN_LENGTH = 40;

/**
 * Значение из сейва для текста ошибки. Содержимое объектов и списков не читается: String() на
 * подделке вроде {"toString":1} или на глубоко вложенном массиве сам бросает исключение.
 */
export function show(value: unknown): string {
  if (typeof value === 'object' && value !== null) return Array.isArray(value) ? '[список]' : '[объект]';
  const text = String(value);
  return text.length > SHOWN_LENGTH ? `${text.slice(0, SHOWN_LENGTH)}…` : text;
}
