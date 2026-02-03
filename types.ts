
export interface Contact {
  id: string;
  name: string;
  phone: string;
  assigned: boolean;
  assignedTo: string;
  assignedAt?: number;
  timestamp: number;
}

export interface AppStats {
  total: number;
  assigned: number;
  remaining: number;
}

export type AdminTab = 'paste' | 'sheet' | 'csv' | 'text' | 'codes';

export interface UploadStatus {
  message: string;
  type: 'success' | 'error' | 'info' | '';
}
