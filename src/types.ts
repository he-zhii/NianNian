export interface User {
  id: string;
  name?: string;
  role: 'admin' | 'coach';
}

export interface Script {
  id: string;
  title: string;
  content: string;
  owner_id?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Preferences {
  fontSize: number;
  speed: number;
  lineStyle: 'SOLID' | 'GRADIENT' | 'DASHED';
  mode: 'scroll' | 'page';
  theme: 'classic' | 'paper' | 'amber';
}

export type AppState = 'LOGIN' | 'ADMIN' | 'LIST' | 'EDITOR' | 'PROMPTER';
