import { items, technologies } from '@factory/content';
import { createState, hash, tick, type SimState } from '@factory/sim';
import { describe, expect, it } from 'vitest';
import { deserialize, SaveError, serialize } from './index';
import { build, factory, roundtrip } from './index.testkit';

type Edit = (state: any, file: any) => void;

const forge = (change: Edit, base: SimState = factory()): string => {
  const file = JSON.parse(serialize(base));
  change(file.state, file);
  return JSON.stringify(file);
};

/** Ошибка загрузки; тест падает, если сейв принят или брошен не SaveError. */
function rejected(text: string): SaveError {
  try {
    deserialize(text);
  } catch (e) {
    expect(e).toBeInstanceOf(SaveError);
    return e as SaveError;
  }
  throw new Error('поддельный сейв принят');
}

const byType = (s: any, type: string): any => Object.values<any>(s.buildings).find((b) => b.type === type);

/** Лаборатория и печь: на них есть все места, где в здании лежит id. */
function withLab(): SimState {
  const s = createState(1, { width: 16, height: 16 });
  s.inventory = [{ item: 'lab', count: 1 }, { item: 'furnace', count: 1 }];
  tick(s, [build('lab', 2, 2), build('furnace', 8, 2)]);
  return s;
}

// TASK-90
describe('не строка вместо id', () => {
  // Метка заменяется на подделку в готовом тексте: JSON.stringify сам падает на такой глубине.
  const MARK = '@@forged@@';
  const FORGED = {
    'объект, который не приводится к строке': '{"toString":1,"valueOf":1}',
    'массив глубиной 20 000': '['.repeat(20_000) + ']'.repeat(20_000),
  };
  const PLACES: Record<string, Edit> = {
    предмет: (s) => (s.inventory = [{ item: MARK, count: 1 }]),
    здание: (s) => (byType(s, 'lab').type = MARK),
    'рецепт здания': (s) => (byType(s, 'furnace').recipe = MARK),
    'рецепт в очереди': (s) => (s.craftQueue = [{ recipe: MARK, progress: 0 }]),
    'открытый рецепт': (s) => (s.research.unlocked = [MARK]),
    'активная технология': (s) => (s.research.active = MARK),
    'изученная технология': (s) => (s.research.done = [MARK]),
    'технология единицы': (s) => (byType(s, 'lab').unit = MARK),
    версия: (_s, file) => (file.version = MARK),
  };
  for (const [what, json] of Object.entries(FORGED)) {
    it.each(Object.entries(PLACES))(`${what}: %s`, (_place, change) => {
      const text = forge(change, withLab());
      expect(text).toContain(MARK);
      rejected(text.replace(`"${MARK}"`, json));
    });
  }

  it('длинное значение в сообщении обрезано', () => {
    const long = 'x'.repeat(1_000_000);
    const texts = [
      ...Object.values(PLACES).map((change) => forge(change, withLab()).replace(MARK, long)),
      forge((s) => (s.buildings[long] = 5)),
      forge((s) => (s.research.progress[long] = { units: 0, ticks: 0 })),
    ];
    for (const text of texts) {
      const { message } = rejected(text);
      expect(message).toContain('xxx…');
      expect(message.length).toBeLessThan(250);
    }
  });
});

// TASK-91
describe('топливо и размер стопок', () => {
  it('предмет, который не горит, в ячейке топлива отклоняется', () => {
    for (const type of ['furnace', 'generator']) {
      const { message } = rejected(forge((s) => (byType(s, type).fuel = { item: 'ironOre', count: 1 })));
      expect(message).toMatch(/fuel — предмет «ironOre» не горит/);
    }
  });

  const PLACES: Record<string, [item: 'coal' | 'ironOre' | 'ironPlate', put: (s: any, stack: object) => void]> = {
    'ячейка топлива': ['coal', (s, stack) => (byType(s, 'generator').fuel = stack)],
    инвентарь: ['ironPlate', (s, stack) => (s.inventory = [stack])],
    сундук: ['ironPlate', (s, stack) => (byType(s, 'chest').slots = [stack])],
    выход: ['ironOre', (s, stack) => (byType(s, 'drill').output = stack)],
    'вход печи': ['ironOre', (s, stack) => Object.assign(byType(s, 'furnace'), { recipe: 'smeltIron', input: [stack] })],
  };
  it.each(Object.entries(PLACES))('%s: полная стопка проходит, больше стопки — нет', (_place, [item, put]) => {
    const { stack } = items[item];
    expect(() => deserialize(forge((s) => put(s, { item, count: stack })))).not.toThrow();
    for (const count of [stack + 1, 1e300]) {
      expect(rejected(forge((s) => put(s, { item, count }))).message).toMatch(/больше, чем помещается/);
    }
  });

  it('лаборатория после возврата единицы держит больше стопки: такой сейв проходит', () => {
    const { stack } = items.sciencePackRed;
    const s = withLab();
    const lab = byType(s, 'lab');
    s.research.active = 'logistics';
    s.inventory = [{ item: 'sciencePackRed', count: stack }];
    // Идущая единица «Логистики», ячейка дополнена руками до стопки, затем игрок сменил технологию.
    lab.unit = 'logistics';
    lab.progress = 5;
    tick(s, [
      { type: 'putIntoBuilding', building: lab.id, item: 'sciencePackRed', count: stack },
      { type: 'setResearch', tech: 'scienceGreen' },
    ]);
    const { sciencePackRed: refund } = technologies.logistics.unit;
    expect(lab.input).toEqual([{ item: 'sciencePackRed', count: stack + refund }]);
    expect(hash(roundtrip(s))).toBe(hash(s));

    rejected(forge((f) => (byType(f, 'lab').input[0].count = stack + refund + 1), s));
  });
});

// TASK-92
describe('согласованность зданий, карты и исследований', () => {
  it('ключ здания только в каноничном виде', () => {
    for (const key of ['01', '1.0', ' 1', '+1', '1e0']) {
      const text = forge((s) => {
        s.buildings[key] = s.buildings[1];
        delete s.buildings[1];
      });
      expect(rejected(text).message).toMatch(/id не совпадает с ключом/);
    }
  });

  it('id здания — целое больше 0 и меньше nextId', () => {
    const renumber = (id: number): Edit => (s) => {
      s.buildings[id] = { ...s.buildings[1], id };
      delete s.buildings[1];
    };
    for (const id of [0, -1, 1.5]) rejected(forge(renumber(id)));
    const { nextId } = factory();
    expect(rejected(forge(renumber(nextId))).message).toMatch(/id вне выданных номеров/);
    expect(rejected(forge((s) => (s.nextId = 2))).message).toMatch(/id вне выданных номеров/);
    // За 2^53 прибавление единицы ничего не меняет: новые здания затирали бы друг друга.
    for (const bad of [0, -5, 1.5, 1e300, '9']) expect(rejected(forge((s) => (s.nextId = bad))).message).toMatch(/nextId/);
  });

  it('здание, которое не помещается на карту целиком, отклоняется', () => {
    for (const [x, y] of [[1e9, 0], [0, 1e300], [-1, 0], [0, -1], [15, 0], [0, 15], [0.5, 0]]) {
      const text = forge((s) => Object.assign(byType(s, 'drill'), { x, y }));
      expect(rejected(text).message).toMatch(/стоит вне карты/);
    }
  });

  it('два здания в одной клетке отклоняются, поэтому зданий не больше, чем клеток', () => {
    const text = forge((s) => {
      for (let i = 0; i < 1000; i++) {
        const id = s.nextId++;
        s.buildings[id] = { ...byType(s, 'pole'), id };
      }
    });
    expect(rejected(text).message).toMatch(/стоит на здании/);
  });

  it('occupancy должна совпадать с отпечатками зданий', () => {
    const occupancy: Record<string, Edit> = {
      'не число': (s) => (s.map.occupancy[255] = 'x'),
      'null вместо 0': (s) => (s.map.occupancy[255] = null),
      'здание там, где его нет': (s) => (s.map.occupancy[255] = 1),
      'клетка здания свободна': (s) => (s.map.occupancy[0] = 0),
      'чужой id в клетке здания': (s) => (s.map.occupancy[0] = 2),
      'здание удалено, клетки заняты': (s) => delete s.buildings[1],
      'здание сдвинуто': (s) => (byType(s, 'chest').y += 1),
    };
    for (const [what, change] of Object.entries(occupancy)) {
      expect(rejected(forge(change)).message, what).toMatch(/occupancy/);
    }
  });

  it('повёрнутые здания и карта после сноса проходят', () => {
    const s = createState(1, { width: 12, height: 5 });
    s.inventory = [{ item: 'drill', count: 4 }, { item: 'belt', count: 1 }];
    const drill = (x: number, dir: 0 | 1 | 2 | 3) => ({ type: 'build', building: 'drill', x, y: 3, dir }) as const;
    tick(s, [drill(0, 0), drill(2, 1), drill(4, 2), drill(10, 3), build('belt', 11, 0)]);
    tick(s, [{ type: 'demolish', x: 3, y: 4 }]);
    expect(Object.keys(s.buildings)).toEqual(['1', '3', '4', '5']);
    expect(hash(roundtrip(s))).toBe(hash(s));
  });

  it('активная технология не может быть уже изученной', () => {
    const text = forge((s) => Object.assign(s.research, { active: 'logistics', done: ['logistics'] }));
    expect(rejected(text).message).toMatch(/«logistics» уже изучена/);
    const other = forge((s) => Object.assign(s.research, { active: 'scienceGreen', done: ['logistics'] }));
    expect(() => deserialize(other)).not.toThrow();
  });
});
