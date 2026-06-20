# Saldo+ — PRD

## Visão
Aplicação mobile (Expo/React Native) em Português (PT) para gestão financeira pessoal e gestão automóvel, num único utilizador, com arquitetura preparada para multi-utilizador.

## Tecnologia
- **Frontend**: Expo SDK 54, expo-router, TypeScript, react-native-safe-area-context, expo-linear-gradient, expo-image, @expo/vector-icons (Ionicons).
- **Backend**: FastAPI + Motor (MongoDB), rotas `/api/*`.
- **Estado**: React Context (tema), AsyncStorage para preferências.
- **Idioma/Moeda**: pt-PT, EUR (`1.250,00 €`).
- **Temas**: claro, escuro e sistema (paleta Moss Green + Terracota; sem azul/roxo).

## Módulos / Navegação (4 tabs + Definições)
1. **Início** — Património Total, Estado Financeiro do Mês (Receitas, Despesas, Reserva Anual, Objetivo, Disponível), Próximas Despesas Anuais, atalhos Receita/Despesa/Combustível.
2. **Finanças** — chips: Contas (corrente/poupança), Movimentos (mês atual), Planeamento Anual (com reserva mensal auto-calculada), Objetivos (% concluído, contribuição mensal).
3. **Garagem** — seletor de veículo, cartão hero com matrícula/km, estado de componentes (barras de desgaste por km/anos), pneus, abastecimentos recentes, estatísticas (consumo l/100km, custo/km).
4. **Relatórios** — Receitas vs Despesas do ano, despesas por categoria, custo total anual do veículo (combustível + manutenção + anuais).
5. **Definições** — tema, dados demo, sobre.

## Cálculos chave
- **Disponível** = Receitas − Despesas − Reserva Mensal (Σ anuais ÷ 12) − Objetivo Mensal.
- **% restante componente** = ((vida útil − km usados) ÷ vida útil) × 100.
- **Consumo l/100km** = (litros usados ÷ km percorridos) × 100 (a partir do 2.º abastecimento).
- **Custo/km** = Σ preço (excl. 1.º) ÷ Δ km.

## Entidades (MongoDB)
`accounts, transactions, annual_expenses, goals, vehicles, fuel_entries, maintenance_records, tires, settings` — todas com `id` UUID e `user_id` ("default" para uso pessoal).

## Endpoints principais
- `GET/POST/PUT/DELETE /api/accounts`
- `GET/POST/DELETE /api/transactions` (atualiza saldo da conta)
- `GET/POST/DELETE /api/annual-expenses`
- `GET/POST/PUT/DELETE /api/goals`
- `GET/POST/PUT/DELETE /api/vehicles`
- `GET/POST/DELETE /api/fuel-entries`
- `GET/POST/DELETE /api/maintenance`
- `GET/POST/DELETE /api/tires`
- `GET /api/dashboard`
- `GET /api/reports/monthly?year=`
- `GET /api/reports/expenses-by-category[?month=YYYY-MM]`
- `GET /api/reports/vehicle/{id}`
- `POST /api/seed-demo` (carrega exemplo).

## Estado atual
- MVP completo e testado (11/11 testes backend, fluxos frontend validados ponto a ponto).
- Sem autenticação por opção do utilizador (preparado para futura multi-utilizador via campo `user_id`).
- Sem integrações externas (LLM, pagamentos, push) nesta versão.

## Próximos passos sugeridos
- Exportação CSV / PDF de relatórios.
- Alertas baseados em datas (push) — requer build nativo.
- Sincronização cloud explícita para multi-dispositivo (já preparado pelo schema).
