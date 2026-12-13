# 0037. Rascunho automático no aparelho

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

A reflexão do devocional e a resposta da lição da trilha são textos longos, escritos no celular. Se a internet cai, o app fecha ou a página recarrega antes de salvar, o texto se perdia. Isso acontece justamente com quem mais escreve.

## Decisão

- Hook `useDraft(key, initial)` em `src/hooks/use-draft.ts`. A cada tecla, o texto vai para o `localStorage` com o prefixo `doulos:draft:`. Ao abrir, ele volta sozinho, e o aviso `DraftNotice` diz que o texto foi recuperado e oferece **Descartar**.
- A chave leva o id do usuário e o assunto: `<usuário>:<dia>` para a reflexão (amanhã é outro devocional) e `<usuário>:lesson:<slug>` para a lição.
- O rascunho é apagado quando o texto é salvo no servidor, quando a pessoa cancela a edição e quando o texto volta a ser igual ao salvo.
- **Ao sair da conta ou apagá-la**, `clearDrafts()` apaga todos os rascunhos do aparelho. Num celular emprestado, a próxima pessoa não vê o texto, nem mesmo uma reflexão "só para mim".
- O rascunho é lido com `useSyncExternalStore`: o servidor renderiza sem ele e o navegador troca logo depois, sem erro de hidratação e sem `setState` dentro de efeito.
- Armazenamento bloqueado ou cheio (navegação anônima) não quebra nada: o app segue sem rascunho.

## Alternativas consideradas

- Rascunho no servidor: precisa de internet, que é justamente o que falta quando o texto se perde, e deixaria textos pela metade no banco.
- Salvar a cada tecla no devocional: registraria um devocional incompleto, mudaria a sequência e avisaria o líder antes da hora.
- `sessionStorage`: some quando o app fecha, que é um dos casos que queríamos cobrir.

## Consequências

- O texto não salvo fica em texto puro no aparelho até ser salvo ou até a pessoa sair da conta. Isso é aceitável porque o aparelho já é dela e a sessão já fica guardada nele.
- Outros textos longos podem usar o mesmo hook com uma chave nova.
