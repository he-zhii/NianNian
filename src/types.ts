export interface Script {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface Preferences {
  fontSize: number;
  speed: number;
  lineStyle: 'SOLID' | 'GRADIENT' | 'DASHED';
}

export type AppState = 'LIST' | 'EDITOR' | 'PROMPTER';
