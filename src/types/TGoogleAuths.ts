import type { TUserDto } from "./TUserDto";

export type TGoogleAuthStatus =
  | "AUTHENTICATED"
  | "REGISTRATION_REQUIRED"
  | "ACCOUNT_LINK_REQUIRED";

export type TGoogleLoginRequest = {
  credential: string;
};

export type TGoogleRegistrationRequest = {
  credential: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  termsAccepted: boolean;
};

export type TGoogleLinkRequest = {
  credential: string;
  accessToken: string;
};

export type TGoogleAuthResponse = {
  status: TGoogleAuthStatus;
  loginResponse?: TUserDto;
  firstName?: string;
  lastName?: string;
  email?: string;
};


export type TGoogleLinkAndLoginRequest = {
  credential: string;
  password: string;
};