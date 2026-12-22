import { useMemo, useRef, useState, type FormEvent } from 'react';
import { DiagramCanvas, type DiagramNode, type DiagramEdge } from '@tverderesi/tessellate/diagram-canvas';
import { Button } from '@tverderesi/tessellate/button';
import { addLink, addPerson, movePerson, removePerson, type Genogram, type Kind } from './model';
import { loadGraph, saveGraph } from './storage';

export function GenogramEditor() {
  const [initial] = useState(loadGraph);
  const [graph,setGraph] = useState(initial.graph);
  const latest = useRef(graph);
  const [status,setStatus] = useState('');
  const [error,setError] = useState('');
  const [name,setName] = useState('');
  const [from,setFrom] = useState('');
  const [to,setTo] = useState('');
  const [kind,setKind] = useState<Kind>('parent');
  const [selected,setSelected] = useState('');
  const [confirmRemove,setConfirmRemove] = useState(false);
  const person = graph.people.find(p => p.id === selected);

  const nodes: DiagramNode[] = useMemo(() => graph.people.map(p => ({
    id:p.id, position:{x:p.x,y:p.y}, data:{label:p.name}, selected:p.id === selected
  })), [graph.people,selected]);
  const edges: DiagramEdge[] = useMemo(() => graph.links.map(l => ({
    id: JSON.stringify([l.kind,l.from,l.to]), source:l.from, target:l.to,
    label: l.kind === 'parent' ? 'Parent of' : 'Partner',
    className: l.kind === 'partner' ? 'partner-line' : 'parent-line',
  })), [graph.links]);

  function select(id: string) { setSelected(id); setConfirmRemove(false); }

  function commit(update: (g: Genogram) => Genogram, message: string) {
    setError('');
    if (initial.blocked) return false;
    try {
      const next = update(latest.current);
      if (next !== latest.current) {
        saveGraph(next);
        latest.current = next;
        setGraph(next);
      }
      if (message) setStatus(message);
      return true;
    } catch (err) {
      setStatus('');
      setError(err instanceof DOMException ? 'Could not save in this browser. No change was applied.' : err instanceof Error ? err.message : 'Could not apply this change.');
      return false;
    }
  }
  function add(e: FormEvent) {
    e.preventDefault();
    if (commit(g => addPerson(g, crypto.randomUUID(), name), 'Person added.')) setName('');
  }
  function link(e: FormEvent) {
    e.preventDefault();
    if (commit(g => addLink(g,from,to,kind), 'Relationship added.')) setTo('');
  }

  return (
    <main>
      <header><p className="eyebrow">Family mapping workspace</p><h1>Genograms</h1><p>Map people and the relationships between them.</p><span className="privacy">Saved in this browser only</span></header>
      {initial.blocked && <p role="alert" className="error">The saved diagram couldn’t be read. Editing is disabled so the existing data isn’t overwritten.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="workspace">
        <section className="board" aria-labelledby="diagram-title">
          <div className="board-heading"><h2 id="diagram-title">Family diagram</h2><span>{graph.people.length} {graph.people.length === 1 ? 'person' : 'people'}</span></div>
          <DiagramCanvas label="Family diagram canvas" height={510} nodes={nodes} edges={edges}
            emptyText="Add a person to start your diagram." readOnly={initial.blocked}
            onSelectNode={select}
            onNodesChange={changes => {
              const positions = changes.filter(c => c.type === "position");
              const selection = changes.filter(c => c.type === "select");
              const focused = selection.find(c => c.selected);
              if (focused && focused.id !== selected) select(focused.id);
              else if (!focused && selection.some(c => c.id === selected && !c.selected)) select('');
              if (positions.length) commit(g => {
                let result = g;
                for (const change of positions) if (change.position) result = movePerson(result,change.id,change.position.x,change.position.y);
                return result;
              },'');
            }}
            onConnect={c => commit(g => addLink(g,c.source,c.target,kind),'Relationship added.')} />
        </section>
        <aside aria-label="Edit genogram">
          <form onSubmit={add}><h2>Add a person</h2><label htmlFor="name">Display name</label><input id="name" required maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Maya" disabled={initial.blocked}/><Button type="submit" disabled={initial.blocked}>Add person</Button></form>
          <form onSubmit={link}><h2>Add a relationship</h2><label htmlFor="kind">Relationship</label><select id="kind" value={kind} onChange={e=>setKind(e.target.value as Kind)}><option value="parent">Parent of</option><option value="partner">Partner of</option></select>
            <label htmlFor="from">{kind === 'parent' ? 'Parent' : 'First partner'}</label><select id="from" required value={from} onChange={e=>setFrom(e.target.value)}><option value="">Choose a person</option>{graph.people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <label htmlFor="to">{kind === 'parent' ? 'Child' : 'Second partner'}</label><select id="to" required value={to} onChange={e=>setTo(e.target.value)}><option value="">Choose a person</option>{graph.people.filter(p=>p.id!==from).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <Button type="submit" intent="outline" disabled={initial.blocked || graph.people.length < 2}>Connect people</Button>
          </form>
          <section className="details"><h2>People</h2>{graph.people.length === 0 ? <p>No people added yet.</p> : <ul>{graph.people.map(p=><li key={p.id}><button className="person" type="button" aria-pressed={selected===p.id} onClick={()=>select(p.id)}>{p.name}</button></li>)}</ul>}
            {person && !initial.blocked && (confirmRemove ? <div className="confirm"><p>Remove {person.name} and their connections?</p><Button intent="destructive" onClick={()=>{
              if (commit(g=>removePerson(g,person.id),'Person removed.')) {select(''); if(from===person.id)setFrom('');if(to===person.id)setTo('');}
            }}>Confirm removal</Button><Button intent="outline" onClick={()=>setConfirmRemove(false)}>Keep person</Button></div> : <Button intent="outline" onClick={()=>setConfirmRemove(true)}>Remove selected person</Button>)}
          </section>
        </aside>
      </div>
      <p role="status" className="save-status">{status}</p>
    </main>
  );
}
