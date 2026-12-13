# Teste de UX e UI do site inteiro (dezembro de 2026)

Este relatório registra o primeiro teste de UX e UI do Doulos. O teste foi feito logo depois das melhorias de acompanhamento do líder (ADR 0041 a 0047), então elas também foram avaliadas. Para repetir o teste:

```bash
npm run db:local      # em outro terminal
npm run ux:audit      # capturas e métricas em ux-report/
```

## Como foi feito

1. **Todas as telas, em 4 versões**:
   - **telas:** as 3 públicas (entrar, cadastro e esqueci a senha), as 6 do discípulo e as 9 do líder;
   - **versões:** celular claro (390 × 844), celular escuro, celular com letra grande e computador (1280 × 900);
   - **total:** 86 capturas.
2. **Estresse**:
   - um grupo com 30 discípulos, nomes enormes (um com 55 letras sem espaço), reflexões longas, um texto sem nenhum espaço, 60 pedidos de oração, aniversários e pedidos de conversa;
   - um líder com o grupo vazio.
3. **Medidas automáticas em cada tela**:
   - página mais larga que a tela;
   - título principal (`h1`);
   - alvos de toque menores que 32 px;
   - letras menores que 12 px;
   - textos cortados;
   - tamanho da página em "telas" de rolagem.
4. **Teclado e primeira tela visível**:
   - 45 toques de Tab nas telas Hoje e Grupo do líder, conferindo se o foco aparece;
   - o que o líder e o discípulo veem no celular sem rolar.
5. **Acessibilidade**: o axe (WCAG 2.2 A e AA, ADR 0040) roda em todas as telas, nos dois temas, a cada mudança.
6. **Avaliação por heurísticas**: as 10 heurísticas de Nielsen, tela por tela, olhando as capturas.

## Resultado em números

| Medida | Antes | Depois |
| --- | --- | --- |
| Telas mais largas que o celular | 1 (texto sem espaços) | 0 |
| Telas sem título principal | 4 (Hoje do discípulo, nas 4 versões) | 0 |
| Telas com letra menor que 12 px | 4 (meses do calendário do ano) | 0 |
| Botões menores que o dedo no celular (abaixo de 32 px) | 33 só na tela Hoje do líder | 0 botões (sobram links no meio do texto, permitidos pela WCAG) |
| Paradas do Tab sem foco visível | 7 (lista do grupo) | 0 (o campo de busca tem um anel que a medição não pega) |
| Tela Hoje do líder com 30 discípulos | 6,2 telas de rolagem | 3 telas |
| Violações do axe | 0 | 0 |

**Na primeira tela do celular**:
- **líder:** a primeira pessoa que precisa de cuidado e o botão de mensagem aparecem sem rolar (a 421 px de 844);
- **discípulo:** a chama do devocional (535 px) e o começo do campo da reflexão (699 px) aparecem sem rolar.

## Achados e o que foi feito

Gravidade: **alta** impede ou quebra uma tarefa; **média** atrapalha; **baixa** é polimento.

| # | Achado | Heurística | Gravidade | Situação |
| --- | --- | --- | --- | --- |
| 1 | Texto sem espaços (nome ou reflexão colada) alargava a ficha no celular. A página "afastava" e as abas saíam da tela, o mesmo problema da rodada anterior. | Prevenção de erros | Alta | **Corrigido:** texto escrito pelas pessoas quebra em qualquer ponto (`wrap-anywhere`) |
| 2 | Botões pequenos (28 px) no celular: Amém, Responder, Destacar, Visto, Apagar, Estou orando. Fácil errar o toque. | Flexibilidade e eficiência | Alta | **Corrigido:** no celular, todo botão tem pelo menos 40 px (`pointer-coarse`) |
| 3 | Num grupo grande, a lista "Precisam de você" empurrava a caixa "Para responder" para a 5ª tela de rolagem. | Estética e design minimalista | Média | **Corrigido:** os 5 mais urgentes primeiro, e "Mostrar mais" |
| 4 | A caixa "Para responder" com 40 ou mais itens assustava. | Estética e design minimalista | Média | **Corrigido:** 8 por vez, "Mostrar mais" e "Marcar tudo como visto" |
| 5 | A caixa mostrava reflexões antigas, gravadas há pouco tempo. | Correspondência com o mundo real | Média | **Corrigido:** conta o dia do devocional, não a data da gravação (com teste) |
| 6 | A lista do grupo e as listas da trilha mudavam só o fundo ao receber o foco do teclado, o que quase não se vê. | Visibilidade do estado | Média | **Corrigido:** contorno visível |
| 7 | A tela Hoje do discípulo não tinha título principal: o leitor de tela começava pelo versículo. | Acessibilidade | Média | **Corrigido:** a saudação virou o título |
| 8 | A ficha do discípulo no celular tinha cerca de 10 telas de rolagem. | Reconhecer em vez de lembrar | Média | **Corrigido:** atalhos no topo (Anotações, Pedidos, Diário, Jornada, Trilha, Encontros) e parada abaixo do cabeçalho |
| 9 | Os meses do calendário do ano estavam em 10 px. | Acessibilidade | Baixa | **Corrigido:** 12 px |
| 10 | Pedido de oração antigo, sem a lista de atualizações no banco, quebrava o painel. O Postman achou o problema. | Prevenção de erros | Alta | **Corrigido** antes de chegar à produção, com teste |

## O que ficou como está, e por quê

- **Links dentro do texto** ("Esqueci minha senha", "Cadastre-se", o local do encontro, o nome do discípulo no cartão) ficam com 17 a 24 px de altura. A WCAG 2.2 (2.5.8) aceita links no meio do texto, e transformá-los em botões pesaria a tela.
- **A tela de Oração do líder com 60 pedidos** fica longa (10 telas). Os pedidos respondidos já vão para o fim. Um filtro "abertos ou respondidos" resolve, mas é uma funcionalidade nova, não um defeito: fica sugerida para a próxima rodada.
- **O formato do campo de data** depende do idioma do celular: dd/mm/aaaa num aparelho em português. Na auditoria apareceu mm/dd/yyyy porque o navegador de teste usa o idioma do sistema.
- **Diário longo** (6 telas para quem tem 30 dias): é o histórico, e as datas ajudam a se localizar. A busca no diário segue sugerida.

## Pontos fortes encontrados

- No celular, a tarefa principal de cada papel aparece sem rolar.
- O modo escuro e a letra grande não quebraram nenhuma tela. Com letra grande, as páginas ficam cerca de 20% mais longas, como esperado.
- Os grupos vazios explicam o próximo passo: convidar, marcar um encontro, destacar uma reflexão.
- O app não depende de cor sozinha: os motivos de cuidado vêm escritos, o gráfico tem legenda e tabela, e os dias da semana têm texto para leitor de tela.

## Limites deste teste

- A auditoria automática mede regras, não o sentimento de quem usa. O roteiro em [roteiro-teste-com-pessoas.md](roteiro-teste-com-pessoas.md) completa o teste com 2 ou 3 pessoas do grupo.
- O app não foi testado com um leitor de tela de verdade (TalkBack ou VoiceOver), só com o axe e com a estrutura da página.
- As notificações não foram testadas num celular de verdade.
