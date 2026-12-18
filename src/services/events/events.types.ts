import type { IController } from '../controller/controller.types';

export interface IEvent {
  _id: string;
  name: string;
  description: string;
  url: string;
  bannerUrl: string;
  eventStart: Date | string; // ISO date
  eventEnd: Date | string; // ISO date
  requiresEventEndorsement: boolean;
  positions: Array<IPosition>;
  signups: Array<ISignup>;
}

export interface IEventArchive {
  amount: number;
  events: Array<IEvent>;
}

export interface IPosition {
  _id: string;
  pos: string;
  type: 'CTR' | 'APP' | 'DEP' | 'TWR' | 'GND' | 'DEL';
  code: string;
  createdAt: string; // ISO date
  updatedAt: string; // ISO date
  user: IController | null;
  // `null` clears an assignment; the Unassigned option selects it.
  takenBy?: number | null;
}

export interface ISignup {
  _id: string;
  cid: number;
  requests: Array<string>;
  user: IController;
  createdAt: string; // ISO date
  updatedAt: string; // ISO date
}

export interface IPositions extends IEvent {
  positions: Array<IPosition>;
  signups: Array<ISignup>;
  open: boolean;
  submitted: boolean;
}
