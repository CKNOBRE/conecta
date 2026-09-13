import type {
  NearbyPerson,
  Conversation,
  Channel,
  Group,
  Advertisement,
  CurrentUser,
  Message,
} from '@/types';

const now = Date.now();
const minutesAgo = (m: number) => new Date(now - m * 60000).toISOString();

export const currentUser: CurrentUser = {
  id: 'u-current',
  displayName: 'Marina',
  username: 'marina',
  bio: 'Adoro conhecer pessoas novas. Trabalho com design e nas horas vagas jogo videogame.',
  avatarUrl:
    'https://images.pexels.com/photos/7077368/pexels-photo-7077368.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
  neighborhood: 'Vila Madalena',
  city: 'São Paulo',
  interests: ['Design', 'Games', 'Música'],
  availability: 'Aberta a conversar',
  visibility: 'visivel',
};

export const nearbyPeople: NearbyPerson[] = [
  {
    id: 'p1',
    displayName: 'Ana Clara',
    username: 'anaclara',
    neighborhood: 'Vila Madalena',
    avatarUrl:
      'https://images.pexels.com/photos/3936894/pexels-photo-3936894.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    availability: 'Aberta a conversar',
    isOnline: true,
    distanceMeters: 120,
    interests: ['Fotografia', 'Café', 'Cinema'],
    bio: 'Fotógrafa amadora. Semim de um bom café e uma boa conversa.',
    createdAt: minutesAgo(5),
  },
  {
    id: 'p2',
    displayName: 'Lucas Ferreira',
    username: 'lucasfer',
    neighborhood: 'Pinheiros',
    avatarUrl:
      'https://images.pexels.com/photos/6102841/pexels-photo-6102841.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    availability: 'Aberta a conversar',
    isOnline: true,
    distanceMeters: 350,
    interests: ['Gamers', 'Música', 'Corrida'],
    bio: 'Desenvolvedor e gamer nas horas vagas. Procurando parceiros para jogar.',
    createdAt: minutesAgo(12),
  },
  {
    id: 'p3',
    displayName: 'Beatriz Costa',
    username: 'biahcosta',
    neighborhood: 'Vila Madalena',
    avatarUrl:
      'https://images.pexels.com/photos/16160871/pexels-photo-16160871.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    availability: 'Disponível mais tarde',
    isOnline: false,
    distanceMeters: 580,
    interests: ['Design', 'Cinema', 'Música'],
    bio: 'Designer de produto. Amante de filmes independentes e vinil.',
    createdAt: minutesAgo(30),
  },
  {
    id: 'p4',
    displayName: 'Gabriel Souza',
    username: 'gabsouza',
    neighborhood: 'Rua Augusta',
    avatarUrl:
      'https://images.pexels.com/photos/16120625/pexels-photo-16120625.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    availability: 'Aberta a conversar',
    isOnline: true,
    distanceMeters: 800,
    interests: ['Programadores', 'Cinema', 'Fotografia'],
    bio: 'Backend dev. Gosto de conversar sobre tecnologia, filmes e cerveja artesanal.',
    createdAt: minutesAgo(45),
  },
  {
    id: 'p5',
    displayName: 'Júlia Mendes',
    username: 'juliamendes',
    neighborhood: 'Pinheiros',
    avatarUrl:
      'https://images.pexels.com/photos/16120641/pexels-photo-16120641.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    availability: 'Ocupada agora',
    isOnline: true,
    distanceMeters: 1200,
    interests: ['Corrida', 'Música', 'Fotografia'],
    bio: 'Corredora de fim de semana. Playlist sempre atualizada.',
    createdAt: minutesAgo(120),
  },
  {
    id: 'p6',
    displayName: 'Rafael Lima',
    username: 'rafaelima',
    neighborhood: 'Santa Cecília',
    avatarUrl:
      'https://images.pexels.com/photos/2531553/pexels-photo-2531553.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    availability: 'Aberta a conversar',
    isOnline: true,
    distanceMeters: 2100,
    interests: ['Gamers', 'Programadores', 'Design'],
    bio: 'Frontend developer e pixel artist. Vamos conversar sobre games retrô?',
    createdAt: minutesAgo(180),
  },
  {
    id: 'p7',
    displayName: 'Camila Rocha',
    username: 'camirocha',
    neighborhood: 'Higienópolis',
    avatarUrl:
      'https://images.pexels.com/photos/1820575/pexels-photo-1820575.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    availability: 'Aberta a conversar',
    isOnline: false,
    distanceMeters: 3500,
    interests: ['Cinema', 'Música', 'Design'],
    bio: 'Cineasta em formação. Sempre com uma recomendação de filme na manga.',
    createdAt: minutesAgo(300),
  },
  {
    id: 'p8',
    displayName: 'Pedro Henrique',
    username: 'pedrohen',
    neighborhood: 'Consolação',
    avatarUrl:
      'https://images.pexels.com/photos/16120648/pexels-photo-16120648.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    availability: 'Disponível mais tarde',
    isOnline: false,
    distanceMeters: 4800,
    interests: ['Corrida', 'Gamers', 'Cinema'],
    bio: 'Estudante de educação física. Gamer competitivo de noite.',
    createdAt: minutesAgo(600),
  },
];

const sampleMessages: Record<string, Message[]> = {
  p1: [
    { id: 'm1', conversationId: 'c1', senderId: 'p1', content: 'Oi! Vi que você está por perto 😊', isRead: false, createdAt: minutesAgo(3) },
    { id: 'm2', conversationId: 'c1', senderId: 'u-current', content: 'Oi Ana! Sim, estou aqui na Vila Madalena', isRead: true, createdAt: minutesAgo(2) },
    { id: 'm3', conversationId: 'c1', senderId: 'p1', content: 'Que legal! Você conhece aquele café na esquina?', isRead: false, createdAt: minutesAgo(1) },
  ],
  p2: [
    { id: 'm4', conversationId: 'c2', senderId: 'u-current', content: 'Lucas, você joga Valorant?', isRead: true, createdAt: minutesAgo(15) },
    { id: 'm5', conversationId: 'c2', senderId: 'p2', content: 'Jogo sim! Quer entrar no squad mais tarde?', isRead: false, createdAt: minutesAgo(10) },
  ],
  p4: [
    { id: 'm6', conversationId: 'c3', senderId: 'p4', content: 'Você trabalha com design? Que legal!', isRead: true, createdAt: minutesAgo(50) },
    { id: 'm7', conversationId: 'c3', senderId: 'u-current', content: 'Sim, produto digital. E você com o que trabalha?', isRead: true, createdAt: minutesAgo(48) },
    { id: 'm8', conversationId: 'c3', senderId: 'p4', content: 'Backend, principalmente Node e Python', isRead: true, createdAt: minutesAgo(46) },
  ],
  p6: [
    { id: 'm9', conversationId: 'c4', senderId: 'u-current', content: 'Adorei seu perfil! Pixel art é muito legal', isRead: true, createdAt: minutesAgo(200) },
    { id: 'm10', conversationId: 'c4', senderId: 'p6', content: 'Valeu! Se quiser te mostro alguns projetos', isRead: true, createdAt: minutesAgo(195) },
  ],
};

export const conversations: Conversation[] = [
  {
    id: 'c1',
    otherPerson: nearbyPeople[0],
    lastMessage: 'Que legal! Você conhece aquele café na esquina?',
    lastMessageAt: minutesAgo(1),
    unreadCount: 1,
    messages: sampleMessages.p1,
  },
  {
    id: 'c2',
    otherPerson: nearbyPeople[1],
    lastMessage: 'Jogo sim! Quer entrar no squad mais tarde?',
    lastMessageAt: minutesAgo(10),
    unreadCount: 1,
    messages: sampleMessages.p2,
  },
  {
    id: 'c3',
    otherPerson: nearbyPeople[3],
    lastMessage: 'Backend, principalmente Node e Python',
    lastMessageAt: minutesAgo(46),
    unreadCount: 0,
    messages: sampleMessages.p4,
  },
  {
    id: 'c4',
    otherPerson: nearbyPeople[5],
    lastMessage: 'Valeu! Se quiser te mostro alguns projetos',
    lastMessageAt: minutesAgo(195),
    unreadCount: 0,
    messages: sampleMessages.p6,
  },
];

export const channels: Channel[] = [
  {
    id: 'ch1',
    ownerId: 'p1',
    ownerName: 'Ana Clara',
    ownerAvatarUrl:
      'https://images.pexels.com/photos/3936894/pexels-photo-3936894.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    name: 'Canal da Ana',
    description: 'Fotografia, café e bastidores da vida criativa em São Paulo',
    avatarUrl:
      'https://images.pexels.com/photos/3936894/pexels-photo-3936894.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    bannerUrl:
      'https://images.pexels.com/photos/2079452/pexels-photo-2079452.jpeg?auto=compress&cs=tinysrgb&h=400&w=800',
    subscriberCount: 1240,
    subscriptionPrice: 9.9,
    posts: [
      {
        id: 'cp1',
        channelId: 'ch1',
        title: 'Dicas de fotografia urbana',
        content: 'Hoje saí para fotografar a Vila Madalena e queria compartilhar algumas dicas...',
        imageUrl: 'https://images.pexels.com/photos/2079452/pexels-photo-2079452.jpeg?auto=compress&cs=tinysrgb&h=400&w=600',
        isExclusive: false,
        likesCount: 85,
        createdAt: minutesAgo(120),
      },
      {
        id: 'cp2',
        channelId: 'ch1',
        title: 'Bastidores do ensaio na Avenida Paulista',
        content: 'Conteúdo exclusivo para assinantes: behind-the-scenes completo do ensaio...',
        isExclusive: true,
        likesCount: 142,
        createdAt: minutesAgo(300),
      },
    ],
  },
  {
    id: 'ch2',
    ownerId: 'p2',
    ownerName: 'Lucas Ferreira',
    ownerAvatarUrl:
      'https://images.pexels.com/photos/6102841/pexels-photo-6102841.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    name: 'Lucas Games',
    description: 'Reviews, dicas e gameplay de jogos indie e competitivos',
    avatarUrl:
      'https://images.pexels.com/photos/6102841/pexels-photo-6102841.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    bannerUrl:
      'https://images.pexels.com/photos/32399568/pexels-photo-32399568.jpeg?auto=compress&cs=tinysrgb&h=400&w=800',
    subscriberCount: 3200,
    subscriptionPrice: 14.9,
    posts: [
      {
        id: 'cp3',
        channelId: 'ch2',
        title: 'Top 5 jogos indie de 2026',
        content: 'Seis meses se passaram e já tenho uma lista sólida dos melhores jogos indie...',
        imageUrl: 'https://images.pexels.com/photos/32399568/pexels-photo-32399568.jpeg?auto=compress&cs=tinysrgb&h=400&w=600',
        isExclusive: false,
        likesCount: 320,
        createdAt: minutesAgo(60),
      },
      {
        id: 'cp4',
        channelId: 'ch2',
        title: 'Guia completo de Valorant rank up',
        content: 'Conteúdo exclusivo: estratégias detalhadas para subir de elo...',
        isExclusive: true,
        likesCount: 580,
        createdAt: minutesAgo(240),
      },
    ],
  },
  {
    id: 'ch3',
    ownerId: 'p3',
    ownerName: 'Beatriz Costa',
    ownerAvatarUrl:
      'https://images.pexels.com/photos/16160871/pexels-photo-16160871.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    name: 'Design com Bia',
    description: 'UX, carreira e produtividade para designers',
    avatarUrl:
      'https://images.pexels.com/photos/16160871/pexels-photo-16160871.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    bannerUrl:
      'https://images.pexels.com/photos/34104248/pexels-photo-34104248.jpeg?auto=compress&cs=tinysrgb&h=400&w=800',
    subscriberCount: 890,
    subscriptionPrice: 7.9,
    posts: [
      {
        id: 'cp5',
        channelId: 'ch3',
        title: 'Como montar um portfólio que se destaca',
        content: 'Montar portfólio é difícil. Aqui está o método que usei para conseguir meu primeiro job...',
        isExclusive: false,
        likesCount: 64,
        createdAt: minutesAgo(90),
      },
      {
        id: 'cp6',
        channelId: 'ch3',
        title: 'Workshop: Design System do zero',
        content: 'Conteúdo exclusivo: workshop completo de 2 horas sobre como criar um Design System...',
        isExclusive: true,
        likesCount: 210,
        createdAt: minutesAgo(400),
      },
    ],
  },
];

export const groups: Group[] = [
  {
    id: 'g1',
    name: 'Gamers SP',
    description: 'Comunidade de gamers de São Paulo. Encontros, torneios e squad diário.',
    iconUrl:
      'https://images.pexels.com/photos/32399568/pexels-photo-32399568.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    category: 'Games',
    memberCount: 1240,
    isPrivate: false,
    recentMessages: [
      { senderName: 'Lucas', content: 'Alguém para Valorant agora?', time: '5 min' },
      { senderName: 'Rafael', content: 'Eu entro! Manda o invite', time: '3 min' },
    ],
  },
  {
    id: 'g2',
    name: 'Fotografia Urbana',
    description: 'Grupo para entusiastas de fotografia de rua. Saídas fotográficas mensais.',
    iconUrl:
      'https://images.pexels.com/photos/2079452/pexels-photo-2079452.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    category: 'Fotografia',
    memberCount: 560,
    isPrivate: false,
    recentMessages: [
      { senderName: 'Ana', content: 'Próxima saída será na Vila Madalena!', time: '1h' },
      { senderName: 'Camila', content: 'Vou levar minha câmera nova', time: '45 min' },
    ],
  },
  {
    id: 'g3',
    name: 'Corredores da Paulista',
    description: 'Corrida na Avenida Paulista 3x por semana. Todos os níveis bem-vindos!',
    iconUrl:
      'https://images.pexels.com/photos/3888405/pexels-photo-3888405.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    category: 'Corrida',
    memberCount: 890,
    isPrivate: false,
    recentMessages: [
      { senderName: 'Júlia', content: 'Corrida amanhã às 7h, quem vai?', time: '2h' },
      { senderName: 'Pedro', content: 'Eu vou! Dessa vez semtrapacear o ritmo', time: '1h' },
    ],
  },
  {
    id: 'g4',
    name: 'Designers BR',
    description: 'Comunidade de designers brasileiros. Portfólios, feedback e vagas.',
    iconUrl:
      'https://images.pexels.com/photos/34104248/pexels-photo-34104248.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    category: 'Design',
    memberCount: 2100,
    isPrivate: true,
    recentMessages: [
      { senderName: 'Bia', content: 'Alguém sabe de vagas para junior?', time: '30 min' },
      { senderName: 'Marina', content: 'Vi uma vaga remota hoje, vou compartilhar', time: '20 min' },
    ],
  },
  {
    id: 'g5',
    name: 'Programadores SP',
    description: 'Devs de São Paulo se reunindo para tech talks e networking.',
    iconUrl:
      'https://images.pexels.com/photos/6327536/pexels-photo-6327536.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    category: 'Programação',
    memberCount: 3400,
    isPrivate: false,
    recentMessages: [
      { senderName: 'Gabriel', content: 'Meetup de React no mês que vem', time: '3h' },
      { senderName: 'Rafael', content: 'Alguém usa Bun em produção?', time: '1h' },
    ],
  },
  {
    id: 'g6',
    name: 'Cinefilos Noturnos',
    description: 'Para quem ama cinema e não tem medo de sessão tarde da noite.',
    iconUrl:
      'https://images.pexels.com/photos/34493528/pexels-photo-34493528.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    category: 'Cinema',
    memberCount: 430,
    isPrivate: false,
    recentMessages: [
      { senderName: 'Camila', content: 'Indicação de filme independente, alguém?', time: '4h' },
      { senderName: 'Pedro', content: 'Aftersun. Choro garantido.', time: '3h' },
    ],
  },
  {
    id: 'g7',
    name: 'Música & Vinil',
    description: 'Colecionadores e apreciadores de vinil. Trocas e indicações.',
    iconUrl:
      'https://images.pexels.com/photos/12657546/pexels-photo-12657546.jpeg?auto=compress&cs=tinysrgb&h=300&w=300',
    category: 'Música',
    memberCount: 320,
    isPrivate: false,
    recentMessages: [
      { senderName: 'Júlia', content: 'Achei uma raridade hoje na feira!', time: '5h' },
      { senderName: 'Ana', content: 'Que disco? Conta tudo!', time: '4h' },
    ],
  },
];

export const advertisements: Advertisement[] = [
  {
    id: 'ad1',
    advertiserName: 'Café Aurora',
    title: 'Café + pão de queijo por R$ 12,90',
    description: 'Combo da manhã perfeito para começar o dia com energia.',
    bannerUrl:
      'https://images.pexels.com/photos/2079452/pexels-photo-2079452.jpeg?auto=compress&cs=tinysrgb&h=400&w=800',
    ctaText: 'Ver oferta',
    distanceMeters: 180,
  },
  {
    id: 'ad2',
    advertiserName: 'Restaurante Bellini',
    title: 'Almoço executivo R$ 29,90',
    description: 'Prato feito com ingredientes frescos. Segunda a sexta, 12h às 15h.',
    bannerUrl:
      'https://images.pexels.com/photos/6327536/pexels-photo-6327536.jpeg?auto=compress&cs=tinysrgb&h=400&w=800',
    ctaText: 'Ver oferta',
    distanceMeters: 450,
  },
  {
    id: 'ad3',
    advertiserName: 'EnergyFit Academia',
    title: 'Primeiro mês sem matrícula',
    description: 'Estrutura completa, aulas coletivas e musculação. Vaga limitada!',
    bannerUrl:
      'https://images.pexels.com/photos/3888405/pexels-photo-3888405.jpeg?auto=compress&cs=tinysrgb&h=400&w=800',
    ctaText: 'Ver oferta',
    distanceMeters: 800,
  },
  {
    id: 'ad4',
    advertiserName: 'Festival Rua Som',
    title: 'Festival de música neste sábado',
    description: '4 palcos, 20 bandas. Ingressos antecipados com 20% de desconto.',
    bannerUrl:
      'https://images.pexels.com/photos/12657546/pexels-photo-12657546.jpeg?auto=compress&cs=tinysrgb&h=400&w=800',
    ctaText: 'Ver oferta',
    distanceMeters: 1500,
  },
];

export const reportReasons = [
  'Conteúdo inadequado',
  'Assédio',
  'Spam',
  'Perfil falso',
  'Outro',
];
