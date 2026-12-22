import {createRoot} from 'react-dom/client';
import {GenogramEditor} from './features/genogram/Editor';
import '@tverderesi/tessellate/styles/button.css';
import '@tverderesi/tessellate/styles/diagram-canvas.css';
import './styles.css';

createRoot(document.getElementById('root')!).render(<GenogramEditor />);
