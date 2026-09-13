# MVP Freeze — Conecta Próximo

> **Nota:** por decisão explícita de produto, o tema visual foi migrado de claro/coral para dark mode com paleta de verdes (ver `DESIGN_SOURCE_OF_TRUTH.md`). Isso NÃO reabre a fase de redesign — é uma mudança de tokens de cor sobre a mesma arquitetura de componentes já congelada; a direção volta a ficar congelada assim que validada.

Data deste congelamento: direção visual definida em `DESIGN_SOURCE_OF_TRUTH.md`, validada contra `Conecta Proximo - Direção Visual.dc.html` e `Explorar - Proposta.dc.html`, sem divergências pendentes (2 pequenas corrigidas em Grupos: cor de chip neutro e estilo de chip de raio).

## 1. O que está pronto
- Auth real (Supabase Auth: cadastro/login/logout/sessão persistente), sem `DEV_USER_ID` no frontend.
- Explorar: DiscoveryCard (foto grande, distância, disponibilidade, bio, interesses, Conversar), Próxima pessoa, Rolês em destaque (carrossel real via `get_featured_events`), Visibilidade/localização.
- Conversas: lista real, chat, envio de mensagem, Realtime (`event_participants`/`messages` via Supabase Realtime), dedupe por id.
- Canais: lista/detalhe reais, assinar/cancelar, conteúdo exclusivo bloqueado, curtir (local), compartilhar (toast).
- Grupos/Rolês: mapa com pins reais, preview, filtros rápidos, raio (500m–10km), criar/editar/excluir rolê (dono only), seleção de local no mapa (`LocationPicker`), Tenho interesse/Participar com contadores em tempo real (`event_participation_counts`), DEMO isolado e sem persistência.
- Perfil: editar dados, preferências de descoberta, identidade de gênero, visibilidade, privacidade, logout.
- RLS revisada (patch de segurança aplicado): `events`/`advertisements` sem exposição de coordenadas, `reports`/`blocks`/`channel_subscribers`/`group_members` com `auth.uid()`.
- Sistema de componentes visuais (`src/components/ui/`: Button, IconButton, Chip, Card, SectionHeader, EmptyState, Toast) criado e parcialmente adotado em Explorar.

## 2. O que está CONGELADO (direção visual)
- Tipografia (Space Grotesk em títulos/CTAs, Plus Jakarta Sans no corpo), paleta (coral primário, teal complementar, amber só como selo temporal), radius/sombras/chips/cards/BottomNav conforme `DESIGN_SOURCE_OF_TRUTH.md`.
- Qualquer mudança visual a partir de agora é decisão de produto, não ajuste espontâneo de implementação.

## 3. Não alterar sem decisão de produto
- Hierarquia da Explorar (pessoa → rolês → visibilidade → conteúdo de apoio).
- Paleta e tipografia documentadas.
- Estrutura de navegação (5 destinos do BottomNav).
- Modelo de dados de `events`/`event_participants`/`profiles` e as RPCs que os protegem.

## 4. Pendências reais
- Adoção do sistema de componentes (`Button`/`Chip`/etc.) nas demais telas (Grupos, Conversas, Canais, Perfil) — hoje só Explorar usa parcialmente; o restante ainda usa `<button>` cru com classes equivalentes (visualmente conforme, mas não componentizado).
- Perfil de desenvolvimento órfão ("Marina", UUID fixo `00000000-0000-0000-0000-000000000001`) — decisão pendente (manter/apagar/migrar).
- `Button.tsx` sem `type="button"` explícito (risco latente só se algum formulário futuro usar `<form>`).
- `mockData.ts`: `advertisements` e `reportReasons` continuam em uso legítimo (sem service real ainda); `groups`/`Group`/`currentUser`/`nearbyPeople`/`conversations` são código morto (não importados por nenhuma tela ativa) — não removidos por não ter sido pedido.

## 5. Riscos conhecidos
- `channels`/`channel_posts`/`advertisers`/`advertisements` continuam com RLS mais permissiva que o restante do app (documentado na auditoria de segurança anterior) — baixo risco, mas não é "seguro por padrão" como `events`/`profiles`.
- Sem testes automatizados no projeto.
- `leaflet`/`react-leaflet` precisam de `npm install` em ambiente real antes do primeiro build (dependências já declaradas em `package.json`).

## 6. Próximos passos técnicos (não executados agora, fora do escopo desta etapa)
- Rodar `npm install && npm run typecheck && npm run lint && npm run build` em ambiente com Node/npm.
- Se limpo, decidir sobre o perfil dev órfão.
- Avaliar remoção do código morto de `mockData.ts` (`groups`/`Group`/etc.) em uma etapa dedicada.

## 7. Testes ainda necessários
- Typecheck, lint e build reais (não executáveis neste ambiente).
- Teste manual ponta a ponta em dispositivo/simulador real (cadastro → login → Explorar → Conversar → Grupos → criar rolê → participar → Canais → Perfil → logout).
- Teste de carga leve no Realtime (múltiplos usuários participando do mesmo evento/conversa simultaneamente).

---

## Auditoria funcional (leitura de código, sem execução)
Todos os fluxos abaixo foram confirmados presentes e ligados aos services/RPCs reais na leitura mais recente de cada arquivo, sem regressão introduzida pelas etapas de design: Auth, Explorar/DiscoveryCard, Conversas/envio/Realtime, Canais/assinatura, Rolês/mapa/pins/filtros/raio/criação/edição/exclusão/interesse/participação, Perfil/preferências/visibilidade/logout. RLS, `auth.uid()`, RPCs, proteção de coordenadas, `event_participation_counts` (Realtime sem identidade) e isolamento de DEMO events também confirmados na auditoria de segurança anterior, sem alteração desde então.

## Código
- Imports mortos: nenhum novo (os 7 componentes `ui/` são novos e ainda não importados em massa — não são "mortos", são pendentes de adoção, ver seção 4).
- Mock indevido: nenhum — `advertisements`/`reportReasons` são os únicos mocks ativos, ambos sem service real correspondente ainda (não é regressão).
- Componentes duplicados: nenhum — `Button`/`Chip`/etc. não conflitam com nada existente, pois nada equivalente existia antes.
- Handlers quebrados: nenhum encontrado nas últimas auditorias de regressão.

## Testes (typecheck/lint/build)
**Não executados.** Este ambiente não tem runtime Node/npm disponível — não há como rodar `npm run typecheck`, `npm run lint` ou `npm run build` aqui. Resultado não inventado; pendente de execução em ambiente local/CI.
