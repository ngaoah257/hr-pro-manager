
export interface Certificate {
  id: string;
  name: string;
  serviceCode: string;
  certificateCode: string;
  trainingMode: string;
  issueDate: string;
  issuingPlace: string;
  trainingFrom: string;
  trainingTo: string;
  trainingHours: string;
  photo?: string;
  photoDriveId?: string; // ID file trên Google Drive
  scope: string;
}

export interface Employee {
  id: string;
  fullName: string;
  employeeId: string;
  gender: 'Nam' | 'Nữ' | 'Khác';
  dob: string;
  cccd: string;
  phone: string;
  position: string;
  jobTitle: string;
  qualification: string;
  department: string;
  photo?: string;
  photoDriveId?: string; // ID file trên Google Drive
  certificates: Certificate[];
  isDeleted?: boolean; // Cờ đánh dấu đã xóa (khi gộp trùng)
}

export interface AppSettings {
  photoStoragePath: string;
  certStoragePath: string;
  googleClientId: string;
  googleSpreadsheetId: string;
  googlePhotoFolderId: string;
  googleCertFolderId: string;
  isCloudSyncEnabled: boolean;
}

export type ViewType = 'dashboard' | 'list' | 'settings' | 'certificates';
