import { Amplify } from "aws-amplify";
// Completa o fluxo OAuth (retorno do Google) assim que o app carrega.
import "aws-amplify/auth/enable-oauth-listener";

// Origem atual: mesma entrada em dev e produção, sem variável extra.
const origem =
  typeof window !== "undefined" ? `${window.location.origin}/` : "http://localhost:8080/";

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_USER_POOL_ID,
      userPoolClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID,
      loginWith: {
        oauth: {
          domain: import.meta.env.VITE_COGNITO_DOMAIN,
          scopes: ["openid", "email", "profile"],
          redirectSignIn: [origem],
          redirectSignOut: [origem],
          responseType: "code",
          providers: ["Google"],
        },
      },
    },
  },
});
