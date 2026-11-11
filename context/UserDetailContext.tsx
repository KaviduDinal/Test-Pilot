import React from "react";
import type { UserProfile } from "@/lib/users";

export interface IUserDetailContext {
  userDetails: UserProfile | null;
  setUserDetails: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}

export const UserDetailContext = React.createContext<IUserDetailContext>({
  userDetails: null,
  setUserDetails: () => undefined,
});

export default UserDetailContext;
