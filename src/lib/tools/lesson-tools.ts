import { schulungAnfragen } from './schulung-anfragen/tool.js';
import { schulungDatenpanne } from './schulung-datenpanne/tool.js';
import { schulungGrundlagen } from './schulung-grundlagen/tool.js';
import { schulungKi } from './schulung-ki/tool.js';

/**
 * the training modules, in the order a session of several presents them:
 * the basics first, the AI module last. The registry and the
 * Schulungsnachweis read them from here; this module imports neither, so
 * neither import goes in a circle.
 */
export const lessonTools = [schulungGrundlagen, schulungAnfragen, schulungDatenpanne, schulungKi];
