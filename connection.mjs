import {connector,folder} from './snapshots.mjs?r=f66340658be19b560e30';
export const enabled=typeof window.showDirectoryPicker==='function';
export const provider='thư mục';
export const {enableSync,receiveBook}=connector(folder);
