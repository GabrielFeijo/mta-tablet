export type TabKey = 'search' | 'nearby' | 'rg' | 'vehicles' | 'fines' | 'history' | 'prison';

export interface OfficerProfile {
  charId: number;
  name: string;
  isLeader: boolean;
  canRelease: boolean;
  rankLabel: string;
}

export interface PenalArticle {
  code: string;
  title: string;
  minutes: number;
  defaultFine: number;
}

export interface TabletConfigPayload {
  brandTitle: string;
  brandSubtitle: string;
  nearbyRadiusMeters: number;
  allowIssueFine: boolean;
  minFineAmount: number;
  maxFineAmount: number;
  defaultPlate: string;
  minArrestMinutes: number;
  maxArrestMinutes: number;
  vipDiscountFactor: number;
}

export interface TabletSession {
  officer: OfficerProfile;
  penalCode: PenalArticle[];
  config: TabletConfigPayload;
}

export interface CitizenSummary {
  id: number;
  name: string;
  online: boolean;
  job: string;
  vehiclesCount: number;
  hasDriverLicense: boolean;
  hasWeaponLicense: boolean;
  isVip: boolean;
  custodyStatus: 'free' | 'police_jail' | 'admin_jail';
  jailMinutesRemaining: number;
  jailReason: string;
}

export interface CitizenRgInfo {
  documentNumber: string;
  issueDate: string;
  lastRecord: string;
  gender: string;
  nationality: string;
  city: string;
  playedMinutes: number;
}

export interface CitizenVehicle {
  id: number;
  model: number;
  realName: string;
  plate: string;
  estimatedValue: number;
  rgb: [number, number, number];
}

export interface CitizenFine {
  id: number;
  issuer: string;
  ownerId: number;
  citizenName: string;
  reason: string;
  plate: string;
  amount: number;
}

export interface CriminalRecordEntry {
  id: number;
  userId: number;
  prisonTime: number;
  articles: string;
  description: string;
  officer: string;
  citizenName: string;
}

export interface CitizenDossier {
  citizen: CitizenSummary;
  rg: CitizenRgInfo;
  vehicles: CitizenVehicle[];
  fines: CitizenFine[];
  records: CriminalRecordEntry[];
}

export interface NearbyCitizen {
  charId: number;
  name: string;
  distance: number;
  isHandcuffed: boolean;
  custodyStatus: 'free' | 'police_jail' | 'admin_jail';
  vehiclePlate: string | null;
}

export interface ActionFeedback {
  ok: boolean;
  message: string;
  action?: string;
}
