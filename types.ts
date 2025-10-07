
export interface Vulnerability {
  name: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | string;
  url: string;
  parameter: string;
  description: string;
  poc: string;
  remediation: string;
}

export type ScanStatus = 'idle' | 'loading' | 'success' | 'error';
