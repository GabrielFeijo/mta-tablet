import type { CitizenDossier, NearbyCitizen, TabletSession } from '@/types/tablet';

const MOCK_SESSION: TabletSession = {
  officer: {
    charId: 101,
    name: 'Del. Gabriel_Feijo',
    isLeader: true,
    canRelease: true,
    rankLabel: 'Comando / Polícia',
  },
  penalCode: [
    { code: 'Art. 155', title: 'Furto qualificado', minutes: 20, defaultFine: 3500 },
    { code: 'Art. 157', title: 'Roubo a mão armada', minutes: 45, defaultFine: 8000 },
    { code: 'Art. 33', title: 'Tráfico de entorpecentes', minutes: 40, defaultFine: 7500 },
    { code: 'Art. 14', title: 'Porte ilegal de arma de fogo', minutes: 35, defaultFine: 6000 },
    { code: 'Art. 329', title: 'Resistência / fuga à prisão', minutes: 25, defaultFine: 4500 },
    { code: 'Art. 331', title: 'Desacato a autoridade', minutes: 15, defaultFine: 2500 },
    { code: 'Art. 308', title: 'Racha clandestino em via pública', minutes: 30, defaultFine: 9000 },
    { code: 'Art. 121', title: 'Homicídio doloso', minutes: 75, defaultFine: 15000 },
  ],
  config: {
    brandTitle: 'Terminal Policial',
    brandSubtitle: 'Copom • Garage Night',
    nearbyRadiusMeters: 15,
    allowIssueFine: true,
    minFineAmount: 100,
    maxFineAmount: 250000,
    defaultPlate: 'SEM-PLACA',
    minArrestMinutes: 1,
    maxArrestMinutes: 999,
    vipDiscountFactor: 0.5,
  },
};

const MOCK_DOSSIERS: Record<number, CitizenDossier> = {
  1: {
    citizen: {
      id: 1,
      name: 'Rafa_R34',
      online: true,
      job: 'Piloto Clandestino',
      vehiclesCount: 3,
      hasDriverLicense: true,
      hasWeaponLicense: false,
      isVip: false,
      custodyStatus: 'free',
      jailMinutesRemaining: 0,
      jailReason: '',
    },
    rg: {
      documentNumber: 'RG-408.219-LS',
      issueDate: '12/04/2025',
      lastRecord: '2026-12-06 18:10:00',
      gender: 'Masculino',
      nationality: 'Brasileiro',
      city: 'Los Santos',
      playedMinutes: 2840,
    },
    vehicles: [
      {
        id: 412,
        model: 562,
        realName: 'Nissan Skyline R34',
        plate: 'R34-9981',
        estimatedValue: 38500,
        rgb: [36, 40, 48],
      },
      {
        id: 489,
        model: 603,
        realName: 'Nissan GTR R35',
        plate: 'GTR-0372',
        estimatedValue: 64000,
        rgb: [217, 72, 47],
      },
      {
        id: 517,
        model: 522,
        realName: 'Kawasaki Ninja ZX-10R',
        plate: 'KAW-4410',
        estimatedValue: 18500,
        rgb: [200, 164, 85],
      },
    ],
    fines: [
      {
        id: 904,
        issuer: 'RADAR',
        ownerId: 1,
        citizenName: 'Rafa_R34',
        reason: 'Passou a 198 km/h no radar da Mulholland Intersection',
        plate: 'R34-9981',
        amount: 4800,
      },
      {
        id: 871,
        issuer: 'Del. Gabriel_Feijo',
        ownerId: 1,
        citizenName: 'Rafa_R34',
        reason: 'Art. 308 — Participação em racha clandestino em Market',
        plate: 'GTR-0372',
        amount: 9000,
      },
    ],
    records: [
      {
        id: 52,
        userId: 1,
        prisonTime: 30,
        articles: 'Art. 308, Art. 329',
        description: 'Fuga em alta velocidade pelas docas de Los Santos durante abordagem do COPOM.',
        officer: 'Del. Gabriel_Feijo',
        citizenName: 'Rafa_R34',
      },
      {
        id: 39,
        userId: 1,
        prisonTime: 15,
        articles: 'Art. 331',
        description: 'Desacato durante blitz preventiva na Pershing Square.',
        officer: 'Sgt. Oliveira',
        citizenName: 'Rafa_R34',
      },
    ],
  },
  14: {
    citizen: {
      id: 14,
      name: 'Vini_Apex',
      online: true,
      job: 'Mecânico Chefe',
      vehiclesCount: 1,
      hasDriverLicense: true,
      hasWeaponLicense: true,
      isVip: true,
      custodyStatus: 'admin_jail',
      jailMinutesRemaining: 18,
      jailReason: 'Art. 14 — Porte ilegal sem registro ativo',
    },
    rg: {
      documentNumber: 'RG-771.094-LS',
      issueDate: '03/08/2025',
      lastRecord: '2026-12-06 17:42:00',
      gender: 'Masculino',
      nationality: 'Brasileiro',
      city: 'Los Santos',
      playedMinutes: 4120,
    },
    vehicles: [
      {
        id: 601,
        model: 541,
        realName: 'Audi R8 V10',
        plate: 'APX-1010',
        estimatedValue: 79000,
        rgb: [236, 232, 220],
      },
    ],
    fines: [
      {
        id: 912,
        issuer: 'Sgt. Oliveira',
        ownerId: 14,
        citizenName: 'Vini_Apex',
        reason: 'Estacionamento irregular bloqueando saída da garagem DP',
        plate: 'APX-1010',
        amount: 1200,
      },
    ],
    records: [
      {
        id: 64,
        userId: 14,
        prisonTime: 18,
        articles: 'Art. 14',
        description: 'Apreensão preventiva por porte irregular em blitz noturna (Redução VIP aplicada).',
        officer: 'Del. Gabriel_Feijo',
        citizenName: 'Vini_Apex',
      },
    ],
  },
  27: {
    citizen: {
      id: 27,
      name: 'Mariana_Silva',
      online: false,
      job: 'Médica SAMU',
      vehiclesCount: 1,
      hasDriverLicense: true,
      hasWeaponLicense: false,
      isVip: false,
      custodyStatus: 'free',
      jailMinutesRemaining: 0,
      jailReason: '',
    },
    rg: {
      documentNumber: 'RG-209.553-LS',
      issueDate: '21/01/2026',
      lastRecord: '2026-12-05 22:15:00',
      gender: 'Feminino',
      nationality: 'Brasileiro',
      city: 'Los Santos',
      playedMinutes: 1940,
    },
    vehicles: [
      {
        id: 720,
        model: 411,
        realName: 'Honda Civic Type R',
        plate: 'MED-2026',
        estimatedValue: 26500,
        rgb: [22, 23, 26],
      },
    ],
    fines: [],
    records: [],
  },
};

const MOCK_NEARBY: NearbyCitizen[] = [
  {
    charId: 1,
    name: 'Rafa_R34',
    distance: 4,
    isHandcuffed: false,
    custodyStatus: 'free',
    vehiclePlate: 'R34-9981',
  },
  {
    charId: 14,
    name: 'Vini_Apex',
    distance: 7,
    isHandcuffed: true,
    custodyStatus: 'admin_jail',
    vehiclePlate: null,
  },
];

let activeCitizenId: number | null = 1;
let fineSeq = 950;
let recordSeq = 70;

function emitMock(type: string, data: unknown): void {
  window.mtaReceiveData?.({ type, data } as never);
}

export function handleDevBrowserFallback(action: string, payload: Record<string, unknown>): void {
  window.setTimeout(() => {
    if (action === 'uiReady' || action === 'refreshSession') {
      emitMock('session', MOCK_SESSION);
      emitMock('nearby', MOCK_NEARBY);
      if (activeCitizenId && MOCK_DOSSIERS[activeCitizenId]) {
        emitMock('dossier', structuredClone(MOCK_DOSSIERS[activeCitizenId]));
      }
      return;
    }

    if (action === 'requestNearby') {
      emitMock('nearby', [...MOCK_NEARBY]);
      return;
    }

    if (action === 'searchCitizens') {
      const q = String(payload.query || '').trim().toLowerCase();
      if (!q) {
        emitMock('feedback', { ok: false, message: 'Informe um ID numérico ou nome para consultar.' });
        return;
      }

      const numId = Number(q);
      if (Number.isInteger(numId) && numId > 0) {
        const direct = MOCK_DOSSIERS[numId];
        if (!direct) {
          emitMock('searchResults', []);
          emitMock('dossier', null);
          emitMock('feedback', { ok: false, message: `Nenhum cidadão encontrado para o ID #${numId}.` });
          return;
        }
        activeCitizenId = numId;
        emitMock('searchResults', [structuredClone(direct.citizen)]);
        emitMock('dossier', structuredClone(direct));
        return;
      }

      const matches = Object.values(MOCK_DOSSIERS)
        .filter((d) => d.citizen.name.toLowerCase().includes(q))
        .map((d) => structuredClone(d.citizen));
      emitMock('searchResults', matches);
      if (matches.length === 1) {
        activeCitizenId = matches[0].id;
        emitMock('dossier', structuredClone(MOCK_DOSSIERS[matches[0].id]));
      } else if (matches.length === 0) {
        emitMock('feedback', { ok: false, message: 'Nenhum registro localizado para esta pesquisa.' });
      }
      return;
    }

    if (action === 'loadDossier') {
      const charId = Number(payload.charId);
      const found = MOCK_DOSSIERS[charId];
      if (!found) {
        emitMock('feedback', { ok: false, message: 'Dossiê não encontrado no banco.' });
        return;
      }
      activeCitizenId = charId;
      emitMock('dossier', structuredClone(found));
      return;
    }

    if (action === 'issueFine') {
      const charId = Number(payload.charId);
      const amount = Math.floor(Number(payload.amount) || 0);
      const plate = String(payload.plate || 'SEM-PLACA');
      const reason = String(payload.reason || '').trim();
      const target = MOCK_DOSSIERS[charId];
      if (!target || amount < 100 || !reason) {
        emitMock('feedback', { ok: false, message: 'Dados inválidos para emissão de multa.' });
        return;
      }
      fineSeq += 1;
      target.fines.unshift({
        id: fineSeq,
        issuer: MOCK_SESSION.officer.name,
        ownerId: charId,
        citizenName: target.citizen.name,
        reason,
        plate,
        amount,
      });
      emitMock('dossier', structuredClone(target));
      emitMock('feedback', {
        ok: true,
        action: 'issueFine',
        message: `Autuação de R$ ${amount.toLocaleString('pt-BR')} emitida para ${target.citizen.name}.`,
      });
      return;
    }

    if (action === 'arrestCitizen') {
      const charId = Number(payload.charId);
      const rawMinutes = Math.floor(Number(payload.minutes) || 0);
      const articles = String(payload.articles || '').trim();
      const description = String(payload.description || '').trim();
      const target = MOCK_DOSSIERS[charId];
      if (!target || rawMinutes <= 0 || !articles || !description) {
        emitMock('feedback', { ok: false, message: 'Preencha tempo, artigos e descrição válidos.' });
        return;
      }
      const applied = target.citizen.isVip ? Math.max(1, Math.floor(rawMinutes * 0.5)) : rawMinutes;
      target.citizen.custodyStatus = 'admin_jail';
      target.citizen.jailMinutesRemaining = applied;
      target.citizen.jailReason = `${articles} — ${description}`;
      recordSeq += 1;
      target.records.unshift({
        id: recordSeq,
        userId: charId,
        prisonTime: applied,
        articles,
        description,
        officer: MOCK_SESSION.officer.name,
        citizenName: target.citizen.name,
      });
      emitMock('dossier', structuredClone(target));
      emitMock('feedback', {
        ok: true,
        action: 'arrestCitizen',
        message: `${target.citizen.name} recolhido por ${applied} min.`,
      });
      return;
    }

    if (action === 'releaseCitizen') {
      const charId = Number(payload.charId);
      const target = MOCK_DOSSIERS[charId];
      if (!target) return;
      target.citizen.custodyStatus = 'free';
      target.citizen.jailMinutesRemaining = 0;
      target.citizen.jailReason = '';
      emitMock('dossier', structuredClone(target));
      emitMock('feedback', {
        ok: true,
        action: 'releaseCitizen',
        message: `Alvará de soltura cumprido para ${target.citizen.name}.`,
      });
      return;
    }

    if (action === 'closeTablet') {
      emitMock('feedback', { ok: true, message: 'No jogo o terminal é fechado aqui.' });
    }
  }, 60);
}
