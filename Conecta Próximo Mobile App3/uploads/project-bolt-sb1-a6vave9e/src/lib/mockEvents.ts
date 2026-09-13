// DEMO DATA ONLY.
//
// This file exists solely so the redesigned "Grupos" (rolês/eventos) tab has
// something to render before real rows exist in the `events` table (writes
// to `events` are not yet exposed to clients — see the migration notes).
//
// It is NEVER used as a substitute for real location or user data, and it
// never overwrites or merges with results from `getNearbyEvents`. The UI
// only falls back to this list — clearly labeled "dados de demonstração" —
// when the real query succeeds but returns zero events. Delete this file
// once the app has real event rows and/or a creation flow.
//
// lat/lng below are fake, hardcoded map-pin positions used ONLY to render
// demo pins on the Grupos map when there is nothing real to show yet.
// They never come from the backend and are always rendered as visually
// distinct "DEMO" pins — never mixed with or mistaken for real event pins.
import type { LocalEvent } from '@/types';

const now = Date.now();
const inHours = (h: number) => new Date(now + h * 3600000).toISOString();

export const demoEvents: LocalEvent[] = [
  {
    id: 'demo-1',
    title: 'Happy Hour na Vila',
    description: 'Cerveja artesanal, música ao vivo e um papo bom para começar o fim de semana.',
    coverImageUrl: '',
    category: 'Social',
    startsAt: inHours(3),
    endsAt: inHours(7),
    venueName: 'Bar do Zé',
    neighborhood: 'Vila Madalena',
    city: 'São Paulo',
    isFree: false,
    distanceMeters: 350,
    lat: -23.5555,
    lng: -46.6900,
  },
  {
    id: 'demo-2',
    title: 'Feira Criativa',
    description: 'Artesanato, brechó e comida de rua de produtores locais.',
    coverImageUrl: '',
    category: 'Comunidade',
    startsAt: inHours(20),
    endsAt: inHours(28),
    venueName: 'Praça Benedito Calixto',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    isFree: true,
    distanceMeters: 900,
    lat: -23.5615,
    lng: -46.6870,
  },
  {
    id: 'demo-3',
    title: 'Encontro de Fotografia',
    description: 'Saída fotográfica pelo bairro seguida de troca de fotos e dicas.',
    coverImageUrl: '',
    category: 'Fotografia',
    startsAt: inHours(30),
    endsAt: inHours(33),
    venueName: 'Estação Vila Madalena',
    neighborhood: 'Vila Madalena',
    city: 'São Paulo',
    isFree: true,
    distanceMeters: 480,
    lat: -23.5540,
    lng: -46.6915,
  },
  {
    id: 'demo-4',
    title: 'Rolê de Games',
    description: 'Torneio casual de Smash e Valorant. Leve seu controle!',
    coverImageUrl: '',
    category: 'Games',
    startsAt: inHours(5),
    endsAt: inHours(9),
    venueName: 'LAN House Fliperama',
    neighborhood: 'Consolação',
    city: 'São Paulo',
    isFree: false,
    distanceMeters: 2100,
    lat: -23.5595,
    lng: -46.6620,
  },
  {
    id: 'demo-5',
    title: 'Pedal de Domingo',
    description: 'Pedal tranquilo de 15km com parada para café no meio do caminho.',
    coverImageUrl: '',
    category: 'Esporte',
    startsAt: inHours(48),
    endsAt: inHours(51),
    venueName: 'Ciclovia Faria Lima',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    isFree: true,
    distanceMeters: 1300,
    lat: -23.5680,
    lng: -46.6845,
  },
  {
    id: 'demo-6',
    title: 'Cinema ao Ar Livre',
    description: 'Sessão gratuita com clássico do cinema nacional. Leve sua manta.',
    coverImageUrl: '',
    category: 'Cultura',
    startsAt: inHours(26),
    endsAt: inHours(29),
    venueName: 'Parque Augusta',
    neighborhood: 'Consolação',
    city: 'São Paulo',
    isFree: true,
    distanceMeters: 1600,
    lat: -23.5480,
    lng: -46.6580,
  },
  {
    id: 'demo-7',
    title: 'Workshop de Música',
    description: 'Introdução a produção musical no computador, para todos os níveis.',
    coverImageUrl: '',
    category: 'Música',
    startsAt: inHours(72),
    endsAt: inHours(75),
    venueName: 'Estúdio Baixo Volume',
    neighborhood: 'Santa Cecília',
    city: 'São Paulo',
    isFree: false,
    distanceMeters: 2600,
    lat: -23.5390,
    lng: -46.6480,
  },
  {
    id: 'demo-8',
    title: 'Food Park',
    description: 'Food trucks, música e área kids até o fim da tarde.',
    coverImageUrl: '',
    category: 'Gastronomia',
    startsAt: inHours(4),
    endsAt: inHours(10),
    venueName: 'Largo da Batata',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    isFree: true,
    distanceMeters: 700,
    lat: -23.5670,
    lng: -46.6910,
  },
];
