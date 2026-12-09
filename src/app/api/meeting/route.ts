import { route } from "@/lib/api/handler";
import { getGroupMeeting } from "@/lib/services/meeting";

/** Próximo encontro do grupo (do líder ou do líder do discípulo). null se não houver. */
export const GET = route(({ user }) => getGroupMeeting(user.id));
