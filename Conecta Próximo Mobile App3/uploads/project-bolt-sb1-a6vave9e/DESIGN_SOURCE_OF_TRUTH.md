# Conecta Próximo — Design Source of Truth

> **ATUALIZAÇÃO (decisão de produto explícita):** o tema visual foi migrado de claro/coral para **dark mode com paleta de verdes**. Esta seção substitui as cores/sombras abaixo; tipografia, radius, hierarquia de telas e nomenclatura de componentes permanecem os mesmos.

## Tema dark green (vigente)
- `bg-base #0A0C0A` (fundo de tela, `body`), `bg-card #131813` (cards/superfícies — antigo `bg-white`), `border #202220`.
- `accent-primary #8CF06A` (verde-limão — antigo slot "coral": CTAs, ícone ativo da nav, chip selecionado). Texto sobre esse fundo: verde bem escuro (`#122408`), nunca branco/preto puro.
- `accent-secondary #4FD48A` (verde-esmeralda — antigo slot "teal"/"green": status positivo/disponibilidade, trilho de toggle ativo, badges de tempo/distância).
- `text-primary #F2F5F2`, `text-secondary #8A8F8A`, `icon-muted #5A5F5A`, `toggle-off #2A2E2A`.
- Implementado remapeando os tokens Tailwind existentes (`coral-*` → accent-primary, `teal-*`/`green-*` → accent-secondary, `gray-*` → neutros dark, `white` literal trocado por `bg-card` nas superfícies) em `tailwind.config.js`/`index.css` — nenhuma classe de componente precisou ser reescrita além de ajustes pontuais de contraste de texto.
- Sem gradientes/glow pesados — a sensação "neon" vem da saturação das cores, não de efeito.
- Borda 1px `#202220` aplicada em toda superfície de card (`bg-[#131813]`) para dar contorno perceptível sobre o fundo quase preto, já que sombra escura sobre fundo escuro é quase invisível.
- Ambiguidade semântica conhecida: `teal` cobre tanto disponibilidade online quanto indicadores positivos de preço/assinatura ("Gratuito", "Você é assinante") — separar em token de sucesso distinto se o produto crescer nessa direção.

---

## Histórico (tema claro/coral original — mantido como referência, não é mais a paleta ativa)

Especificação técnica única da direção visual já aprovada em `Conecta Proximo - Direção Visual.dc.html` e `Explorar - Proposta.dc.html`, consolidada com o que o código real (`tailwind.config.js`, `index.css`, componentes) já implementa corretamente. Nada aqui é uma proposta nova — é o registro do que já foi decidido, para servir de referência única e evitar regressões futuras.

## TIPOGRAFIA
- **Fonte de título/label de destaque:** Space Grotesk (`font-display` no `tailwind.config.js`, com fallback `Plus Jakarta Sans, system-ui, sans-serif`).
- **Fonte de corpo:** Plus Jakarta Sans (`font-sans`, aplicada por padrão no `body` via `index.css`).
- **Hierarquia:**
  - Título de tela (H1): `font-display`, `text-2xl` (24px), `font-bold`, `text-gray-900`. Ex.: "Olá, {nome}", "Conversas", "Rolês por perto".
  - Subtítulo de tela: `text-sm` (14px), `text-gray-500`, sem `font-display` — sempre uma frase curta de contexto, nunca decorativa.
  - Título de card/seção (H2/H3): `font-display`, `text-base`–`text-lg`, `font-bold`.
  - Corpo/descrição: `text-sm`, `text-gray-600`, `leading-relaxed`.
  - Labels de formulário: `text-xs`, `font-semibold`, `text-gray-600`.
  - Labels de botão primário/CTA: `font-display`, `font-bold`/`font-extrabold`.

## CORES
Escalas definidas em `tailwind.config.js` — usar sempre a escala (`coral-500`, `teal-600`, etc.), nunca hex soltos.
- **Coral (primário/ação):** `coral-500 #FF6B47` (ação padrão), `coral-600 #F04E2C` (hover/pressed), `coral-50/100` (fundos suaves, chips inativos de contexto coral).
- **Teal (complementar):** `teal-500 #1AA08C` em diante — badge de não lida, chips secundários, acentos de "participando"/"ativo" quando o coral já está em uso na mesma tela.
- **Amarelo (`amber-*`):** reservado a selos de urgência/tempo ("HOJE", destaque temporal) — nunca como cor de botão ou fundo de tela.
- **Neutros:** `gray-50` (fundo de tela), `white` (superfície de card), `gray-100`–`gray-300` (bordas/divisores/fundos inativos), `gray-500`–`gray-900` (texto secundário → primário).
- **Fundo de tela padrão:** `bg-gray-50`.
- **Texto padrão:** `text-gray-900` (títulos), `text-gray-600` (corpo), `text-gray-400`/`text-gray-500` (auxiliar/metadado).
- **Erro:** `red-50` fundo, `red-500`/`text-red-500` texto/ícone — nunca vermelho saturado cobrindo área grande.
- **Sucesso/positivo (disponibilidade "aberta", online, gratuito):** `green-500` ponto/badge, `green-50` fundo de chip — uso consistente já existente em todo o app; não confundir com teal (teal é acento de marca, verde é status).
- **Disabled:** `opacity-40`–`opacity-60` sobre a cor base do elemento, mantendo a forma; nunca trocar para cinza plano em botões coral.

## BOTÕES
- **Primary:** fundo `coral-500`, texto branco, `font-display font-bold`, `rounded-xl`/`rounded-2xl`, `shadow-card`/`shadow-lift`, `active:scale-95`. Uso: Conversar, Participar, Criar rolê, Salvar, Publicar rolê, Confirmar local.
- **Secondary:** fundo `gray-100`, texto `gray-600`/`gray-700`, mesmo radius, sem sombra forte. Uso: Tenho interesse (estado inativo), Próxima pessoa, Editar.
- **Tertiary:** sem fundo ou fundo transparente, ícone/texto `gray-400`/`gray-600`, usado para Voltar, Fechar, ações de baixa hierarquia. `active:bg-gray-100` como feedback de toque.
- **Destructive:** fundo `red-50`, texto `red-500`, mesmo radius dos demais — nunca vermelho sólido cobrindo o botão inteiro. Uso: Excluir rolê, Sair da conta, Cancelar assinatura (texto).
- **Pressed:** `active:scale-95` (ou `scale-90` em botões circulares pequenos) em todos os botões de ação — transição rápida (`transition-all`, ~120–150ms).
- **Disabled:** `disabled:opacity-40`–`60`, `cursor` padrão, sem remover a cor base.
- **Loading:** ícone `Loader2` com `animate-spin` substituindo o label ou ao lado dele; botão permanece na mesma cor/tamanho, apenas com `disabled` ativo para evitar duplo toque.

## CARDS
- **Radius:** `rounded-2xl` (20px) para cards de lista/conteúdo, `rounded-3xl` (28px) para o card hero (DiscoveryCard).
- **Sombra:** `shadow-card` (padrão), `shadow-card-lg` (cards em destaque/hero), `shadow-soft` (linhas de lista mais discretas).
- **Espaçamento interno:** `p-3.5`–`p-5` dependendo da densidade; `gap-2`–`gap-3` entre elementos internos.
- **Fotografia:** protagonista sempre que o conteúdo for uma pessoa ou lugar — mínimo 40–60% da altura do card, `object-cover`, gradiente escuro (`from-black/70–85` até transparente) para garantir contraste do texto sobreposto.
- **Hierarquia dentro do card:** imagem → identificação (nome/título + distância/data) → metadado secundário (bairro/categoria) → ação primária. Nunca inverter essa ordem.
- **Comportamento:** `transition-all` + `active:scale-95`/`98` (classe `press-lift`) em qualquer card clicável; cards não-clicáveis nunca recebem sombra elevada ou cursor de ponteiro.

## CHIPS
- **Forma:** `rounded-full`, `font-semibold`/`font-bold`, padding horizontal generoso (`px-3.5`+), altura mínima confortável ao toque.
- **Selecionado:** fundo sólido (`coral-500` para filtro de pessoa/distância; `gray-900`/preto para filtros neutros como "Todos" em Rolês), texto branco.
- **Não selecionado:** fundo `gray-100`, texto `gray-600`.
- **Uso:** filtros rápidos de Grupos (Todos/Hoje/Amanhã/Fim de semana/Grátis/Meus interesses), raio de descoberta (500m–10km), distância no Explorar, interesses no Perfil.

## BOTTOM NAV
- **Estrutura:** flutuante (`fixed bottom-0`, margem lateral, `rounded-full`), fundo translúcido claro com blur (`bg-white/95 backdrop-blur-lg`), 5 destinos fixos: Explorar, Conversas, Canais, Grupos, Perfil.
- **Ativo:** ícone dentro de círculo `coral-500` com `shadow-lift`, label em `coral-600`.
- **Inativo:** ícone e label em `gray-400`, sem fundo.
- **Comportamento:** troca de tela imediata ao toque (`active:scale-90`), badge de não lida em `teal-500` sobre o ícone de Conversas quando há mensagens não lidas.

## EXPLORAR
- **Hierarquia obrigatória (topo → base):** cabeçalho de saudação → **Pessoa próxima** (DiscoveryCard) → **Rolês em destaque** (carrossel) → Visibilidade/localização → conteúdo de apoio (anúncios).
- **DiscoveryCard:** foto ocupando a maior parte do card (`h-[26rem]`+), tag discreta "Perto de você" no canto superior esquerdo, chip de distância no canto superior direito, disponibilidade (ponto de status + label) e nome+bairro sobre a foto, bio + interesses + CTA "Conversar" em painel branco inferior. Ação secundária "Próxima pessoa" abaixo do card, nunca dentro dele.
- **Rolês em destaque:** título "✦ Rolês em destaque", carrossel horizontal com scroll/swipe nativo, cards com foto, badge de data/hora, distância, "Ver rolê →"; indicadores de posição (dots) abaixo do carrossel.
- **Carrossel:** deve aceitar toque no card inteiro (não só no CTA) e swipe/arrasto horizontal; nunca depender só de setas.

## ROLÊS
- **EventCard:** foto de capa (ou placeholder identificado), categoria em chip no canto, badge "DEMO" quando aplicável, título, data/hora relativa ("Hoje · 20h", "Amanhã", "Fim de semana"), distância, contadores de interessados/participantes, ações Tenho interesse/Participar.
- **Mapa:** pins em formato teardrop coral (evento real) ou cinza (DEMO) — nunca avatar de pessoa. Zoom/controles no canto inferior direito (alcance do polegar).
- **Pins:** tocar seleciona e aumenta levemente (28px→34-40px), abre preview flutuante sobre o mapa.
- **Preview:** card compacto (título, quando, distância, CTA "Ver rolê") ancorado à base do mapa, nunca cobrindo os controles de zoom.
- **Filtros:** chips de filtro rápido acima da lista, raio de busca como chips separados; ambos atualizam mapa e lista juntos, sem esconder um do outro.

## PRINCÍPIOS VISUAIS
O produto deve transmitir: jovem, social, urbano, contemporâneo, mobile-first, fotográfico, simples, espontâneo, proximidade, descoberta.

**Evitar:** aparência corporativa/dashboard, aparência de app de namoro, excesso de elementos/bordas/badges, gradientes exagerados, glassmorphism, visual genérico de template, qualquer semelhança visual direta com Boora, Tinder ou outras marcas — referências são só conceituais (a ideia de "o que está rolando perto de mim"), nunca cópia de layout/identidade.
