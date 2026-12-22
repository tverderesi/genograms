export type Person = { id: string; name: string; x: number; y: number };
export type Kind = 'parent' | 'partner';
export type Link = { from: string; to: string; kind: Kind };
export type Genogram = { version: 1; people: Person[]; links: Link[] };
export const emptyGenogram = (): Genogram => ({version: 1, people: [], links: []});

export function addPerson(graph: Genogram, id: string, name: string): Genogram {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 80) throw Error('Enter a name between 1 and 80 characters.');
  if (!id || graph.people.some(p => p.id === id)) throw Error('Person ID is not unique.');
  const i = graph.people.length;
  return {...graph, people: [...graph.people, {id, name: trimmed, x: 80 + (i % 3) * 235, y: 75 + Math.floor(i / 3) * 120}]};
}

export function movePerson(graph: Genogram, id: string, x: number, y: number): Genogram {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return graph;
  const p = graph.people.find(p => p.id === id);
  if (!p || (p.x === x && p.y === y)) return graph;
  return {...graph, people: graph.people.map(p => p.id === id ? {...p, x, y} : p)};
}

export function addLink(graph: Genogram, from: string, to: string, kind: Kind): Genogram {
  if (!from || !to || from === to || ![from, to].every(id => graph.people.some(p => p.id === id))) throw Error('Choose two different people.');
  if (kind !== 'parent' && kind !== 'partner') throw Error('Unknown relationship.');
  if (graph.links.some(l => l.kind === kind && ((l.from === from && l.to === to) || (kind === 'partner' && l.from === to && l.to === from)))) throw Error('That relationship already exists.');
  if (kind === 'parent') {
    const seen = new Set<string>();
    const nodes = [to];
    while (nodes.length) {
      const id = nodes.pop()!;
      if (id === from) throw Error('A person cannot be their own ancestor.');
      if (seen.has(id)) continue;
      seen.add(id);
      for (const l of graph.links) if (l.kind === 'parent' && l.from === id) nodes.push(l.to);
    }
  }
  return {...graph, links: [...graph.links, {from,to,kind}]};
}

export function removePerson(graph: Genogram, id: string): Genogram {
  return {...graph, people: graph.people.filter(p => p.id !== id), links: graph.links.filter(l => l.from !== id && l.to !== id)};
}

const object = (v: unknown): Record<string, unknown> => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw Error('Invalid saved genogram.');
  return v as Record<string, unknown>;
};

export function decode(raw: string): Genogram {
  const {version,people,links} = object(JSON.parse(raw));
  if (version !== 1 || !Array.isArray(people) || !Array.isArray(links)) throw Error('Invalid saved genogram.');
  let graph = emptyGenogram();
  for (const entry of people) {
    const {id,name,x,y} = object(entry);
    if (typeof id !== 'string' || typeof name !== 'string' || typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) throw Error('Invalid saved person.');
    graph = movePerson(addPerson(graph,id,name),id,x,y);
  }
  for (const entry of links) {
    const {from,to,kind} = object(entry);
    if (typeof from !== 'string' || typeof to !== 'string' || (kind !== 'parent' && kind !== 'partner')) throw Error('Invalid saved relationship.');
    graph = addLink(graph,from,to,kind);
  }
  return graph;
}
