import type { IFeedbackController } from '../feedback/feedback.types';

export interface IController {
  _id: string;
  cid: number;
  fname: string;
  lname: string;
  rating: number;
  oi: string;
  member: boolean;
  vis: boolean;
  certCodes: Array<string>;
  roleCodes: Array<string>;
  avatar: string;
  joinDate: string; // ISO date
  email?: string;
  history?: Array<{
    start: string; // ISO date
    end: string; // ISO date
    reason: string;
  }>;

  // Virtuals
  name: string;
  ratingShort: string;
  ratingLong: string;
  roles: Array<IRole>;
  certifications: Array<ICertification>;
}

export interface IRole {
  _id: string;
  name: string;
  code: string;
  order: number;
  class: string;
}

export interface ICertification extends IRole {
  facility: string;
  rolledInto: Array<string>;
}

export interface IControllersResponse {
  home: Array<IController>;
  visiting: Array<IController>;
}

export interface IStaff {
  atm: IStaffPosition;
  datm: IStaffPosition;
  ta: IStaffPosition;
  ec: IStaffPosition;
  wm: IStaffPosition;
  fe: IStaffPosition;
  ins: IStaffPosition;
  ia: IStaffPosition;
  mtr: IStaffPosition;

  ft: IStaffPosition;
  wt: IStaffPosition;
  et: IStaffPosition;
  cc: IStaffPosition;
}

export interface IStaffPosition {
  name: string;
  description: string;
  code: string;
  users: Array<IFeedbackController>;
  reportsTo: string;
  class: string;
}

export interface IControllerStats {
  sessionCount: number;
  sessionAvg: number;
  activity: Array<IControllerActivity>;
}

interface IControllerActivity {
  name: string;
  month: number;
  year: number;

  del: number;
  gnd: number;
  twr: number;
  app: number;
  ctr: number;
}

export interface IActionLogResponse {
  amount: number;
  dossier: Array<IDossier>;
}

export interface IDossier {
  _id: string;
  by: number;
  affected: number;
  action: string;
  actionType: number;
  createdAt: string; // ISO Date
  updatedAt: string; // ISO Date
  userAffected?: IFeedbackController;
  userBy?: IFeedbackController;
}

export interface IVisitApplication {
  application: IVisitorApplication;

  statusChecks?: {
    visiting: boolean;
    recentlyRostered: boolean;
    hasRating: boolean;
    ratingConsolidation: boolean;
    needsBasic: boolean;
    promo: boolean;
    visitingDays: number;
    hasHome: boolean;
    ratingHours: number;
    promoDays: number;
  };
}

export interface IVisitorApplication {
  _id: string;
  cid: number;
  fname: string;
  lname: string;
  rating: string;
  email: string;
  home: string;
  reason: string;
  createdAt: string; // ISO date
  updatedAt: string; // ISO date

  // Virtuals
  user?: {
    cid: number;
    fname: string;
    lname: string;
    history: Array<{
      start: string; // ISO date
      end: string; // ISO date
      reason: string;
    }>;
  };
}

export interface IOwnVisitingStatus {
  count: number;
  status: {
    visiting: boolean;
    recentlyRostered: boolean;
    hasRating: boolean;
    ratingConsolidation: boolean;
    needsBasic: boolean;
    promo: boolean;
    visitingDays: number;
    hasHome: boolean;
    ratingHours: number;
    promoDays: number;
  };
}

export interface ILeaveOfAbsence {
  _id: string;

  controller: number;
  reason: string;
  expirationDate: string;
  createdAt: string; // ISO date
  updatedAt: string; // ISO date
  deleted: boolean;

  // Virtuals
  user?: IFeedbackController;
}
