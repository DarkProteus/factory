import { buildings, items, recipes, type ItemDef } from '@factory/content';
import { footprintSize, type Dir, type SimState } from '@factory/sim';
import { SaveError, show } from './errors';
import { checkLab, checkResearch, labRefund } from './validateResearch';

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function fail(where: string, what: string): never {
  throw new SaveError(`Сохранение повреждено: ${where} — ${what}.`);
}

function checkItem(item: unknown, where: string): void {
  if (typeof item !== 'string' || !Object.hasOwn(items, item)) {
    throw new SaveError(`В сохранении есть предмет «${show(item)}», которого нет в игре (${where}).`);
  }
}

const itemDefs: Readonly<Record<string, ItemDef>> = items;

/** extra — сколько предметов этого вида допустимо сверх стопки (нужно лаборатории). */
type Extra = (item: string) => number;
const noExtra: Extra = () => 0;

function checkStack(stack: unknown, where: string, allowEmpty = false, extra = noExtra): void {
  if (!isObject(stack)) fail(where, 'ожидалась стопка предметов');
  checkItem(stack.item, where);
  if (!Number.isInteger(stack.count) || (stack.count as number) < (allowEmpty ? 0 : 1)) fail(where, 'неверное количество');
  const item = stack.item as string;
  const max = itemDefs[item]!.stack + extra(item);
  if ((stack.count as number) > max) fail(where, `предметов «${item}» больше, чем помещается (${max})`);
}

function checkStacks(list: unknown, where: string, allowEmpty = false, extra = noExtra): void {
  if (!Array.isArray(list)) fail(where, 'ожидался список');
  list.forEach((s, i) => checkStack(s, `${where}[${i}]`, allowEmpty, extra));
}

function checkMap(map: unknown): void {
  if (!isObject(map)) fail('карта', 'ожидался объект');
  const { width, height } = map;
  if (!Number.isInteger(width) || !Number.isInteger(height) || (width as number) <= 0 || (height as number) <= 0) {
    fail('карта', 'неверный размер');
  }
  const size = (width as number) * (height as number);
  for (const key of ['tiles', 'deposits', 'occupancy'] as const) {
    const arr = map[key];
    if (!Array.isArray(arr) || arr.length !== size) fail(`карта.${key}`, `ожидался массив длиной ${size}`);
  }
  (map.deposits as unknown[]).forEach((d, i) => {
    if (d === null) return;
    if (!isObject(d)) fail(`залежь ${i}`, 'ожидался объект или null');
    checkItem(d.item, `залежь ${i}`);
    if (!Number.isFinite(d.amount)) fail(`залежь ${i}`, 'неверное количество');
    if (!Number.isFinite(d.initial) || (d.initial as number) <= 0) fail(`залежь ${i}`, 'неверный исходный запас');
    if ((d.amount as number) > (d.initial as number)) fail(`залежь ${i}`, 'остаток больше исходного запаса');
  });
}

/**
 * Рецепт и вход крафтера идут парой: у рецепта по стопке (в том числе пустой) на каждый
 * ингредиент, без рецепта входа нет. Иначе тик падает на stackFor(...)! и b.input!.
 * Предполагает, что форма recipe и input уже проверена.
 */
function checkCrafterInput(b: Record<string, unknown>, where: string): void {
  if (b.recipe === undefined) {
    if (b.input !== undefined) fail(where, 'вход без рецепта');
    return;
  }
  const id = b.recipe as keyof typeof recipes;
  if (b.input === undefined) fail(where, `нет входа для рецепта «${id}»`);
  const wanted = Object.keys(recipes[id].in);
  const seen = new Set<string>();
  for (const s of b.input as { item: string }[]) {
    if (!wanted.includes(s.item)) fail(where, `стопка «${s.item}» не из рецепта «${id}»`);
    if (seen.has(s.item)) fail(where, `повторная стопка «${s.item}»`);
    seen.add(s.item);
  }
  for (const item of wanted) {
    if (!seen.has(item)) fail(where, `нет стопки для «${item}» (рецепт «${id}»)`);
  }
}

/** Топливо: только предмет, который горит. Иначе цикл сжигания в sim/fuel.ts не набирает энергию и не кончается. */
function checkFuel(fuel: unknown, where: string): void {
  checkStack(fuel, where);
  const { item } = fuel as { item: string };
  if (itemDefs[item]!.fuel === undefined) fail(where, `предмет «${item}» не горит`);
}

function checkBuilding(key: string, b: unknown, nextId: number): void {
  const where = `здание ${show(key)}`;
  if (!isObject(b)) fail(where, 'ожидался объект');
  if (typeof b.type !== 'string' || !Object.hasOwn(buildings, b.type)) {
    throw new SaveError(`В сохранении есть здание «${show(b.type)}», которого нет в игре (${where}).`);
  }
  // Ключ только в каноничном виде: при ключе «01» sim не находит здание по его id.
  if (!Number.isSafeInteger(b.id) || String(b.id) !== key) fail(where, 'id не совпадает с ключом');
  if ((b.id as number) < 1 || (b.id as number) >= nextId) fail(where, 'id вне выданных номеров');
  for (const f of ['x', 'y', 'progress'] as const) {
    if (!Number.isFinite(b[f])) fail(where, `неверное поле ${f}`);
  }
  if (![0, 1, 2, 3].includes(b.dir as number)) fail(where, 'неверное направление');
  if (b.output !== null) checkStack(b.output, `${where}.output`);
  // Вход крафтера хранит стек на ингредиент, в том числе пустой (после старта цикла).
  const isLab = buildings[b.type as keyof typeof buildings].behavior === 'lab';
  if (b.input !== undefined) checkStacks(b.input, `${where}.input`, true, isLab ? labRefund : noExtra);
  if (b.slots !== undefined) checkStacks(b.slots, `${where}.slots`);
  if (b.fuel !== undefined) checkFuel(b.fuel, `${where}.fuel`);
  if (b.filter !== undefined) checkItem(b.filter, `${where}.filter`);
  if (b.burn !== undefined && (!Number.isInteger(b.burn) || (b.burn as number) < 0)) fail(where, 'неверное поле burn');
  if (b.recipe !== undefined && (typeof b.recipe !== 'string' || !Object.hasOwn(recipes, b.recipe))) {
    fail(where, `неизвестный рецепт «${show(b.recipe)}»`);
  }
  if (b.recipe !== undefined && recipes[b.recipe as keyof typeof recipes].madeIn !== b.type) {
    fail(where, `рецепт «${String(b.recipe)}» не делается в этом здании`);
  }
  // У лаборатории вход — ячейки пакетов без рецепта, а идущая единица — поле unit (TASK-59).
  if (isLab) checkLab(b, where);
  else checkCrafterInput(b, where);
  if (b.underground !== undefined && b.underground !== 'in' && b.underground !== 'out') fail(where, 'неверное поле underground');
  if (b.belt !== undefined) {
    if (!Array.isArray(b.belt)) fail(where, 'belt: ожидался список');
    b.belt.forEach((it: unknown, i) => {
      if (!isObject(it) || !Number.isFinite(it.pos)) fail(where, `belt[${i}]: неверный предмет`);
      checkItem(it.item, `${where}.belt[${i}]`);
    });
  }
}

/**
 * Здания и карта согласованы: каждое здание целиком на карте, отпечатки не пересекаются, а occupancy
 * хранит ровно их. Поэтому зданий не больше, чем клеток. Предполагает, что карта и здания уже проверены.
 */
function checkPlacement(map: SimState['map'], placed: SimState['buildings']): void {
  const { width, height, occupancy } = map;
  const expected = new Array<number>(width * height).fill(0);
  for (const b of Object.values(placed)) {
    const where = `здание ${b.id}`;
    const [w, h] = footprintSize(buildings[b.type as keyof typeof buildings].size, b.dir as Dir);
    if (!Number.isInteger(b.x) || !Number.isInteger(b.y) || b.x < 0 || b.y < 0 || b.x + w > width || b.y + h > height) {
      fail(where, 'стоит вне карты');
    }
    for (let y = b.y; y < b.y + h; y++) {
      for (let x = b.x; x < b.x + w; x++) {
        const i = y * width + x;
        if (expected[i] !== 0) fail(where, `стоит на здании ${expected[i]}`);
        expected[i] = b.id;
      }
    }
  }
  const wrong = expected.findIndex((id, i) => occupancy[i] !== id);
  if (wrong >= 0) fail('карта.occupancy', `клетка ${wrong} не совпадает со зданиями`);
}

function checkMining(mining: unknown): void {
  if (mining === null) return;
  if (!isObject(mining)) fail('добыча', 'ожидался объект или null');
  for (const f of ['x', 'y', 'progress'] as const) {
    if (!Number.isInteger(mining[f]) || (mining[f] as number) < 0) fail('добыча', `неверное поле ${f}`);
  }
}

function checkCraftQueue(queue: unknown): void {
  if (!Array.isArray(queue)) fail('очередь крафта', 'ожидался список');
  queue.forEach((job: unknown, i) => {
    const where = `очередь крафта[${i}]`;
    if (!isObject(job)) fail(where, 'ожидался объект');
    if (typeof job.recipe !== 'string' || !Object.hasOwn(recipes, job.recipe)) {
      fail(where, `неизвестный рецепт «${show(job.recipe)}»`);
    }
    const def = recipes[job.recipe as keyof typeof recipes];
    if (def.madeIn !== 'assembler') fail(where, 'рецепт нельзя делать руками');
    const { progress } = job;
    if (!Number.isInteger(progress) || (progress as number) < 0 || (progress as number) > def.ticks) {
      fail(where, 'неверный прогресс');
    }
  });
}

/** Проверяет форму разобранного JSON и ссылки на content; при ошибке бросает SaveError. */
export function validateState(state: unknown): SimState {
  if (!isObject(state)) fail('состояние', 'ожидался объект');
  for (const f of ['tick', 'rng'] as const) {
    if (!Number.isInteger(state[f])) fail('состояние', `неверное поле ${f}`);
  }
  // Номер следующего здания растёт на 1, поэтому он обязан быть точным целым.
  if (!Number.isSafeInteger(state.nextId) || (state.nextId as number) < 1) fail('состояние', 'неверное поле nextId');
  if (!isObject(state.counters)) fail('состояние', 'неверное поле counters');
  checkMap(state.map);
  if (!isObject(state.buildings)) fail('состояние', 'неверное поле buildings');
  for (const [key, b] of Object.entries(state.buildings)) checkBuilding(key, b, state.nextId as number);
  checkPlacement(state.map as SimState['map'], state.buildings as SimState['buildings']);
  checkStacks(state.inventory, 'инвентарь');
  checkMining(state.mining);
  checkCraftQueue(state.craftQueue);
  checkResearch(state.research);
  // События живут один тик и в сейве не нужны: содержимое отбрасываем.
  if (!Array.isArray(state.events)) fail('состояние', 'поле events: ожидался список');
  state.events = [];
  return state as unknown as SimState;
}
