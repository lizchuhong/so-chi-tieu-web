import {connector,folder} from './snapshots.mjs?r=31595cd3f1653949c962';
export const enabled=typeof window.showDirectoryPicker==='function';
export const provider='thư mục';
export const {enableSync,receiveBook}=connector(folder);
