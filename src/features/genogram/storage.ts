import {decode, emptyGenogram, type Genogram} from './model';
const key = 'genograms.v1';

export function loadGraph(): {graph: Genogram; blocked: boolean} {
  try {
    const value = localStorage.getItem(key);
    return {graph: value === null ? emptyGenogram() : decode(value), blocked: false};
  } catch {
    return {graph: emptyGenogram(), blocked: true};
  }
}

export function saveGraph(graph: Genogram) {
  localStorage.setItem(key, JSON.stringify(graph));
}
