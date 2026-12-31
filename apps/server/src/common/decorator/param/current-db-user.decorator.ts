import { LoadUserPipe } from "@/common/pipes/load-user.pipe";
import { CurrentUser } from "./current-user.decorator";

/**
 * The logged-in user, loaded from the database. It costs one query per
 * request: use `@CurrentUser("id")` when the id is enough. Needs JwtAuthGuard.
 */
export const CurrentDbUser = () => CurrentUser("id", LoadUserPipe);
