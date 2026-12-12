import { route } from "@/lib/api/handler";
import { exportMyData } from "@/lib/services/export";

/** Baixa tudo o que a pessoa escreveu no Doulos: ?format=json ou texto (padrão). ADR 0030. */
export const GET = route(({ user, req }) => exportMyData(user.id, new URL(req.url).searchParams.get("format")));
