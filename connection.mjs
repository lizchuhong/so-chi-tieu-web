import {connector,folder} from './snapshots.mjs?r=250580d1b3d68ace0363';
export const enabled=typeof window.showDirectoryPicker==='function';
export const provider='thư mục';
export const {enableSync,receiveBook}=connector(folder);
