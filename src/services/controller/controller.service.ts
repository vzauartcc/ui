import { zauApi } from '@/utils/api';
import type {
  IActionLogResponse,
  ICertification,
  IController,
  IControllersResponse,
  IControllerStats,
  ILeaveOfAbsence,
  IOwnVisitingStatus,
  IRole,
  IStaff,
  IVisitApplication,
} from './controller.types';

export const controllerService = {
  getControllers(): Promise<IControllersResponse> {
    return zauApi.get('controller/').json();
  },
  getStaff(): Promise<IStaff> {
    return zauApi.get('controller/staff').json();
  },
  getUser(cid: string): Promise<IController> {
    return zauApi.get(`controller/${cid}`).json();
  },
  getUserActivity(cid: string): Promise<IControllerStats> {
    return zauApi.get(`controller/stats/${cid}`).json();
  },
  getTakenOperatingInitials(): Promise<Array<string>> {
    return zauApi.get('controller/oi').json();
  },
  getCertifications(): Promise<Array<ICertification>> {
    return zauApi.get('controller/certifications').json();
  },
  getRoles(): Promise<Array<IRole>> {
    return zauApi.get('controller/role').json();
  },
  updateController(
    cid: number | string,
    roleCodes: Array<string>,
    certCodes: Array<string>,
    oi: string,
  ) {
    return zauApi
      .put(`controller/${cid}`, {
        json: {
          roles: roleCodes,
          certs: certCodes,
          oi,
        },
      })
      .json();
  },
  removeController(cid: number | string, reason: string) {
    return zauApi
      .delete(`controller/${cid}`, {
        json: { reason },
      })
      .json();
  },
  getActionLog(
    page: number,
    limit: number,
    action: number,
  ): Promise<IActionLogResponse> {
    return zauApi
      .get(`controller/log?page=${page}&limit=${limit}&action=${action}`)
      .json();
  },
  getActionLogTypes(): Promise<Array<string>> {
    return zauApi.get('controller/log/types').json();
  },
  getVisitApplications(): Promise<Array<IVisitApplication>> {
    return zauApi.get('controller/visit').json();
  },
  acceptVisitApplication(id: string): Promise<{ message: string }> {
    return zauApi.patch(`controller/visit/${id}`).json();
  },
  rejectVisitApplication(id: string, reason: string) {
    return zauApi
      .delete(`controller/visit/${id}`, {
        json: { reason },
      })
      .json();
  },
  checkVisitStatus(): Promise<IOwnVisitingStatus> {
    return zauApi.get('controller/visit/status').json();
  },
  submitVisitApplication(facility: string, reason: string, email: string) {
    return zauApi
      .post('controller/visit', {
        json: { facility, reason, email },
      })
      .json();
  },
  getAbsences(): Promise<Array<ILeaveOfAbsence>> {
    return zauApi.get('controller/absence').json();
  },
  createAbsence(cid: number, endDate: Date, reason: string) {
    return zauApi
      .post('controller/absence', {
        json: {
          controller: cid,
          reason,
          expirationDate: endDate,
        },
      })
      .json();
  },
  deleteAbsence(id: string) {
    return zauApi.delete(`controller/absence/${id}`).json();
  },
};
