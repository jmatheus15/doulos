# 0023. Instalar o app pelo site (PWA) em vez das lojas

- **Status:** Aceito
- **Data:** 2026-12-08

## Contexto

O grupo quer "baixar" o Doulos e abrir pelo ícone, como qualquer aplicativo. O site já é um PWA instalável (manifesto e service worker do ADR 0019), mas a opção ficava escondida no menu do navegador.

## Decisão

- Botão **"Instalar o Doulos"** (`src/components/organisms/install-app.tsx`) na página Minha conta (seção "Aplicativo") e no login.
  - Chrome, Edge e Android: o navegador avisa com `beforeinstallprompt`; o evento é guardado em `src/lib/install-prompt.ts`, importado pelos Providers para não perder o aviso que chega antes de o React montar. O botão abre a janela de instalação do próprio navegador.
  - iPhone/iPad: o Safari não tem esse evento; mostramos o caminho "Compartilhar → Adicionar à Tela de Início" (é também o que libera as notificações no iOS).
  - Já instalado (`display-mode: standalone`): mostra que já está instalado. Outros navegadores: explica a opção do menu.
  - No login, aparece só o botão, e só quando o navegador oferece a instalação.
- A regra de qual mensagem mostrar é uma função pura (`installMode`), testada em `tests/push-client.test.ts`.
- O manifesto ganha `id` e `scope` explícitos.

## Alternativas consideradas

- Google Play (empacotando o PWA como TWA): conta de desenvolvedor de US$ 25, revisão da loja e manutenção de um pacote Android. Fica como opção futura, sem mudar o código do app.
- App Store: US$ 99 por ano e exige um app nativo ou um invólucro; desproporcional para um grupo. Rejeitado.
- Distribuir um APK para instalar à mão: o aparelho alerta "fonte desconhecida" e cada atualização seria manual. Rejeitado.

## Consequências

- Instalar não custa nada e o app instalado se atualiza sozinho a cada deploy.
- Sem presença nas lojas: quem procurar "Doulos" na Play Store não encontra; o convite continua sendo o link do site.
