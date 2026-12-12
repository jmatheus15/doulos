/**
 * Trilha de discipulado (ADR 0028): conteúdo fixo, no código. Textos originais; da Bíblia, só as referências
 * (a pessoa lê na versão que usa). O progresso de cada um fica em LessonProgress.
 */
export type Lesson = { slug: string; title: string; passage: string; text: string[]; question: string };
export type Stage = { id: string; title: string; description: string; lessons: Lesson[] };

export const TRAIL: Stage[] = [
  {
    id: "fundamentos",
    title: "Fundamentos",
    description: "Quem é Jesus e o que significa começar uma vida nova com ele.",
    lessons: [
      {
        slug: "quem-e-jesus",
        title: "Quem é Jesus",
        passage: "João 1:1-14",
        text: [
          "João começa o evangelho antes do começo de tudo: Jesus é a Palavra que estava com Deus e que é Deus. Nada do que existe foi feito sem ele.",
          "E essa Palavra se fez carne e morou entre nós. O Deus que criou o universo não ficou distante: ele se aproximou, cheio de graça e de verdade, para que pudéssemos conhecê-lo.",
        ],
        question: "Quem Jesus é para você hoje? Escreva com as suas palavras.",
      },
      {
        slug: "a-graca-que-salva",
        title: "A graça que salva",
        passage: "Efésios 2:1-10",
        text: [
          "Paulo descreve o ponto de partida sem rodeios: estávamos mortos em nossos pecados. Quem está morto não consegue se salvar.",
          "Mas Deus, rico em misericórdia, nos deu vida com Cristo. A salvação é presente, recebido pela fé, e não prêmio por merecimento. Por isso ninguém pode se gloriar, e todos podem descansar.",
        ],
        question: "O que muda em você saber que a salvação é presente, e não algo que você precisa merecer?",
      },
      {
        slug: "nova-vida",
        title: "Nova vida",
        passage: "2 Coríntios 5:17-21",
        text: [
          "Quem está em Cristo é nova criação: o velho passou. Não é uma reforma da vida antiga, é um começo de verdade.",
          "E Deus ainda nos entrega uma missão: fomos reconciliados com ele e agora somos embaixadores dessa reconciliação para as pessoas ao nosso redor.",
        ],
        question: "Que sinal de vida nova você já percebe em você? E o que ainda quer entregar a Deus?",
      },
    ],
  },
  {
    id: "oracao",
    title: "Oração",
    description: "Conversar com Deus como filho: com sinceridade, confiança e perseverança.",
    lessons: [
      {
        slug: "por-que-orar",
        title: "Por que orar",
        passage: "Mateus 6:5-8",
        text: [
          "Jesus alerta contra a oração para ser visto e contra o excesso de palavras. Deus não se impressiona com plateia nem com discurso.",
          "A oração verdadeira acontece no quarto, com a porta fechada: é um encontro com o Pai, que já sabe do que precisamos e mesmo assim quer ouvir a nossa voz.",
        ],
        question: "Como está hoje o seu \"quarto de oração\"? Quando e onde você costuma conversar com Deus?",
      },
      {
        slug: "o-pai-nosso",
        title: "O Pai Nosso",
        passage: "Mateus 6:9-13",
        text: [
          "Jesus deixa um modelo de oração que começa por Deus: o nome dele, o reino dele, a vontade dele. Só depois vêm as nossas necessidades.",
          "Pão de cada dia, perdão e proteção: tudo cabe na oração. E pedir perdão vem junto com perdoar quem nos ofendeu.",
        ],
        question: "Qual parte do Pai Nosso é mais difícil para você orar com sinceridade? Por quê?",
      },
      {
        slug: "perseverar-na-oracao",
        title: "Perseverar na oração",
        passage: "Lucas 18:1-8",
        text: [
          "Jesus conta a história de uma viúva que não desiste de pedir justiça a um juiz que não se importava com ninguém. Ela insiste até ser atendida.",
          "Se até um juiz injusto atende quem persevera, quanto mais o nosso Pai, que nos ama. A parábola é um convite a orar sempre e não desanimar.",
        ],
        question: "Por qual pedido você tem desanimado de orar? Escreva-o aqui e volte a apresentá-lo a Deus.",
      },
    ],
  },
  {
    id: "palavra",
    title: "Palavra",
    description: "A Bíblia como alimento diário: ler, guardar no coração e praticar.",
    lessons: [
      {
        slug: "a-biblia-palavra-de-deus",
        title: "A Bíblia, Palavra de Deus",
        passage: "2 Timóteo 3:14-17",
        text: [
          "Paulo lembra a Timóteo que ele conhece as Escrituras desde criança, e que elas o tornam sábio para a salvação pela fé em Cristo.",
          "Toda a Escritura é inspirada por Deus e útil para ensinar, corrigir e formar o caráter. Ela não é um livro antigo para admirar, é a voz de Deus para hoje.",
        ],
        question: "De que forma a Bíblia já ensinou, corrigiu ou consolou você?",
      },
      {
        slug: "ler-com-o-coracao",
        title: "Ler com o coração",
        passage: "Salmo 119:9-16",
        text: [
          "O salmista pergunta como um jovem pode manter puro o seu caminho, e responde: guardando a Palavra no coração.",
          "Ele se alegra nos mandamentos, medita neles e não quer esquecê-los. Ler a Bíblia não é só cumprir uma tarefa: é encontrar prazer em Deus.",
        ],
        question: "Que versículo você quer guardar no coração esta semana? Escreva-o e diga por quê.",
      },
      {
        slug: "praticar-o-que-ouvimos",
        title: "Praticar o que ouvimos",
        passage: "Tiago 1:22-25",
        text: [
          "Tiago compara quem só ouve a Palavra a alguém que se olha no espelho e logo esquece como é. A Palavra mostra quem somos, mas não basta olhar.",
          "Feliz é quem pratica: a obediência transforma a leitura em vida. O devocional de cada dia termina quando vira atitude.",
        ],
        question: "O que Deus já falou com você que ainda precisa virar prática? Qual é o primeiro passo?",
      },
    ],
  },
  {
    id: "comunhao",
    title: "Comunhão e serviço",
    description: "Viver em comunidade, amar os irmãos e levar outros a Jesus.",
    lessons: [
      {
        slug: "corpo-de-cristo",
        title: "O corpo de Cristo",
        passage: "1 Coríntios 12:12-27",
        text: [
          "A igreja é como um corpo: muitas partes, cada uma com sua função, todas necessárias. Nenhuma pode dizer à outra que não precisa dela.",
          "Quando uma parte sofre, todas sofrem; quando uma é honrada, todas se alegram. Ninguém foi feito para seguir Jesus sozinho.",
        ],
        question: "Que dom ou jeito de servir você percebe que Deus colocou em você para abençoar o grupo?",
      },
      {
        slug: "amar-uns-aos-outros",
        title: "Amar uns aos outros",
        passage: "João 13:34-35",
        text: [
          "Na véspera da cruz, Jesus deixa um mandamento novo: amar uns aos outros como ele nos amou. A medida é o próprio amor de Jesus.",
          "É por esse amor que o mundo vai reconhecer os seus discípulos. Não pelo que sabemos, mas pelo modo como cuidamos uns dos outros.",
        ],
        question: "Quem do grupo ou da sua vida precisa sentir esse amor nesta semana? O que você vai fazer?",
      },
      {
        slug: "fazer-discipulos",
        title: "Fazer discípulos",
        passage: "Mateus 28:18-20",
        text: [
          "Antes de subir aos céus, Jesus envia os discípulos a fazer novos discípulos em todas as nações, ensinando-os a obedecer tudo o que ele ensinou.",
          "A missão vem com uma promessa: ele está conosco todos os dias. Quem foi discipulado é chamado, um dia, a discipular alguém também.",
        ],
        question: "Quem você gostaria de levar a conhecer Jesus? Comece a orar por essa pessoa e escreva o nome dela aqui.",
      },
    ],
  },
];

export const LESSONS = TRAIL.flatMap((s) => s.lessons.map((l) => ({ ...l, stage: s })));

export const findLesson = (slug: string) => LESSONS.find((l) => l.slug === slug) ?? null;
