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
    inviteCode: "AMOR2026", failedLogins: 0, createdAt: now, updatedAt: now,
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
const disciples = [
  ["Ana Clara", "ana@doulos.test", [...Array(12).keys()]],
  ["Bruno Lima", "bruno@doulos.test", [0, 1, 2, 3, 4]],
  ["Carla Souza", "carla@doulos.test", [1, 2, 3]],
  ["Daniel Rocha", "daniel@doulos.test", [5, 6]],
  ["Elisa Martins", "elisa@doulos.test", [...Array(21).keys()]],
  ["Felipe Alves", "felipe@doulos.test", [1]],
];

for (const [name, email, days] of disciples) {
  const id = (
    await db.collection("users").insertOne({
      name, email, password, role: "disciple", leader, failedLogins: 0, createdAt: now, updatedAt: now,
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
      { user: id, text: "Pela saúde da minha avó", answered: true, visibility: "group", createdAt: new Date(Date.now() - 6 * 864e5), updatedAt: now },
      { user: id, text: "Sabedoria nas provas da faculdade", answered: false, visibility: "group", createdAt: new Date(Date.now() - 2 * 864e5), updatedAt: now },
      { user: id, text: "Pela conversão do meu pai", answered: false, visibility: "leader", createdAt: now, updatedAt: now },
    ]);
  }
  if (name === "Bruno Lima") {
    await db.collection("prayers").insertOne({ user: id, text: "Por uma vaga de estágio", answered: false, visibility: "group", createdAt: new Date(Date.now() - 864e5), updatedAt: now });
  }
}
await db.collection("devotionals").createIndex({ user: 1, date: -1 }, { unique: true });
console.log("Seed ok. Hoje =", today);
await mongoose.disconnect();
