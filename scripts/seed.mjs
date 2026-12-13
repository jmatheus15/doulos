// Dados de demonstração (ADR 0015). Só roda contra banco LOCAL: apaga tudo e recria.
// Uso: npm run db:local (em outro terminal) e depois npm run seed
// Contas: lider@doulos.test, ana@doulos.test, bruno@doulos.test… senha Teste1234
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27999/doulos";
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(uri)) {
  console.error("Recusado: o seed apaga o banco e só roda contra um MongoDB local.");
  process.exit(1);
}
await mongoose.connect(uri);
const db = mongoose.connection.db;
await db.dropDatabase();

const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });
const today = fmt.format(new Date());
const day = (n) => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};

const password = await bcrypt.hash("Teste1234", 12);
const now = new Date();
const leader = (
  await db.collection("users").insertOne({
    name: "Pr. Marcos", email: "lider@doulos.test", password, role: "leader",
    inviteCode: "AMOR2026", failedLogins: 0, createdAt: now, updatedAt: now, onboardedAt: now, // demonstração sem as boas-vindas
    reading: { passage: "Evangelho de João", note: "Um capítulo por dia. No sábado conversamos sobre o que mais marcou.", since: day(2) },
    // Encontro fixo (ADR 0049): o próximo cai daqui a 3 dias; o da semana passada já tem presença marcada
    schedule: [{ _id: new mongoose.Types.ObjectId(), title: "Célula", weekday: new Date(`${day(-3)}T12:00:00Z`).getUTCDay(), time: "19:30", place: "Casa do Pr. Marcos", skipped: [] }],
  })
).insertedId;

const reflections = [
  "Deus me mostrou que sem permanecer nele não dou fruto. Quero começar o dia na Palavra.",
  "Aprendi que a fé cresce quando eu confio mesmo sem entender tudo.",
  "Fui confrontado sobre perdoar. Decidi ligar para meu irmão hoje.",
  "O Senhor é meu pastor: nada me faltará. Descansei nessa promessa.",
  "Entendi que servir é a forma de amar que Jesus ensinou.",
  "Senti paz ao entregar minha ansiedade em oração.",
  "Deus fala no silêncio. Preciso desacelerar para ouvir.",
];
const passages = ["João 15:1-11", "Hebreus 11", "Mateus 18:21-35", "Salmos 23", "João 13:1-17", "Filipenses 4:6-7", "1 Reis 19:11-13"];

// [nome, e-mail, dias feitos (0 = hoje)]
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const disciples = [
  // Ana: sequência atual de 12 dias e um bloco antigo (aparece no calendário do ano)
  ["Ana Clara", "ana@doulos.test", [...range(0, 11), ...range(20, 44)]],
  ["Bruno Lima", "bruno@doulos.test", [0, 1, 2, 3, 4]],
  // Carla: perdeu ontem e ainda não fez hoje; ontem vira folga e a sequência segue viva
  ["Carla Souza", "carla@doulos.test", [2, 3, 4]],
  ["Daniel Rocha", "daniel@doulos.test", [5, 6]],
  // Elisa: 32 dias com uma folga no dia 9 (ADR 0020), já passou do marco de 30
  ["Elisa Martins", "elisa@doulos.test", range(0, 32).filter((n) => n !== 9)],
  ["Felipe Alves", "felipe@doulos.test", [1]],
];

for (const [name, email, days] of disciples) {
  const id = (
    await db.collection("users").insertOne({
      name, email, password, role: "disciple", leader, failedLogins: 0, createdAt: now, updatedAt: now, onboardedAt: now,
    })
  ).insertedId;
  if (days.length) {
    await db.collection("devotionals").insertMany(
      days.map((n, i) => ({
        user: id, date: day(n), passage: passages[i % passages.length],
        reflection: reflections[i % reflections.length], createdAt: now, updatedAt: now,
        private: name === "Ana Clara" && n === 2,
        reply: name === "Ana Clara" && n === 1 ? "Que bom ver você crescendo na fé! Vamos conversar sobre isso no sábado." : "",
        amen: name === "Ana Clara" && n === 1,
      })),
    );
  }
  if (name === "Ana Clara") {
    await db.collection("prayers").insertMany([
      { user: id, text: "Pela saúde da minha avó", answered: true, answeredAt: new Date(Date.now() - 864e5), visibility: "group", createdAt: new Date(Date.now() - 6 * 864e5), updatedAt: now },
      { user: id, text: "Sabedoria nas provas da faculdade", answered: false, visibility: "group", prayingBy: [leader], createdAt: new Date(Date.now() - 2 * 864e5), updatedAt: now },
      { user: id, text: "Pela conversão do meu pai", answered: false, visibility: "leader", createdAt: now, updatedAt: now },
    ]);
  }
  if (name === "Ana Clara") {
    // Trilha (ADR 0028): as duas primeiras lições concluídas
    await db.collection("lessonprogresses").insertMany([
      { user: id, lesson: "quem-e-jesus", answer: "Jesus é o Filho de Deus que se aproximou de mim. É meu Salvador e amigo.", completedAt: new Date(Date.now() - 5 * 864e5), createdAt: now, updatedAt: now },
      { user: id, lesson: "a-graca-que-salva", answer: "Me tira o peso de tentar ser boa o suficiente. Posso descansar no que Jesus fez.", completedAt: new Date(Date.now() - 2 * 864e5), createdAt: now, updatedAt: now },
    ]);
    await db.collection("notes").insertOne({
      leader, disciple: id, text: "Encontro no café: está ansiosa com as provas. Combinamos ler Filipenses 4 juntas.",
      createdAt: new Date(Date.now() - 3 * 864e5), updatedAt: now,
    });
  }
  if (name === "Bruno Lima") {
    await db.collection("prayers").insertOne({ user: id, text: "Por uma vaga de estágio", answered: false, visibility: "group", createdAt: new Date(Date.now() - 864e5), updatedAt: now });
  }
}
// Presença no encontro da semana passada (ADR 0029)
const present = await db.collection("users").find({ email: { $in: ["ana@doulos.test", "bruno@doulos.test", "elisa@doulos.test"] } }).toArray();
await db.collection("attendances").insertOne({ leader, date: day(4), present: present.map((u) => u._id), createdAt: now, updatedAt: now });
// Visitantes do encontro e visitas às casas (ADR 0050)
await db.collection("visitors").insertMany([
  { leader, name: "Gabriel Nunes", invitedBy: "Bruno Lima", note: "Veio com o Bruno. Gosta de música.", visits: [day(4)], status: "active", createdAt: now, updatedAt: now },
  { leader, name: "Helena Prado", invitedBy: "Ana Clara", note: "", visits: [day(4), day(11)], status: "active", contactedAt: new Date(Date.now() - 3 * 864e5), createdAt: now, updatedAt: now },
]);
const ana = present.find((u) => u.email === "ana@doulos.test");
const bruno = present.find((u) => u.email === "bruno@doulos.test");
// Jornada da Ana (ADR 0044 e 0054) e respostas ao "Vou" do próximo encontro (ADR 0052)
await db.collection("users").updateOne({ _id: ana._id }, { $set: { journey: [{ step: "faith", date: day(300) }, { step: "baptism", date: day(60) }] } });
await db.collection("rsvps").insertMany([
  { leader, user: ana._id, date: day(-3), going: true, createdAt: now, updatedAt: now },
  { leader, user: bruno._id, date: day(-3), going: false, createdAt: now, updatedAt: now },
]);
await db.collection("visits").insertMany([
  { leader, disciple: ana._id, date: day(20), time: "", note: "Conversamos sobre a faculdade e oramos pela família.", createdAt: now, updatedAt: now },
  { leader, disciple: bruno._id, date: day(-2), time: "20:00", note: "", createdAt: now, updatedAt: now },
]);
await db.collection("devotionals").createIndex({ user: 1, date: -1 }, { unique: true });
console.log("Seed ok. Hoje =", today);
await mongoose.disconnect();
