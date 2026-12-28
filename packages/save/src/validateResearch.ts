import { recipes, technologies } from '@factory/content';
import { SaveError, show } from './errors';

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function fail(where: string, what: string): never {
  throw new SaveError(`Сохранение повреждено: ${where} — ${what}.`);
}

function checkTech(id: unknown, where: string): void {
  if (typeof id !== 'string' || !Object.hasOwn(technologies, id)) {
    throw new SaveError(`В сохранении есть технология «${show(id)}», которой нет в игре (${where}).`);
  }
}

/** Проверяет форму исследований: ссылки на технологии и рецепты, границы прогресса. */
export function checkResearch(research: unknown): void {
  if (!isObject(research)) fail('исследования', 'ожидался объект');
  if (research.active !== null) checkTech(research.active, 'исследования.active');

  if (!isObject(research.progress)) fail('исследования.progress', 'ожидался объект');
  for (const [id, p] of Object.entries(research.progress)) {
    const where = `исследования.progress.${show(id)}`;
    checkTech(id, where);
    if (!isObject(p)) fail(where, 'ожидался объект');
    const max = technologies[id as keyof typeof technologies].units;
    if (!Number.isInteger(p.units) || (p.units as number) < 0 || (p.units as number) > max) {
      fail(where, `неверное поле units (0..${max})`);
    }
    if (!Number.isFinite(p.ticks) || (p.ticks as number) < 0) fail(where, 'неверное поле ticks');
  }

  if (!Array.isArray(research.unlocked)) fail('исследования.unlocked', 'ожидался список');
  for (const r of research.unlocked) {
    if (typeof r !== 'string' || !Object.hasOwn(recipes, r)) {
      throw new SaveError(`В сохранении есть рецепт «${show(r)}», которого нет в игре (исследования.unlocked).`);
    }
  }

  if (!Array.isArray(research.done)) fail('исследования.done', 'ожидался список');
  const seen = new Set<string>();
  for (const id of research.done) {
    checkTech(id, 'исследования.done');
    if (seen.has(id as string)) fail('исследования.done', `повтор технологии «${String(id)}»`);
    seen.add(id as string);
  }
  // Изученная технология изучилась бы второй раз, и следующий сейв не прошёл бы проверку на повтор.
  if (seen.has(research.active as string)) fail('исследования.active', `технология «${String(research.active)}» уже изучена`);
}

/**
 * На сколько пакетов ячейка лаборатории может превысить стопку: возврат идущей единицы
 * не ограничен вместимостью (см. releaseUnit в sim/lab.ts), но больше одной единицы не вернётся.
 */
export function labRefund(item: string): number {
  return Math.max(...Object.values(technologies).map((t) => (t.unit as Record<string, number>)[item] ?? 0));
}

/** Лаборатория: unit (если есть) — известная технология, чьи пакеты списаны на идущую единицу. */
export function checkLab(b: Record<string, unknown>, where: string): void {
  if (b.unit !== undefined && (typeof b.unit !== 'string' || !Object.hasOwn(technologies, b.unit))) {
    fail(where, `неизвестная технология единицы «${show(b.unit)}»`);
  }
}
