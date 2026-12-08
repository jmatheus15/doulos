import { route } from "@/lib/api/handler";
import { changePassword } from "@/lib/services/users";

export const PUT = route(({ user, body }) => changePassword(user.id, body));
