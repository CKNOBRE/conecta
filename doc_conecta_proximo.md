# DOCUMENTO MESTRE: CONECTA PRÓXIMO

## 1. VISÃO GERAL & CONCEITO CENTRAL
O **Conecta Próximo** recria a lógica nostálgica das antigas salas de bate-papo (estilo UOL Chat), mas trazendo a descoberta para o mundo físico através da geolocalização em tempo real via celular [2, 7].

* **Conceito em uma frase**: *"Quem está por perto e quer conversar agora?"* [2, 7]
* **Foco em Disponibilidade**: Em vez de perfis estáticos e biografias longas, o foco é a disponibilidade imediata para conversa casual, networking, café, amizades ou informações do bairro [2, 7].
* **Posicionamento**: Não é um aplicativo de namoro (evitando o estigma e a pressão do Tinder) e não é uma rede social baseada em feeds assíncronos e seguidores [2, 7].

---

## 2. AS 5 ABAS DA APLICAÇÃO

1. **📍 Explorar (Home)**:
   - **Seletor de Status de Visibilidade**:
     - 🔴 *Invisível*: Navega sem ser visto [2, 7].
     - 🟢 *Visível*: Aparece para pessoas próximas [2, 7].
     - 🟡 *Disponível / 👋 Quero Conversar*: Status temporário (ex: disponível por 30 min) [2, 7].
   - **Sala Local por Distância**: Salas de bate-papo coletivo formadas por raio físico (0–100m | 1 km | 5 km) [2, 7].
   - **Intenção do Momento / Filtro de Vibe**: Declaração do que o usuário quer fazer *agora* (ex: "Tomar um café", "Papo sobre tecnologia").
   - **Publicidade Hiperlocal & Quebra-Gelo Patrocinado**: Anúncios e desafios de conversa patrocinados por estabelecimentos próximos.

2. **💬 Conversas**: Histórico de bate-papos privados 1-a-1 com pessoas que se encontraram na Sala Local ou no mapa [5, 9].

3. **📡 Canais (Economia de Criadores)**:
   - Vitrine de criadores de conteúdo locais (artistas, músicos, personal trainers, professores, fotógrafos) [3, 4, 8, 9].
   - Modelo de Assinatura Escalonada (de R$ 4,90 a R$ 99,90/mês) e conteúdos avulsos [3, 8].
   - **Divisão de Receita**: 75% para o Criador / 25% para a Plataforma Conecta Próximo [3, 4, 8, 9].

4. **👥 Grupos**: Comunidades locais e fóruns por interesse (ex: "Caminhada no Parque", "Fotografia de Rua", "Café & Conversa") [5, 9].

5. **👤 Perfil**:
   - Gestão de dados pessoais, privacidade e chave para "Tornar-se Criador / Gerenciar Meu Canal" [5, 9].

---

## 3. VERDADEIROS DIFERENCIAIS COMPETITIVOS

1. **Proximidade Física + Intenção Instantânea**: A combinação do raio de distância com o que a pessoa quer fazer no exato momento, sem a necessidade de dar "match" visual.
2. **Quebra-Gelo Patrocinado**: O anúncio comercial funciona como um facilitador de encontros reais (ex: "O Café Aurora a 180m patrocinou este papo: quem quer um café agora? Mostre essa tela no balcão e ganhe 15% OFF").
3. **Tríplice Motor de Monetização**:
   - Assinaturas de Canais (25% de comissão) [3, 4, 8, 9].
   - Publicidade Hiperlocal por Raio de km [3, 4, 8, 9].
   - Transações internas (gorjetas, conteúdos avulsos, eventos) [4, 9].

---

## 4. DIRETRIZES DE MODERAÇÃO E SEGURANÇA
- Verificação de idade e KYC para criadores [4, 9].
- Regras rígidas contra conteúdo não autorizado, direitos autorais e prevenção de fraudes/chargebacks [4, 9].
- Mecanismos de denúncia, bloqueio e moderação ativa [4, 9].

---

## 5. ESTRUTURA TÉCNICA DO PROJETO (REPLIT / STUDIO)
O projeto conta com os seguintes componentes já estruturados:
- `app.py`: Interface funcional desenvolvida em Streamlit/Python simulando as 5 abas, chat e assinaturas.
- `schema.sql`: Estrutura relacional do banco de dados (tabelas de usuários, mensagens, salas locais, canais, assinaturas 75/25, anúncios e quebra-gelos).
- `replit_prompts.md`: Roteiro fatiado de prompts para evitar o acúmulo de código desalinhado ("lasanha de código") no Replit Agent [4, 9].
