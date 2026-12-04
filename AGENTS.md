# Radar Receita: como gerar as questões do dia

Este repositório é um site estático (GitHub Pages) de questões para o concurso da Receita Federal (Auditor-Fiscal e Analista-Tributário, banca FGV). Todo dia entra um arquivo novo com **15 questões inéditas e comentadas**, uma por matéria.

## Arquivos

- `data/materias.json`: as 15 matérias (`id`, `nome`, `mod`, `af` = só Auditor).
- `data/banco/AAAA-MM-DD.json`: um arquivo por dia. `2026-12-02.json` é o banco inicial.
- `data/index.json`: índice gerado automaticamente pelo validador. **Não edite à mão.**
- `scripts/validar.js`: valida tudo e reconstrói o índice. Sai com erro se algo estiver errado.

## Procedimento diário

1. **Data de hoje** no fuso do usuário: `TZ=America/Santarem date +%F`. Se `data/banco/<data>.json` já existir, pare: o dia já foi gerado.
2. **Veja o que já existe** para não repetir: liste, por matéria, os assuntos (`r`) e enunciados já usados em todos os arquivos (um script node curto resolve). Escolha, para cada matéria, um assunto **pouco ou nunca cobrado** da lista abaixo, variando a cada dia.
3. **Escreva 15 questões**, uma de cada matéria, na ordem de `materias.json`.
4. **Gabarito equilibrado**: cada letra (A a E) deve ser a correta 3 vezes no dia. Distribua sem padrão óbvio.
5. **Salve** `data/banco/<data>.json` no formato abaixo.
6. **Rode** `node scripts/validar.js` e corrija até aparecer `OK`.
7. **Confira o gabarito**: resolva cada questão de novo, do zero, sem olhar o campo `c`. Se discordar do gabarito, ou se houver mais de uma alternativa defensável, reescreva a questão. Confira também cada artigo citado em `f`.
8. **Commit e push** na branch `main`: mensagem `Questões do dia DD/MM/AAAA`. Se o push falhar por conflito, faça `git pull --rebase` e tente de novo.

## Formato

```json
{
 "data": "2026-12-04",
 "titulo": "Questões do dia 04/12/2026",
 "questoes": [
  {
   "id": "20261204-001",
   "m": "port",
   "r": "Crase",
   "e": "Enunciado completo...",
   "a": ["alternativa A", "alternativa B", "alternativa C", "alternativa D", "alternativa E"],
   "c": 3,
   "x": "Comentário: por que a correta está certa e por que as erradas mais tentadoras estão erradas.",
   "f": "Fundamento: CTN, art. 151, I."
  }
 ]
}
```

`id` = data sem hífens + `-` + número de 3 dígitos (001 a 015). `c` = índice da correta (0 = A ... 4 = E).

## Regras de qualidade

- **Inéditas.** Nunca copie questões de provas reais nem de bancos de questões. Escreva questões novas no **estilo FGV**: casos práticos (“Maria, servidora da Receita...”), “assinale a afirmativa correta”, pegadinhas em exceções e prazos de lei.
- **Uma única correta.** As outras quatro devem ser plausíveis, mas claramente erradas para quem domina o assunto.
- **Comentário (`x`) obrigatório, mínimo de 150 caracteres**, em português claro: explique por que a correta está certa e por que pelo menos duas erradas estão erradas. Ensine a regra, não só o resultado. Mostre a conta nas questões de cálculo.
- **Fundamento (`f`) obrigatório**: artigo de lei, súmula, CPC/NBC, ou a fórmula/teoria usada. Cite artigos só quando tiver certeza do número; na dúvida, cite a lei sem o artigo.
- **Precisão.** Na Reforma Tributária use a EC 132/2023 e a LC 214/2025; não invente alíquotas, datas ou percentuais. Evite temas que mudaram recentemente se não tiver certeza da regra atual.
- **Português e Inglês**: use textos curtos escritos por você (nunca trechos de obras ou notícias).
- **Fluência em Dados**: IA generativa (LLMs, alucinação, viés, prompts), dados, LGPD, visualização. Não invente o conteúdo da Portaria RFB nº 647/2026.
- Sem nomes de pessoas reais, sem marcas, sem emojis.

## Assuntos por matéria (escolha os menos cobrados)

- **port**: interpretação, inferência, tipologia textual, coesão, conectivos, classes de palavras, funções do QUE e do SE, sintaxe, concordância, regência, crase, colocação pronominal, pontuação, reescrita, voz passiva, semântica.
- **ingl**: compreensão de texto, main idea, inferência, falsos cognatos, phrasal verbs, vocabulário fiscal, conectivos, referência pronominal, tempos verbais, modais.
- **rlm**: conectivos, tabela-verdade, equivalências, negações, quantificadores, argumentação, diagramas lógicos, porcentagem, juros, combinatória, probabilidade, Bayes, média/mediana/moda, variância e desvio padrão, distribuição normal, intervalo de confiança, regressão.
- **const**: direitos fundamentais (art. 5º), remédios constitucionais, direitos sociais, nacionalidade, direitos políticos, organização do Estado, competências, Administração Pública (arts. 37 a 41), processo legislativo, Poderes, TCU, controle de constitucionalidade, sistema tributário (arts. 145 a 162), orçamento.
- **adm**: princípios, organização administrativa, atos, poderes, Lei 8.112, Lei 9.784, Lei 14.133, improbidade, responsabilidade civil do Estado, controle, serviços públicos.
- **eco**: oferta e demanda, elasticidades, estruturas de mercado, falhas de mercado, bens públicos, externalidades, contas nacionais, políticas fiscal e monetária, balanço de pagamentos, funções do governo, teoria da tributação, orçamento, LRF, regime fiscal (LC 200/2023).
- **agp**: planejamento, organização, direção, controle, liderança, motivação, gestão por competências, projetos, processos, riscos, modelos de administração pública, governança (Decreto 9.203/2017), governo digital, transparência, orçamento público.
- **dados**: tipos e qualidade de dados, governança de dados, LGPD, visualização, indicadores, IA e aprendizado de máquina, IA generativa, alucinação, viés algorítmico, engenharia de prompts, uso responsável de IA.
- **cont**: escrituração, operações com mercadorias, estoques, imobilizado, depreciação, intangível, impairment, provisões, PL e reservas, DRE, Balanço, DFC, DVA, DMPL, análise de balanços, MEP, consolidação, combinação de negócios, instrumentos financeiros, arrendamento, receita (CPC 47), tributos sobre o lucro.
- **aud**: normas e ética, independência, materialidade, risco, controle interno, COSO, evidências, amostragem, confirmação externa, relatório e tipos de opinião, PAA, eventos subsequentes, continuidade.
- **trib**: conceito e espécies de tributos, competência, limitações e imunidades, legislação tributária, obrigação, fato gerador, responsabilidade, crédito, lançamento, suspensão, extinção, exclusão, decadência e prescrição, garantias, administração tributária.
- **prev**: seguridade social, princípios, custeio (Lei 8.212), contribuições, salário de contribuição, segurados, dependentes, benefícios, carência, crimes previdenciários.
- **legt**: Reforma Tributária (EC 132/2023, LC 214/2025), CBS, Imposto Seletivo, transição, IRPF, IRPJ, CSLL, lucro real/presumido/arbitrado, PIS/Cofins, IPI, Simples Nacional, processo administrativo fiscal (Decreto 70.235/1972).
- **ci**: teorias do comércio, OMC, GATT, princípios, Mercosul, TEC, defesa comercial, Incoterms 2020, câmbio, regras de origem, Siscomex.
- **adu**: Regulamento Aduaneiro, jurisdição, Imposto de Importação e de Exportação, valoração aduaneira, despacho de importação e exportação, regimes aduaneiros especiais, Zona Franca de Manaus, bagagem, infrações, perdimento.
