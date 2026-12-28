import { createState, runTicks, type Command, type SimState } from '@factory/sim';
import { serialize } from '@factory/save';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startGame, type Game } from '../game';
import { SAVE_KEY } from '../persist';
import { ResearchBar } from './ResearchBar';

// Игра настоящая (startGame: загрузка, цикл, sim, уведомление), подменены только рендер и браузер.
vi.mock('@factory/render', () => ({
  createRenderer: async () => ({
    camera: { screenToWorld: () => [0, 0] },
    canvas: { addEventListener() {}, removeEventListener() {} },
    beforeTick() {},
    draw() {},
    setOverlay() {},
    itemIcon: (id: string) => `icon:${id}`,
    lookAt() {},
    destroy() {},
  }),
}));

const FRAME_MS = 16;
let game: Game;

/** Запускает игру; state — партия, которая уже лежит в сохранении. */
async function start(state?: SimState): Promise<void> {
  const saved = new Map(state ? [[SAVE_KEY, serialize(state)]] : []);
  const localStorage = {
    getItem: (k: string) => saved.get(k) ?? null,
    setItem: (k: string, v: string) => void saved.set(k, v),
    removeItem: (k: string) => void saved.delete(k),
  };
  const events = { addEventListener() {}, removeEventListener() {} };
  vi.stubGlobal('window', { ...events, localStorage, setTimeout });
  vi.stubGlobal('document', { ...events, visibilityState: 'visible' });
  game = (await startGame({} as HTMLElement))!;
  expect(game.getMessage()).toBeNull();
}

/** Партия с активной «Логистикой» (10 единиц по 600 тиков) и запитанной лабораторией; packs — красные пакеты в ней. */
function researching(units: number, ticks: number, packs: number): SimState {
  const state = createState(1, { width: 16, height: 16 });
  for (const item of ['lab', 'pole', 'generator']) state.inventory.push({ item, count: 1 });
  const build = (building: string, x: number, y: number): Command => ({ type: 'build', building, x, y, dir: 1 });
  const commands: Command[] = [build('lab', 0, 0), build('pole', 3, 3), build('generator', 4, 0), { type: 'setResearch', tech: 'logistics' }];
  runTicks(state, commands.map((command) => ({ tick: 0, command })), 1);
  const find = (type: string) => Object.values(state.buildings).find((b) => b.type === type)!;
  find('generator').fuel = { item: 'coal', count: 5 };
  if (packs) find('lab').input = [{ item: 'sciencePackRed', count: packs }];
  state.research.progress.logistics = { units, ticks };
  return state;
}

const html = () => renderToStaticMarkup(<ResearchBar game={game} />);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
  // Кадры идут по поддельным часам: advanceTimersByTime двигает и игру, и performance.now().
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => setTimeout(() => cb(performance.now()), FRAME_MS));
  vi.stubGlobal('cancelAnimationFrame', clearTimeout);
});
afterEach(() => {
  game.destroy();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// rule: research-bar
describe('полоска исследования', () => {
  it('без активной технологии: «Выберите исследование»', async () => {
    await start();
    expect(html()).toContain('Выберите исследование');
  });

  it('с активной технологией: её имя и доля прогресса', async () => {
    await start(researching(3, 300, 0));
    const out = html();
    expect(out).toContain('Логистика');
    expect(out).toContain('3 / 10');
    // 3 единицы и половина четвёртой из 10.
    expect(out).toContain('width:35%');
    expect(out).not.toContain('Выберите исследование');
  });

  it('после завершения «Изучено: …» видно 4 с и затем исчезает', async () => {
    await start(researching(9, 590, 1));
    expect(html()).toContain('9 / 10');
    expect(html()).not.toContain('Изучено');
    // До конца технологии 10 тиков; кадр за кадром ловим тот, на котором она изучена.
    for (let i = 0; i < 60 && game.getState().research.active !== null; i++) vi.advanceTimersByTime(FRAME_MS);
    expect(game.getState().research.done).toEqual(['logistics']);
    expect(html()).toContain('Изучено: Логистика');
    expect(html()).toContain('Выберите исследование');
    vi.advanceTimersByTime(3999);
    expect(html()).toContain('Изучено: Логистика');
    vi.advanceTimersByTime(1);
    expect(html()).not.toContain('Изучено');
  });
});
