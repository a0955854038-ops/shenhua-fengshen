// 共用 GLB 載入：url 可為 data URL、一般網址或 .glb.json
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { fetchBuffer } from './binary.js';
let loader = null;
export async function loadGLB(url) { loader = loader || new GLTFLoader(); return loader.parseAsync(await fetchBuffer(url), ''); }
