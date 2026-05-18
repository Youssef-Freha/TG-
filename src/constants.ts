/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const PROJECT_ITEMS_LIST = [
  "بند تأسيس السباكة",
  "بند تأسيس الكهرباء",
  "بند تأسيس المحارة",
  "بند ملو المحارة",
  "بند العزل",
  "بند السيراميك",
  "بند تأسيس الفريون",
  "بند الجبسنبورد",
  "بند الدهانات",
  "بند تركيب الالوميتال BUVC",
  "بند الأبواب",
  "بند تشطيب الكهرباء",
  "بند التشطيب الصحي",
  "تسليم الوحدة"
];

export type ProjectStatus = "لم يتم البدأ بعد" | "قيد التنفيذ" | "تم بنجاح";

export interface ProjectItem {
  id: string;
  name: string;
  status: ProjectStatus;
  expectedEndDate?: string;
  actualEndDate?: string;
  photos: string[];
  order: number;
}

export interface Project {
  id: string;
  clientName: string;
  clientEmail: string;
  buildingNumber: string;
  unitNumber: string;
  area: string;
  packageType: string;
  createdAt: any;
}

export interface AppUser {
  uid: string;
  email: string;
  role: "admin" | "client";
  name: string;
  projectId?: string;
}
